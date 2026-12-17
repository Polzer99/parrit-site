/* eslint-disable @next/next/no-img-element */

import { Fragment, type CSSProperties } from "react";
import { getSiteEvidence, publicationLogo } from "@/lib/registry/preuves";
import { bookingParameters } from "@/system/booking";
import { localizeIslandSvg } from "@/system/home-island-svg";
import { HOME_ISLAND_TEXTS } from "@/system/home-island-texts.generated";
import { HOME_PRESS } from "@/system/home-press";
import type { Locale } from "@/system/locale";
import { localizedPath } from "@/system/locale";
import { AppointmentLink } from "./AppointmentLink";
import { BrandConnector } from "./BrandConnector";
import { ParritCalInline } from "./CalInline";
import { HomeIslandClient, type HomeIslandClientCopy } from "./HomeIslandClient";
import { LanguageLink } from "./LanguageLink";

type Copy = (typeof HOME_ISLAND_TEXTS)[Locale];
type Point3 = readonly [number, number, number];

const CLIENTS = [
  ["laparra", "Laparra", "LAPARRA"], ["clevery", "Clevery", "CLEVERY"],
  ["forexpert", "Forexpert", "FOREXPERT"], ["joone", "Joone", "JOONE"], ["sncf", "SNCF", "SNCF"],
] as const;
const REALISATION_ANCHORS = ["references", "partenaires", "team", "terrain", "in-the-field"] as const;
const LAYER_ANCHORS = ["offres", "offers", "services", "technologies", "en-production", "in-production", "ce-qui-change", "what-changes"] as const;

function Marked({ value }: { value: string }) {
  return <>{value.split(/(\*[^*]+\*)/).map((part, index) => part.startsWith("*") && part.endsWith("*") ? <em key={index}>{part.slice(1, -1)}</em> : part)}</>;
}
type MarkedWord = {
  fragments: { marked: boolean; value: string }[];
  marked: boolean;
  value: string;
};
const DOUBLE_PUNCTUATION = /^[?!:;]+$/;

