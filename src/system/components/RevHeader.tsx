"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { barePathname, localizedPath, type Locale } from "@/system/locale";
import { LanguageLink } from "./LanguageLink";
import { AppointmentLink } from "./AppointmentLink";
import "@/system/header-navigation.css";

function QueryAppointment({ locale, primary }: { locale: Locale; primary: boolean }) {
  const params = useSearchParams();
  const path = barePathname(usePathname() ?? "/");
  const staticPage = path === "/legal" || path === "/journal" || path.startsWith("/journal/");
  // Cached pages retain the shared SSR fallback; visit attribution is applied
  // after hydration. Home and booking keep their existing SSR contracts.
  const campaign = new URLSearchParams();
  params.forEach((value, key) => {
    if (key === "source" || key.startsWith("utm_")) campaign.append(key, value);
  });
  const query = staticPage ? campaign.toString() : params.toString();
  // The placement owns source; visit UTM values never replace rdv-nav.
  return <AppointmentLink locale={locale} placement="nav" query={query} primary={primary}/>;
}

export function RevHeader({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const [navigationPrimary, setNavigationPrimary] = useState(false);
  useEffect(() => {
    const close = () => header.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(menu => { menu.open = false; });
    close();
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const menu = header.current?.querySelector<HTMLDetailsElement>("details[open]"); close(); menu?.querySelector("summary")?.focus();
    };
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !header.current?.contains(event.target)) close(); };
    document.addEventListener("keydown", escape); document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", escape); document.removeEventListener("pointerdown", outside); };
  }, [pathname]);
  useEffect(() => {
    if (barePathname(pathname ?? "/") === "/rendez-vous") return;
    const contentActions = [...document.querySelectorAll<HTMLElement>("main .rev-button.exec")];
    if (contentActions.length === 0) {
      const frame = requestAnimationFrame(() => setNavigationPrimary(true));
      return () => cancelAnimationFrame(frame);
    }
    const visible = new Set<Element>();
    const sync = () => setNavigationPrimary(visible.size === 0);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      sync();
    }, { threshold: 0 });
    contentActions.forEach(action => {
      const bounds = action.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < innerHeight && bounds.right > 0 && bounds.left < innerWidth) visible.add(action);
      observer.observe(action);
    });
    const frame = requestAnimationFrame(sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);
  const fr = locale === "fr";
  const nav = fr ? [["offres", "Offres"], ["partenaires", "Partenaires"], ["parcours", "Le parcours"], ["questions", "Questions"]] : [["offers", "Offers"], ["team", "Partners"], ["path", "The path"], ["questions", "Questions"]];
  const journal = localizedPath("/journal", locale);
  const links = nav.flatMap(([anchor, label]) => [
    <a key={anchor} href={localizedPath(`/#${anchor}`, locale)}>{label}</a>,
    ...(anchor === "questions" ? [<a key="journal" href={journal} aria-current={pathname === journal || pathname?.startsWith(`${journal}/`) ? "page" : undefined}>Journal</a>] : []),
  ]);
  // A fragment-only link preserves the current query even before hydration.
  const bookingPage = barePathname(pathname ?? "/") === "/rendez-vous";
  const action = bookingPage ? <a className="btn rev-button ghost" href="#reservation">{fr ? "Prendre rendez-vous" : "Book a call"}</a> : <Suspense fallback={<AppointmentLink locale={locale} placement="nav" primary={false}/>}><QueryAppointment locale={locale} primary={navigationPrimary}/></Suspense>;
  return <header ref={header} className="cmdbar single-header" onClick={event => { if ((event.target as HTMLElement).closest("a")) header.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach(menu => { menu.open = false; }); }}>
    <div className="wrap">
      <a className="mark" href={localizedPath("/", locale)}>PARRIT.AI</a>
      <nav className="desktop-nav" aria-label={fr ? "Navigation principale" : "Main navigation"}>{links}</nav>
      <div className="languages" aria-label={fr ? "Langue" : "Language"}><LanguageLink locale="fr">FR</LanguageLink><LanguageLink locale="en">EN</LanguageLink></div>
      {action}
      <details className="mobile-menu">
        <summary>Menu</summary>
        <nav aria-label={fr ? "Navigation mobile" : "Mobile navigation"}>
          {links}
          {action}
        </nav>
      </details>
    </div>
  </header>;
}
