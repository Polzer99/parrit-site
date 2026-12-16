"use client";

import { useEffect } from "react";
import { HOME_ISLAND_TEXTS } from "@/system/home-island-texts.generated";
import type { Locale } from "@/system/locale";

type Cleanup = () => void;
type IslandItem = {
  z: SVGGElement;
  words: readonly string[];
  boat?: SVGGElement;
  route?: SVGPathElement;
  length?: number;
  centerX?: number;
  centerY?: number;
  from?: number;
  to?: number;
  time?: number;
  velocity?: number;
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

export function monter(root: HTMLElement, locale: Locale): Cleanup {
  const cleanups: Cleanup[] = [];
  const select = <T extends Element>(selector: string, scope: ParentNode = root) => scope.querySelector<T>(selector);
  const selectAll = <T extends Element>(selector: string, scope: ParentNode = root) => [...scope.querySelectorAll<T>(selector)];
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = media.matches;
  const copy = HOME_ISLAND_TEXTS[locale];
  let running = true;
  let frame = 0;
  if (!reduced) root.classList.add("js");
  cleanups.push(() => { running = false; root.classList.remove("js"); if (frame) cancelAnimationFrame(frame); });

  const on = <K extends keyof HTMLElementEventMap>(target: HTMLElement | Window | Document, type: K, listener: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
    target.addEventListener(type, listener as EventListener, options);
    cleanups.push(() => target.removeEventListener(type, listener as EventListener, options));
  };

  const ring = select<HTMLElement>("#ring");
  if (ring) {
    const cards = selectAll<HTMLElement>("article", ring);
    const count = cards.length;
    const step = 360 / count;
    const ray = 2080;
    let angle = 0;
    let target: number | null = null;
    let drag: readonly [number, number] | null = null;
    let visible = false;
    let hovered = false;
    const place = () => cards.forEach((card, index) => {
      const cardAngle = ((index * step + angle) % 360 + 540) % 360 - 180;
      const shown = Math.abs(cardAngle) < 32;
      card.style.visibility = shown ? "visible" : "hidden";
      if (shown) card.style.transform = `translateZ(${ray - 160}px) rotateY(${-cardAngle}deg) translateZ(${-ray}px)`;
    });
    const move = (direction: number) => {
      target = Math.round(((target ?? angle) + direction * step) / step) * step;
      if (reduced) { angle = target; place(); }
    };
    on(ring, "pointerdown", event => { drag = [event.clientX, angle]; target = null; ring.setPointerCapture(event.pointerId); });
    on(ring, "pointermove", event => { if (drag) { angle = drag[1] - (drag[0] - event.clientX) * .03; place(); } });
    on(ring, "pointerup", () => { drag = null; }); on(ring, "pointercancel", () => { drag = null; });
    on(ring, "mouseenter", () => { hovered = true; }); on(ring, "mouseleave", () => { hovered = false; });
    const previous = select<HTMLButtonElement>("#av"), next = select<HTMLButtonElement>("#ap");
    if (previous) on(previous, "click", () => move(1)); if (next) on(next, "click", () => move(-1));
    place();
    const turn = () => { if (!running || !visible) return; if (target !== null) angle += (target - angle) * .1; else if (!drag && !hovered) angle -= .024; place(); frame = requestAnimationFrame(turn); };
    if (!reduced) {
      const observer = new IntersectionObserver(([entry]) => { const wasVisible = visible; visible = entry.isIntersecting; if (visible && !wasVisible) turn(); });
      observer.observe(ring); cleanups.push(() => observer.disconnect());
    }
  }

  const sections = selectAll<HTMLElement>("[data-r]");
  const layers = selectAll<SVGGElement>("#etages .et");
  const wires = select<SVGGElement>("#fils");
  const layerItems = selectAll<HTMLElement>("#etages li");
  const clientNames = selectAll<HTMLElement>("#noms li");
  const clientLogos = selectAll<HTMLElement>("#pl > *");
  const clientTexts = selectAll<HTMLElement>("#pt > *");
  const names = select<HTMLElement>("#noms");
  const field = select<HTMLElement>(".dit p");
  const fieldWords = field ? selectAll<HTMLElement>("span", field) : [];
  const progress = (section: HTMLElement) => {
    const bounds = section.getBoundingClientRect();
    return clamp(-bounds.top / Math.max(1, bounds.height - innerHeight));
  };
  const activate = (items: readonly Element[], index: number) => items.forEach((item, itemIndex) => item.classList.toggle("on", itemIndex === index));
  const renderScroll = () => {
    const middle = innerHeight * .5;
    let register = "off";
    sections.forEach(section => { if (section.getBoundingClientRect().top < middle) register = section.dataset.r ?? register; });
    root.dataset.r = register;
    const layerSection = select<HTMLElement>("#etages");
    if (layerSection && layers.length === 3) {
      const p = progress(layerSection), first = reduced ? 1 : smooth(clamp((p - .2) * 4)), second = reduced ? 1 : smooth(clamp((p - .55) * 4));
      const z = [-165, -77 + (1 - first) * 260, 35 + (1 - second) * 260], opacity = [1, first, second];
      layers.forEach((layer, index) => { layer.setAttribute("transform", `translate(0 ${-z[index]})`); layer.style.opacity = String(opacity[index]); });
      if (wires) {
        const top = second > .02 ? z[2] : z[1];
        const points = [[-190, 190], [190, 190], [190, -190]];
        wires.innerHTML = points.map(([x, y]) => { const point = [380 + (x - y) * .866, 330 + (x + y) * .5]; return `<path d="M${point[0]} ${point[1] - z[0]}V${point[1] - top}" opacity="${second > .02 ? 1 : first}"/>`; }).join("");
      }
      activate(layerItems, p < .3 ? 0 : p < .65 ? 1 : 2);
    }
    if (field) {
      const bounds = field.getBoundingClientRect();
      const p = reduced ? 2 : clamp((innerHeight * .82 - bounds.top) / (bounds.height + innerHeight * .28));
      fieldWords.forEach((word, index) => word.classList.toggle("on", p > index / fieldWords.length));
    }
    const clients = select<HTMLElement>("#clients");
    if (clients && names && clientNames.length) {
      const p = progress(clients), index = Math.min(4, Math.floor(p * 5)), height = clientNames[0].offsetHeight;
      names.style.transform = `translateY(${-height / 2 - clamp(p * 5 - .5, 0, 4) * height}px)`;
      activate(clientNames, index); activate(clientLogos, index); activate(clientTexts, index);
    }
  };
  let scrollQueued = false;
  const queueScroll = () => { if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(() => { scrollQueued = false; if (running) renderScroll(); }); } };
  on(window, "scroll", queueScroll, { passive: true }); on(window, "resize", renderScroll); renderScroll();

  const titles = selectAll<HTMLElement>(".ti");
  if (!reduced) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("on"); observer.unobserve(entry.target); } }), { threshold: .2 });
    [...titles, ...selectAll<HTMLElement>("#ch")].forEach(item => observer.observe(item)); cleanups.push(() => observer.disconnect());
  } else titles.forEach(title => title.classList.add("on"));

  const svg = select<SVGSVGElement>("#ile");
  if (svg) {
    const film = Array.from({ length: 7 }, (_, index) => copy[`ILE${index}` as keyof typeof copy]) as readonly (readonly string[])[];
    const destinations = [
      [393, 166, copy.NOM_COURRIELS[0], copy.ILOT_COURRIELS[0]], [700, 162, copy.NOM_REUNIONS[0], copy.ILOT_REUNIONS[0]],
      [986, 206, copy.NOM_DOCUMENTS[0], copy.ILOT_DOCUMENTS[0]], [150, 236, copy.NOM_ENTREPRISE[0], copy.ILOT_ENTREPRISE[0]],
      [1030, 334, copy.NOM_ACHATS[0], copy.ILOT_ACHATS[0]], [1046, 600, copy.NOM_COMMANDES[0], copy.ILOT_COMMANDES[0]],
      [182, 648, copy.NOM_DEVIS[0], copy.ILOT_DEVIS[0]], [800, 748, copy.NOM_FACTURES[0], copy.ILOT_FACTURES[0]], [470, 758, copy.NOM_STOCKS[0], copy.ILOT_STOCKS[0]],
    ] as const;
    const seaLand = selectAll<SVGGeometryElement>(".ilot .terre", svg);
    const fleet: IslandItem[] = [];
    const stagePlaces = selectAll<SVGGElement>("[data-z]", svg);
    const namespace = "http://www.w3.org/2000/svg";
    const allZones = selectAll<SVGGElement>(".z", svg);
    allZones.forEach(zone => {
      const island = select<SVGGElement>(".ilot", zone); if (!island) return;
      const bounds = island.getBBox(), x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
      const destination = destinations.reduce((nearest, candidate) => Math.hypot(candidate[0] - x, candidate[1] - y) < Math.hypot(nearest[0] - x, nearest[1] - y) ? candidate : nearest);
      const hull = select<SVGGraphicsElement>(".coque", zone), boat = hull?.parentElement instanceof SVGGElement ? hull.parentElement : undefined;
      if (!zone.classList.contains("isle")) {
        const lift = document.createElementNS(namespace, "g"), bob = document.createElementNS(namespace, "g"); lift.setAttribute("class", "lev"); bob.setAttribute("class", "bob"); bob.style.animationDelay = `${-fleet.length * .83}s`; lift.append(bob);
        [...zone.childNodes].forEach(child => { if (child !== boat) bob.append(child); }); zone.prepend(lift); zone.classList.add("isle");
      }
      if (!zone.dataset.z) zone.dataset.ilot = destination[2];
      const label = select<SVGTextElement>(":scope > .lab", zone) ?? document.createElementNS(namespace, "text"); label.textContent = destination[2];
      const gravity = x < 300 ? 0 : x > 900 ? 1 : .5;
      label.setAttribute("x", String(gravity === 0 ? bounds.x + 6 : gravity === 1 ? bounds.x + bounds.width - 6 : x)); label.setAttribute("y", String(y < 400 ? bounds.y + bounds.height + 21 : bounds.y - 12)); label.setAttribute("class", "lab"); label.style.textAnchor = (["start", "middle", "end"] as const)[gravity * 2]; if (!label.isConnected) zone.append(label); zone.dataset.o = String(gravity * 100);
      const destinationWords: readonly string[] = [destination[2], destination[3]];
      if (!boat || !hull) { fleet.push({ z: zone, words: destinationWords }); return; }
      const boatBounds = boat.getBBox(), centerX = boatBounds.x + boatBounds.width / 2, centerY = boatBounds.y + boatBounds.height;
      let route: SVGPathElement | undefined, nearestDistance = Number.POSITIVE_INFINITY;
      selectAll<SVGPathElement>(".mer-route", svg).forEach(path => { const start = path.getPointAtLength(0), distance = Math.hypot(start.x - x, start.y - y); if (distance < nearestDistance) { nearestDistance = distance; route = path; } });
      if (!route) { fleet.push({ z: zone, words: destinationWords, boat }); return; }
      const length = route.getTotalLength(), water: number[] = [];
      for (let pointIndex = 0; pointIndex <= 80; pointIndex++) {
        const ratio = pointIndex / 80, point = route.getPointAtLength(length * ratio), probe = svg.createSVGPoint();
        const onLand = seaLand.some(land => [[0, 0], [-16, 0], [16, 0], [0, -8], [0, 10]].some(([u, v]) => { probe.x = point.x + u; probe.y = point.y + v; return land.isPointInFill?.(probe) ?? false; }));
        if (!onLand) water.push(ratio);
      }
      fleet.push({ z: zone, words: destinationWords, boat, route, length, centerX, centerY, from: Math.max(.42, water[0] ?? .3), to: water.at(-1) ?? .6, time: fleet.length * .37, velocity: 1 });
    });
    const wrapLabels = () => selectAll<SVGTextElement>("text", svg).forEach(text => {
      if (text.closest(".badge")) return;
      const parent = text.parentElement;
      let group: SVGGElement | null = parent?.tagName.toLowerCase() === "g" && parent.classList.contains("nom") ? parent as unknown as SVGGElement : null;
      if (!group) { const created = document.createElementNS(namespace, "g"); created.setAttribute("class", "nom"); text.before(created); created.append(document.createElementNS(namespace, "rect"), text); group = created; }
      const rect = select<SVGRectElement>(":scope > rect", group); if (!rect) return;
      const owner = text.closest<SVGGElement>(".isle"); if (owner) group.style.transformOrigin = `${owner.dataset.o}% 50%`;
      const bounds = text.getBBox(); rect.setAttribute("x", String(bounds.x - 8)); rect.setAttribute("y", String(bounds.y - 3)); rect.setAttribute("width", String(bounds.width + 16)); rect.setAttribute("height", String(bounds.height + 6));
    });
    wrapLabels(); void document.fonts.ready.then(() => { if (running) wrapLabels(); });
    const routeMap = new Map<string, SVGPathElement>(); for (let index = 0; index < 6; index++) { const route = select<SVGPathElement>(`[data-rt="${index}"]`, svg); if (route) routeMap.set(`r${index}`, route); }
    const fineRoutes = selectAll<SVGPathElement>("[data-f]", svg).map((path, index) => ({ path, length: path.getTotalLength(), offset: index / 6 }));
    const dots = selectAll<SVGCircleElement>("#paq circle", svg), head = dots.slice(0, 5), fineDots = dots.slice(5);
    head.forEach((circle, index) => { circle.setAttribute("r", String([9, 7, 5.5, 4, 3][index])); circle.setAttribute("fill", "var(--home-rose)"); circle.setAttribute("opacity", String(1 - index * .19)); });
    fineDots.forEach(circle => { circle.setAttribute("r", "3.2"); circle.setAttribute("fill", "var(--home-rose)"); });
    const waves = selectAll<SVGEllipseElement>("#ronds ellipse", svg), bars = selectAll<HTMLElement>("#pas i"), legendName = select<HTMLElement>("#ln"), legendText = select<HTMLElement>("#lt");
    const routeNames = [null, null, "r0", "r1", "r2", "r3", "r4"] as const;
    const focusPoints = [null, [262, 352], [332, 478], [470, 540], [640, 528], [722, 448], [838, 384]] as const;
    let stage = 0, stageTime = 0, previousTime = 0, playing = !reduced, islandVisible = false, hovered: SVGGElement | null = null;
    const setStage = (index: number) => { stage = index; stageTime = 0; if (legendName) legendName.textContent = film[index][0]; if (legendText) legendText.textContent = film[index][1]; stagePlaces.forEach(place => place.classList.toggle("vif", Number(place.dataset.z) === index)); };
    const sail = (delta: number) => fleet.forEach(item => { if (!item.route || !item.boat || item.length === undefined || item.from === undefined || item.to === undefined || item.time === undefined || item.velocity === undefined || item.centerX === undefined || item.centerY === undefined) return; item.velocity += ((item.z.classList.contains("vif") ? 5 : 1) - item.velocity) * .08; item.time += delta / 9000 * item.velocity; const q = .5 - .5 * Math.cos(item.time * Math.PI), point = item.route.getPointAtLength((item.from + (item.to - item.from) * q) * item.length); item.boat.setAttribute("transform", `translate(${point.x - item.centerX} ${point.y + 4 - item.centerY})`); });
    const islandFrame = (timestamp: number) => {
      const delta = Math.min(60, timestamp - (previousTime || timestamp)); previousTime = timestamp; if (!running || !islandVisible) return; if (playing && !hovered) stageTime += delta; if (!reduced) sail(delta);
      const route = routeNames[stage] ? routeMap.get(routeNames[stage] as string) : undefined, focus = focusPoints[stage];
      if (route) { const length = route.getTotalLength(), q = smooth(clamp(stageTime / 1300)); head.forEach((circle, index) => { const point = route.getPointAtLength(clamp(q - index * .045) * length); circle.setAttribute("cx", String(point.x)); circle.setAttribute("cy", String(point.y)); circle.style.display = q < 1 ? "" : "none"; }); } else head.forEach(circle => { circle.style.display = "none"; });
      waves.forEach((wave, index) => { const q = clamp((stageTime - 900 - index * 450) / 1500); wave.style.display = focus && q > 0 && q < 1 ? "" : "none"; if (focus) { wave.setAttribute("cx", String(focus[0])); wave.setAttribute("cy", String(focus[1])); wave.setAttribute("rx", String(46 + q * 46)); wave.setAttribute("ry", String((46 + q * 46) * .52)); wave.setAttribute("opacity", String(1 - q)); } });
      fineRoutes.forEach((routeItem, routeIndex) => [0, 1].forEach(copyIndex => { const dot = fineDots[routeIndex * 2 + copyIndex]; if (!dot) return; const point = routeItem.path.getPointAtLength(((timestamp / 5200 + routeItem.offset + copyIndex / 2) % 1) * routeItem.length); dot.setAttribute("cx", String(point.x)); dot.setAttribute("cy", String(point.y)); }));
      bars.forEach((bar, index) => { bar.style.width = `${index < stage ? 100 : index === stage ? clamp(stageTime / 3600) * 100 : 0}%`; });
      if (stageTime >= 3600 && playing) { const next = (stage + 1) % film.length; setStage(next); if (!next) playing = false; }
      frame = requestAnimationFrame(islandFrame);
    };
    const pilot = select<SVGPathElement>(".pl.coeur", svg)?.closest<SVGGElement>(".z"); if (pilot) fleet.push({ z: pilot, words: [copy.NOM_PILOTAGE[0], copy.ETAGE3[1]] });
    const itemFor = (zone: SVGGElement) => fleet.find(item => item.z === zone);
    const wordsFor = (zone: SVGGElement) => itemFor(zone)?.words ?? film[Number(zone.dataset.z)];
    const show = (zone: SVGGElement | null) => { if (hovered === zone) return; if (hovered) hovered.classList.remove("vif"); hovered = zone; if (!zone) { const saved = stageTime; setStage(stage); stageTime = saved; return; } stagePlaces.forEach(place => place.classList.remove("vif")); zone.classList.add("vif"); const words = wordsFor(zone); if (legendName) legendName.textContent = words[0]; if (legendText) legendText.textContent = words[1]; };
    [...stagePlaces, ...fleet.map(item => item.z)].forEach(zone => {
      zone.setAttribute("tabindex", "0"); zone.setAttribute("role", "button"); const words = wordsFor(zone); zone.setAttribute("aria-label", `${words[0]}. ${words[1]}`);
      const enter = (event: PointerEvent) => { if (event.pointerType === "mouse") show(zone); }, leave = (event: PointerEvent) => { if (event.pointerType === "mouse") show(null); }, click = () => show(zone), focus = () => show(zone), blur = () => show(null), key = (event: KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(zone); } };
      zone.addEventListener("pointerenter", enter); zone.addEventListener("pointerleave", leave); zone.addEventListener("click", click); zone.addEventListener("focus", focus); zone.addEventListener("blur", blur); zone.addEventListener("keydown", key);
      cleanups.push(() => { zone.removeEventListener("pointerenter", enter); zone.removeEventListener("pointerleave", leave); zone.removeEventListener("click", click); zone.removeEventListener("focus", focus); zone.removeEventListener("blur", blur); zone.removeEventListener("keydown", key); });
    });
    const frameView = () => { const bounds = svg.getBoundingClientRect(); if (!bounds.width || !bounds.height) return; const margin = 4, source = { x: 30, y: 127, width: 1094, height: 661 }, ratio = bounds.width / bounds.height, width = Math.max(source.width + 2 * margin, (source.height + 2 * margin) * ratio), height = width / ratio; svg.setAttribute("viewBox", `${source.x + source.width / 2 - width / 2} ${source.y + source.height / 2 - height / 2} ${width} ${height}`); svg.style.setProperty("--k", String(Math.max(1, Math.min(1.6, 15 / (15.5 * bounds.width / width))))); };
    const resize = new ResizeObserver(frameView); resize.observe(svg); cleanups.push(() => resize.disconnect()); frameView(); setStage(0); if (reduced) sail(0);
    selectAll<HTMLButtonElement>("#pas button").forEach((button, index) => on(button, "click", () => { show(null); playing = false; setStage(index); stageTime = 3599; }));
    const observer = new IntersectionObserver(([entry]) => { const wasVisible = islandVisible; islandVisible = entry.isIntersecting; if (islandVisible && !wasVisible) { previousTime = 0; frame = requestAnimationFrame(islandFrame); } }); observer.observe(svg); cleanups.push(() => observer.disconnect());
  }

  return () => { cleanups.reverse().forEach(cleanup => cleanup()); };
}

export function HomeIslandClient({ locale }: { locale: Locale }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".island-home");
    if (!root) return;
    return monter(root, locale);
  }, [locale]);
  return null;
}