export function splitMarkedWords(value: string): MarkedWord[] {
  const words: MarkedWord[] = [];
  let startsWord = true;
  value.split(/(\*[^*]+\*)/).forEach(part => {
    const marked = part.startsWith("*") && part.endsWith("*");
    const text = marked ? part.slice(1, -1) : part;
    text.split(/(\s+)/).forEach(fragment => {
      if (!fragment) return;
      if (/^\s+$/.test(fragment)) {
        startsWord = true;
        return;
      }
      if (startsWord && DOUBLE_PUNCTUATION.test(fragment) && words.length > 0) {
        const word = words.at(-1)!;
        word.fragments.push({ marked, value: ` ${fragment}` });
        word.value += ` ${fragment}`;
        word.marked ||= marked;
        startsWord = false;
        return;
      }
      if (startsWord || words.length === 0) {
        words.push({ fragments: [], marked: false, value: "" });
      }
      const word = words.at(-1)!;
      word.fragments.push({ marked, value: fragment });
      word.value += fragment;
      word.marked ||= marked;
      startsWord = false;
    });
  });
  return words;
}
function HeroTitle({ locale, copy }: { locale: Locale; copy: Copy }) {
  const lineLengths = locale === "fr" ? [[2, 3, 1], [3, 2]] : [[2, 3, 1], [3, 2]];
  return <>{copy.H1.map((phrase, phraseIndex) => {
    const words = splitMarkedWords(phrase);
    let offset = 0;
    const phraseLineLengths = lineLengths[phraseIndex];
    return <Fragment key={phrase}>{phraseIndex > 0 ? " " : null}<span className="hero-title-phrase"><span className="hero-title-lines">{phraseLineLengths.map((length, lineIndex) => {
      const lastLine = lineIndex === phraseLineLengths.length - 1;
      const line = words.slice(offset, lastLine ? undefined : offset + length);
      offset += line.length;
      return <span className="hero-title-line" key={line.map(word => word.value).join(" ")}>{lineIndex > 0 ? " " : null}{line.map((word, wordIndex) => <span className="hero-title-word" key={`${word.value}-${wordIndex}`}>{wordIndex > 0 ? " " : null}{word.fragments.map((fragment, fragmentIndex) => fragment.marked ? <em key={fragmentIndex}>{fragment.value}</em> : <Fragment key={fragmentIndex}>{fragment.value}</Fragment>)}</span>)}</span>;
    })}</span></span></Fragment>;
  })}</>;
}
function AnimatedTitle({ children }: { children: string }) {
  let letter = 0;
  return <>{splitMarkedWords(children).map((word, wordIndex) => <Fragment key={`${word.value}-${wordIndex}`}>{wordIndex > 0 ? " " : null}<span className="word" aria-hidden="true">{word.value.split("").map((character, characterIndex) => <i style={{ "--n": letter++ } as CSSProperties} key={`${character}-${characterIndex}`}>{character}</i>)}</span></Fragment>)}</>;
}
function AnimatedMarkedTitle({ value }: { value: string }) {
  let letter = 0;
  return <>{splitMarkedWords(value).map((word, wordIndex) => <Fragment key={`${word.value}-${wordIndex}`}>{wordIndex > 0 ? " " : null}<span className={`word${word.marked ? " island-accent-word" : ""}`} aria-hidden="true">{word.fragments.flatMap((fragment, fragmentIndex) => fragment.value.split("").map((character, characterIndex) => <i style={{ "--n": letter++ } as CSSProperties} key={`${fragmentIndex}-${characterIndex}`}>{character}</i>))}</span></Fragment>)}</>;
}
function AliasAnchors({ ids }: { ids: readonly string[] }) { return <>{ids.map(id => <span className="alias" id={id} key={id}/>)}</>; }
function logoFor(id: string) { const evidence = getSiteEvidence(id, "home"); return evidence ? publicationLogo(evidence.logo) : null; }
function LanguageLinks({ locale }: { locale: Locale }) { return <span className="languages" aria-label={locale === "fr" ? "Langue" : "Language"}><LanguageLink locale="fr">FR</LanguageLink><LanguageLink locale="en">EN</LanguageLink></span>; }

function HomeNavigation({ locale, copy, query }: { locale: Locale; copy: Copy; query: string }) {
  return <nav className="nav" aria-label={locale === "fr" ? "Menu principal" : "Main navigation"}>
    <a className="wm" href={localizedPath("/", locale)} aria-label="Parrit.ai">PARRIT<i>.</i>AI</a>
    <a href="#references">{copy.MENU[0]}</a><a href="#chemin">{copy.MENU[1]}</a><a href="#presse">{copy.MENU[2]}</a><a href="#questions">{copy.MENU[3]}</a>
    <LanguageLinks locale={locale}/>
    <AppointmentLink locale={locale} placement="nav" source="rdv-nav" query={query} label={copy.BOUTON[0]} primary={false}/>
  </nav>;
}
function HeroSection({ locale, copy, query, clientCopy }: { locale: Locale; copy: Copy; query: string; clientCopy: HomeIslandClientCopy }) {
  const islets = ["CONSULTANTS", "DEVELOPPEURS", "INGENIEURS", "STUDIOS", "INTERVENANTS", "MARQUE", "EXPERTS", "CABINETS", "CHERCHEURS"] as const;
  const svg = localizeIslandSvg({
    "Votre pilotage": copy.NOM_PILOTAGE[0],
    Rencontre: copy.ILE1[0],
    Audit: copy.ILE2[0],
    Fondations: copy.ILE3[0],
    Agents: copy.ILE4[0],
    Logiciel: copy.ILE5[0],
    Adoption: copy.ILE6[0],
  });
  const legendVariants = [...clientCopy.stages, ...clientCopy.islets, clientCopy.pilot];
  return <section className="hero" data-r="can" aria-labelledby="island-title"><AliasAnchors ids={["haut"]}/><div className="mot"><h1 id="island-title" aria-label={copy.H1.join(" ").replaceAll("*", "")}><HeroTitle locale={locale} copy={copy}/></h1><p aria-label={copy.LIGNE[0].replaceAll("*", "")}><Marked value={copy.LIGNE[0]}/></p><AppointmentLink locale={locale} placement="hero" source="accueil-hero" query={query} label={copy.BOUTON[0]}><BrandConnector open/></AppointmentLink></div>
    <svg id="ile" role="group" aria-label={locale === "fr" ? "Une île où chaque lieu est une étape et où les îlots alentour représentent les métiers de nos partenaires" : "An island where each place is a stage and the surrounding islets represent our partners’ professions"} viewBox="150 105 880 710"><g dangerouslySetInnerHTML={{ __html: svg }}/><g className="visitor-arrivals" aria-hidden="true"><path className="mer-route visitor-route" d="M30 500 C96 500 145 480 185 450 C215 428 235 407 258 394"/>{[0, 1].map(index => <g className="visitor-boat" data-visitor-boat={index} transform="translate(30 500)" key={index}><path className="visitor-hull" d="M-13 0 H13 L8 6 H-8 Z"/><path className="visitor-sail" d="M0 -2 V-25 L14 -3 Z"/><g className="pers"><rect className="corps" x="-8" y="-10" width="5" height="10" rx="2.5"/><circle className="tete" cx="-5.5" cy="-13" r="3"/></g></g>)}</g><g id="ronds"><ellipse/><ellipse/></g><g id="paq">{Array.from({ length: 17 }, (_, index) => <circle key={index}/>)}</g></svg>
    <ul className="island-islets-fallback">{islets.map(name => <li key={name}><strong>{copy[`NOM_${name}`][0]}</strong><span>{copy[`ILOT_${name}`][0]}</span></li>)}</ul>
    <div className="leg" aria-live="polite"><p className="legend-variants">{legendVariants.map(([name, text], index) => <span className={`legend-variant${index === 0 ? " active" : ""}`} aria-hidden={index === 0 ? undefined : true} key={`${name}-${text}`}><b>{name}</b><span>{text}</span></span>)}</p></div><div className="pas" id="pas" aria-label={locale === "fr" ? "Étapes de l’île" : "Island stages"}>{Array.from({ length: 7 }, (_, index) => { const stage = copy[`ILE${index}` as keyof Copy]; return <button type="button" aria-label={`${stage[0]}. ${stage[1]}`} key={index}><i/></button>; })}</div>
  </section>;
}
function LogoBand({ locale }: { locale: Locale }) {
  return <div className="band" role="region" aria-label={locale === "fr" ? "Clients" : "Clients"}><ul id="bande">{CLIENTS.map(([id, name]) => { const logo = logoFor(name); return logo ? <li key={id}><img className={id === "sncf" ? "s" : id === "clevery" ? "v" : id === "forexpert" ? "c" : ""} src={logo} alt={name}/></li> : null; })}</ul></div>;
}

function UsageScreen({ copy, index }: { copy: Copy; index: number }) {
  const e = copy[`ECRAN${index + 1}` as keyof Copy];
  switch (index) {
    case 0: return <><div><b>{e[0]}</b><span/></div><div>{e[1]}</div><div className="pt">{e[2]}</div></>;
    case 1: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div className="pt">{e[2]}</div><div>{e[3]}</div><div className="ok">{e[4]}</div></>;
    case 2: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div><b>{e[2]}</b><span>{e[3]}</span></div><div><b>{e[4]}</b><span>{e[5]}</span></div><div className="pt">{e[6]}</div></>;
    case 3: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div><b>{e[2]}</b><span>{e[3]}</span></div><div><b>{e[4]}</b><span>{e[5]}</span></div><div className="ok">{e[6]}</div></>;
    case 4: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div>{e[2]}</div><div className="ok">{e[3]}</div></>;
    case 5: return <><div><b>{e[0]}</b><span/></div><div>{e[1]}</div><div className="ok">{e[2]}</div></>;
    case 6: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div>{e[2]}</div><div className="pt">{e[3]}</div></>;
    case 7: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div><b>{e[2]}</b><span>{e[3]}</span></div><div className="pt">{e[4]}</div></>;
    case 8: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><span className="bar"><i style={{ width: e[1] }}/></span><div><b>{e[2]}</b><span>{e[3]}</span></div><span className="bar"><i style={{ width: e[3] }}/></span><div className="pt">{e[4]}</div></>;
    default: return <><div><b>{e[0]}</b><span>{e[1]}</span></div><div><b>{e[2]}</b><span>{e[3]}</span></div><div><b>{e[4]}</b><span>{e[5]}</span></div><div className="pt">{e[6]}</div></>;
  }
}
function UsesSection({ locale, copy }: { locale: Locale; copy: Copy }) {
  const uses = Array.from({ length: 10 }, (_, index) => copy[`USAGE${index + 1}` as keyof Copy]);
  return <section className="man" data-r="sky"><header><h2 className="ti" aria-label={copy.JEVEUX[0]}><AnimatedTitle>{copy.JEVEUX[0]}</AnimatedTitle></h2><div className="fl"><button id="av" type="button" aria-label={locale === "fr" ? "Exemple précédent" : "Previous example"}>←</button><button id="ap" type="button" aria-label={locale === "fr" ? "Exemple suivant" : "Next example"}>→</button></div></header><div className="ring" id="ring">{uses.map((usage, index) => <article className={`c${index % 5}`} key={usage[0]}><div><h3>{usage[0]}</h3><p>{usage[1]}</p></div><div className="ui"><UsageScreen copy={copy} index={index}/></div></article>)}</div><p className="s">{copy.NOTE[0]}</p></section>;
}
function RealisationsSection({ copy }: { copy: Copy }) {
  const clients = CLIENTS.flatMap(([id, name, key]) => { const logo = logoFor(name); return logo ? [{ id, name, logo, text: copy[key][0] }] : []; });
  return <section className="fix" id="clients" data-r="off"><AliasAnchors ids={REALISATION_ANCHORS}/><div><h2>{copy.CLIENTS[0]}</h2><div className="pan" id="pl">{clients.map(({ id, name, logo }, index) => <div className={`logo c${[0, 3, 2, 4, 0][index]}${index === 0 ? " on" : ""}`} key={id}><span><img className={id === "forexpert" ? "f" : ""} src={logo} alt={name}/></span></div>)}</div><div className="noms"><ul id="noms">{clients.map(({ name }, index) => <li className={index === 0 ? "on" : undefined} key={name}>{name}</li>)}</ul></div><div className="pan" id="pt">{clients.map(({ name, text }, index) => <div className={`txt${index === 0 ? " on" : ""}`} key={name}><p>{text}</p></div>)}</div><div className="client-static" hidden>{clients.map(({ id, name, logo, text }, index) => <article className={`c${[0, 3, 2, 4, 0][index]}`} key={id}><h3>{name}</h3><span><img className={id === "forexpert" ? "f" : ""} src={logo} alt=""/></span><p>{text}</p></article>)}</div></div></section>;
}

const iso = (x: number, y: number, z: number): readonly [number, number] => [380 + (x - y) * .866, 330 + (x + y) * .5 - z];
const polygon = (...points: Point3[]) => `M${points.map(point => iso(...point).map(value => value.toFixed(1)).join(" ")).join("L")}Z`;
function Block({ x, y, width, depth, height, z = 0, tone = "light" }: { x: number; y: number; width: number; depth: number; height: number; z?: number; tone?: string }) {
  return <g className={`block ${tone}`}><path className="face-left" d={polygon([x, y + depth, z], [x + width, y + depth, z], [x + width, y + depth, z + height], [x, y + depth, z + height])}/><path className="face-right" d={polygon([x + width, y, z], [x + width, y + depth, z], [x + width, y + depth, z + height], [x + width, y, z + height])}/><path className="face-top" d={polygon([x, y, z + height], [x + width, y, z + height], [x + width, y + depth, z + height], [x, y + depth, z + height])}/></g>;
}
function ScreenPanel({ x, y, width, depth, index }: { x: number; y: number; width: number; depth: number; index: number }) {
  const dark = index === 1;
  const rowWidths = [.7, .5, .62] as const;
  return <g className={`screen-panel${dark ? " dark" : ""}`}>
    <path className={`screen screen-${String.fromCharCode(97 + index)}`} d={polygon([x, y, 11], [x + width, y, 11], [x + width, y + depth, 11], [x, y + depth, 11])}/>
    {rowWidths.map((_, row) => {
      const lineY = y + 30 + row * 32;
      const lineWidth = width * rowWidths[(row + index) % rowWidths.length];
      return <path className="screen-line" d={polygon([x + 18, lineY, 11], [x + 18 + lineWidth, lineY, 11], [x + 18 + lineWidth, lineY + 9, 11], [x + 18, lineY + 9, 11])} key={row}/>;
    })}
  </g>;
}
function LayerDiagram({ locale }: { locale: Locale }) {
  const heights = [26, 44, 18, 60, 34, 22, 52, 30];
  const nodes = [[-140, -120], [-30, -150], [110, -130], [-150, 10], [0, -10], [140, 0], [-110, 130], [20, 120], [140, 140]] as const;
  const links = [[0, 1], [1, 2], [0, 3], [1, 4], [3, 4], [4, 5], [2, 5], [3, 6], [4, 7], [5, 8], [6, 7], [7, 8], [0, 4], [4, 8]] as const;
  return <svg viewBox="0 10 760 690" role="img" aria-label={locale === "fr" ? "Trois étages : informations et règles, logiciels reliés, agents et écrans" : "Three levels: information and rules, connected software, agents and interfaces"}><g id="fils" className="layer-wires"/><g className="et layer-foundations" transform="translate(0 165)"><Block x={-190} y={-190} width={380} depth={380} height={16} tone="foundation"/>{Array.from({ length: 16 }, (_, index) => { const i = Math.floor(index / 4), j = index % 4; return <Block key={index} x={-160 + i * 86} y={-160 + j * 86} width={54} depth={54} height={heights[(i * 3 + j * 5) % 8]} z={16}/>; })}</g><g className="et layer-network" transform="translate(0 77)"><Block x={-190} y={-190} width={380} depth={380} height={16} tone="network"/>{links.map(([a, b]) => <path className="network-link" d={`M${iso(nodes[a][0], nodes[a][1], 17).join(" ")}L${iso(nodes[b][0], nodes[b][1], 17).join(" ")}`} key={`${a}-${b}`}/>)}{nodes.map(([x, y], index) => <Block key={index} x={x - 11} y={y - 11} width={22} depth={22} height={index === 4 ? 26 : 12} z={16} tone={index === 4 ? "hot" : "white"}/>)}</g><g className="et layer-interfaces" transform="translate(0 -35)"><Block x={-190} y={-190} width={380} depth={380} height={10} tone="interface"/><ScreenPanel x={-165} y={-165} width={150} depth={130} index={0}/><ScreenPanel x={15} y={-165} width={150} depth={130} index={1}/><ScreenPanel x={-165} y={0} width={330} depth={160} index={2}/><Block x={116} y={100} width={30} depth={30} height={16} z={11} tone="hot"/></g></svg>;
}
function LayersSection({ locale, copy }: { locale: Locale; copy: Copy }) {
  return <section className="fix" id="etages" data-r="off"><AliasAnchors ids={LAYER_ANCHORS}/><div><h2 className="ti" aria-label={copy.ETAGES[0]}><AnimatedTitle>{copy.ETAGES[0]}</AnimatedTitle></h2><LayerDiagram locale={locale}/><ol>{[copy.ETAGE1, copy.ETAGE2, copy.ETAGE3].map(entry => <li key={entry[0]}><h3>{entry[0]}</h3><p className="s">{entry[1]}</p></li>)}</ol></div></section>;
}
function TargetAndFieldSections({ copy }: { copy: Copy }) {
  return <><section className="cib" data-r="off"><p aria-label={copy.CIBLE[0].replaceAll("*", "")}><Marked value={copy.CIBLE[0]}/></p></section><section className="dit" data-r="ink"><p aria-label={copy.TERRAIN[0].replaceAll("*", "")}>{splitMarkedWords(copy.TERRAIN[0]).map((word, index) => <Fragment key={`${word.value}-${index}`}>{index > 0 ? " " : null}<span className={word.marked ? "island-accent-word" : undefined}>{word.fragments.map((fragment, fragmentIndex) => <Fragment key={fragmentIndex}>{fragment.value}</Fragment>)}</span></Fragment>)}</p></section></>;
}
function PathSection({ locale, copy, query }: { locale: Locale; copy: Copy; query: string }) {
  return <section id="chemin" data-r="ink"><AliasAnchors ids={["parcours", "path"]}/><h2 className="ti" aria-label={copy.CHEMIN[0].replaceAll("*", "")}><AnimatedMarkedTitle value={copy.CHEMIN[0]}/></h2><ol className="ch" id="ch">{[copy.ETAPE1, copy.ETAPE2, copy.ETAPE3, copy.ETAPE4, copy.ETAPE5].map((step, index) => <li style={{ "--i": index } as CSSProperties} key={step[0]}><header><h3>{step[0]}</h3><span className="s">{step[1]}</span></header><ul>{step.slice(2).map(item => <li key={item}>{item}</li>)}</ul></li>)}</ol><div className="agir path-action"><AppointmentLink locale={locale} placement="parcours" source="rdv-parcours" query={query} label={copy.BOUTON[0]}><BrandConnector open/></AppointmentLink></div></section>;
}
function TeamsSection({ copy }: { copy: Copy }) { return <section className="eq" data-r="ink"><div><h2 className="ti" aria-label={copy.EQUIPES[0].replaceAll("*", "")}><AnimatedMarkedTitle value={copy.EQUIPES[0]}/></h2><p aria-label={copy.EQUIPES[1].replaceAll("*", "")}><Marked value={copy.EQUIPES[1]}/></p></div></section>; }
function formatPressDate(locale: Locale, value: string) { return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`)); }
function PressSection({ locale, copy }: { locale: Locale; copy: Copy }) {
  return <section id="presse" className="pr" data-r="sky"><AliasAnchors ids={["mesures", "measurements"]}/><div><h2 className="ti" aria-label={copy.PRESSE[0]}><AnimatedTitle>{copy.PRESSE[0]}</AnimatedTitle></h2><p className="agir"><a className="lien" href={localizedPath("/journal", locale)}>{copy.TOUSARTICLES[0]}</a></p></div><div id="pr">{HOME_PRESS.slice(0, 5).map(item => <a href={item.href} key={item.href}><strong>{item.title}</strong><span aria-hidden="true">↗</span><span className="s">{item.medium[locale]} · {formatPressDate(locale, item.date)}</span></a>)}</div></section>;
}
function BookingSection({ locale, copy, query }: { locale: Locale; copy: Copy; query: string }) {
  const params: Record<string, string> = {}; new URLSearchParams(query).forEach((value, key) => { params[key] = value; });
  const arrivalParameters = bookingParameters(params);
  const explicitUtmContent = bookingParameters({ utm_content: params.utm_content }).utm_content;
  const calendarParameters = arrivalParameters["metadata[source]"]
    ? arrivalParameters
    : bookingParameters({ ...params, source: "accueil-hero" });
  return <section id="contact" className="rdv" data-r="can" tabIndex={-1}><AliasAnchors ids={["reservation"]}/><h2 aria-label={copy.RDV[0].replaceAll("*", "")}><Marked value={copy.RDV[0]}/></h2><div><div className="cal"><ParritCalInline locale={locale} bookingParams={calendarParameters} theme="light" utmContentFollowsSource={!explicitUtmContent}/></div></div></section>;
}
function FaqSection({ locale, copy }: { locale: Locale; copy: Copy }) {
  const faq = Array.from({ length: 8 }, (_, index) => copy[`FAQ${index + 1}` as keyof Copy]);
  const graph = { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: locale, mainEntity: faq.map(entry => ({ "@type": "Question", name: entry[0], acceptedAnswer: { "@type": "Answer", text: `${entry[1]} ${entry[2]}` } })) };
  return <section id="questions" className="qa" data-r="off"><div><h2 className="ti" aria-label={copy.QUESTIONS[0]}><AnimatedTitle>{copy.QUESTIONS[0]}</AnimatedTitle></h2></div><div>{faq.map((entry, index) => <details open={index === 0} key={entry[0]}><summary>{entry[0]}</summary><p className="s">{entry[1]}</p><p className="s">{entry[2]}</p></details>)}</div><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replaceAll("<", "\\u003c") }}/></section>;
}
function FinalSection({ locale, copy, query }: { locale: Locale; copy: Copy; query: string }) {
  return <section className="fin" data-r="can"><div><h2 className="ti" aria-label={copy.MARQUE.join(" ").replaceAll("*", "")}><AnimatedTitle>{copy.MARQUE[0]}</AnimatedTitle> <em><AnimatedTitle>{copy.MARQUE[1].replaceAll("*", "")}</AnimatedTitle></em></h2><div className="agir"><AppointmentLink locale={locale} placement="fin" source="rdv-fin" query={query} label={copy.BOUTON[0]}><BrandConnector open/></AppointmentLink></div></div><div><footer><span>© 2026 Parrit.ai</span><a href={localizedPath("/journal", locale)}>{copy.PIED[0]}</a><a href={localizedPath("/legal", locale)}>{copy.PIED[1]}</a><LanguageLinks locale={locale}/></footer><div className="geant wm" aria-hidden="true">PARRIT<i>.</i>AI</div></div></section>;
}

export function HomeIsland({ locale, contactQuery = "" }: { locale: Locale; contactQuery?: string }) {
  const copy = HOME_ISLAND_TEXTS[locale];
  const clientCopy: HomeIslandClientCopy = {
    stages: [copy.ILE0, copy.ILE1, copy.ILE2, copy.ILE3, copy.ILE4, copy.ILE5, copy.ILE6],
    islets: [
      [copy.NOM_CABINETS[0], copy.ILOT_CABINETS[0]],
      [copy.NOM_EXPERTS[0], copy.ILOT_EXPERTS[0]],
      [copy.NOM_INTERVENANTS[0], copy.ILOT_INTERVENANTS[0]],
      [copy.NOM_CHERCHEURS[0], copy.ILOT_CHERCHEURS[0]],
      [copy.NOM_MARQUE[0], copy.ILOT_MARQUE[0]],
      [copy.NOM_STUDIOS[0], copy.ILOT_STUDIOS[0]],
      [copy.NOM_CONSULTANTS[0], copy.ILOT_CONSULTANTS[0]],
      [copy.NOM_INGENIEURS[0], copy.ILOT_INGENIEURS[0]],
      [copy.NOM_DEVELOPPEURS[0], copy.ILOT_DEVELOPPEURS[0]],
    ],
    pilot: [copy.NOM_PILOTAGE[0], copy.ETAGE3[1]],
  };
  return <main className="island-home" data-brand-mode="accessible" data-r="can"><HomeNavigation locale={locale} copy={copy} query={contactQuery}/><HeroSection locale={locale} copy={copy} query={contactQuery} clientCopy={clientCopy}/><LogoBand locale={locale}/><UsesSection locale={locale} copy={copy}/><RealisationsSection copy={copy}/><LayersSection locale={locale} copy={copy}/><TargetAndFieldSections copy={copy}/><PathSection locale={locale} copy={copy} query={contactQuery}/><TeamsSection copy={copy}/><PressSection locale={locale} copy={copy}/><BookingSection locale={locale} copy={copy} query={contactQuery}/><FaqSection locale={locale} copy={copy}/><FinalSection locale={locale} copy={copy} query={contactQuery}/><HomeIslandClient copy={clientCopy}/></main>;
}
