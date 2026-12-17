"use client";

import { useEffect } from "react";

type Cleanup = () => void;
export type HomeIslandClientCopy = {
  stages: readonly (readonly [string, string])[];
  islets: readonly (readonly [string, string])[];
  pilot: readonly [string, string];
};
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
const ISLET_LABEL_SIDES = [
  "top", "top", "top", "top", "top", "bottom", "bottom", "bottom", "bottom",
] as const;

export type DesktopIslandFrameInput = {
  svgWidth: number;
  svgHeight: number;
  svgTop: number;
  buttonBottom: number;
  labelHeight: number;
  topIslet: number;
  bottomIslet: number;
  contentLeft: number;
  contentRight: number;
};

export type DesktopIslandFrame = {
  scale: number;
  viewX: number;
  viewY: number;
  viewWidth: number;
  viewHeight: number;
  topReserve: number;
  bottomReserve: number;
};

/** Convert the screen-pixel reserves around fixed-size labels into an SVG viewBox. */
export function calculateDesktopIslandFrame(input: DesktopIslandFrameInput): DesktopIslandFrame {
  const {
    svgWidth, svgHeight, svgTop, buttonBottom, labelHeight,
    topIslet, bottomIslet, contentLeft, contentRight,
  } = input;
  const topReserve = Math.max(0, buttonBottom + 16 + labelHeight + 14 - svgTop);
  const bottomReserve = labelHeight + 14 + 12;
  const isletHeight = bottomIslet - topIslet;
  const contentWidth = contentRight - contentLeft;
  const verticalScale = (svgHeight - topReserve - bottomReserve) / isletHeight;
  const horizontalScale = (svgWidth - 8) / contentWidth;
  const scale = Math.min(verticalScale, horizontalScale);
  if (![svgWidth, svgHeight, labelHeight, isletHeight, contentWidth, scale].every(Number.isFinite) || scale <= 0) {
    throw new Error("Invalid desktop island frame measurements");
  }
  const viewWidth = svgWidth / scale;
  const viewHeight = svgHeight / scale;
  return {
    scale,
    viewX: contentLeft + contentWidth / 2 - viewWidth / 2,
    viewY: topIslet - topReserve / scale,
    viewWidth,
    viewHeight,
    topReserve,
    bottomReserve,
  };
}

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

export function monter(
  root: HTMLElement,
  copy: HomeIslandClientCopy,
  reduced: boolean,
): Cleanup {
  const cleanups: Cleanup[] = [];
  const select = <T extends Element>(
    selector: string,
    scope: ParentNode = root,
  ) => scope.querySelector<T>(selector);
  const selectAll = <T extends Element>(
    selector: string,
    scope: ParentNode = root,
  ) => [...scope.querySelectorAll<T>(selector)];
  let running = true;
  let ringFrame = 0;
  let scrollFrame = 0;
  let islandFrameId = 0;
  let viewFrame = 0;
  let labelFrame = 0;
  if (!reduced) root.classList.add("js");
  cleanups.push(() => {
    running = false;
    root.classList.remove("js");
    cancelAnimationFrame(ringFrame);
    cancelAnimationFrame(scrollFrame);
    cancelAnimationFrame(islandFrameId);
    cancelAnimationFrame(viewFrame);
    cancelAnimationFrame(labelFrame);
  });

  const on = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Window | Document,
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, listener as EventListener, options);
    cleanups.push(() =>
      target.removeEventListener(type, listener as EventListener, options)
    );
  };

  const mountCopies = () => {
    const ringSource = select<HTMLElement>("#ring");
    const originalCards = ringSource
      ? selectAll<HTMLElement>(":scope > article", ringSource)
      : [];
    for (let copyIndex = 0; copyIndex < 3; copyIndex += 1) {
      originalCards.forEach((card) => {
        const clone = card.cloneNode(true) as HTMLElement;
        clone.setAttribute("aria-hidden", "true");
        ringSource?.append(clone);
        cleanups.push(() => clone.remove());
      });
    }
    const band = select<HTMLUListElement>("#bande");
    const originalLogos = band
      ? selectAll<HTMLElement>(":scope > li", band)
      : [];
    for (let copyIndex = 0; copyIndex < 3; copyIndex += 1) {
      originalLogos.forEach((logo) => {
        const clone = logo.cloneNode(true) as HTMLElement;
        clone.setAttribute("aria-hidden", "true");
        band?.append(clone);
        cleanups.push(() => clone.remove());
      });
    }
  };
  mountCopies();

  const navAction = select<HTMLAnchorElement>(".nav .rev-button");
  const contentActions = selectAll<HTMLAnchorElement>("section .rev-button.exec");
  if (navAction && contentActions.length > 0) {
    const setFilled = (filled: boolean) => {
      navAction.classList.toggle("exec", filled);
      navAction.classList.toggle("ghost", !filled);
    };
    setFilled(false);
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      setFilled(visible.size === 0);
    }, { threshold: 0 });
    contentActions.forEach(action => observer.observe(action));
    cleanups.push(() => observer.disconnect());
  }

  const mountRing = () => {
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
      const place = () =>
        cards.forEach((card, index) => {
          const cardAngle = ((index * step + angle) % 360 + 540) % 360 - 180;
          const shown = Math.abs(cardAngle) < 32;
          card.style.visibility = shown ? "visible" : "hidden";
          if (shown) {
            card.style.transform = `translateZ(${
              ray - 160
            }px) rotateY(${-cardAngle}deg) translateZ(${-ray}px)`;
          }
        });
      const move = (direction: number) => {
        target = Math.round(((target ?? angle) + direction * step) / step) *
          step;
        if (reduced) {
          angle = target;
          place();
        }
      };
      on(ring, "pointerdown", (event) => {
        drag = [event.clientX, angle];
        target = null;
        ring.setPointerCapture(event.pointerId);
      });
      on(ring, "pointermove", (event) => {
        if (drag) {
          angle = drag[1] - (drag[0] - event.clientX) * .03;
          place();
        }
      });
      on(ring, "pointerup", () => {
        drag = null;
      });
      on(ring, "pointercancel", () => {
        drag = null;
      });
      on(ring, "mouseenter", () => {
        hovered = true;
      });
      on(ring, "mouseleave", () => {
        hovered = false;
      });
      const previous = select<HTMLButtonElement>("#av"),
        next = select<HTMLButtonElement>("#ap");
      if (previous) on(previous, "click", () => move(1));
      if (next) on(next, "click", () => move(-1));
      place();
      const turn = () => {
        if (!running || !visible) return;
        if (target !== null) angle += (target - angle) * .1;
        else if (!drag && !hovered) angle -= .024;
        place();
        cancelAnimationFrame(ringFrame);
        ringFrame = requestAnimationFrame(turn);
      };
      if (!reduced) {
        const observer = new IntersectionObserver((entries) => {
          const entry = entries.at(-1);
          if (!entry) return;
          const wasVisible = visible;
          visible = entry.isIntersecting;
          if (visible && !wasVisible) turn();
          if (!visible) cancelAnimationFrame(ringFrame);
        });
        observer.observe(ring);
        cleanups.push(() => observer.disconnect());
      }
    }
  };
  mountRing();

  const mountScrollScenes = () => {
    const sections = selectAll<HTMLElement>("[data-r]");
    const layers = selectAll<SVGGElement>("#etages .et");
    const wires = select<SVGGElement>("#fils");
    if (wires && !wires.querySelector("path")) {
      for (let index = 0; index < 3; index += 1) {
        wires.append(
          document.createElementNS("http://www.w3.org/2000/svg", "path"),
        );
      }
    }
    const layerItems = selectAll<HTMLElement>("#etages li");
    const clientNames = selectAll<HTMLElement>("#noms li");
    const clientLogos = selectAll<HTMLElement>("#pl > *");
    const clientTexts = selectAll<HTMLElement>("#pt > *");
    const names = select<HTMLElement>("#noms");
    const field = select<HTMLElement>(".dit p");
    const fieldWords = field ? selectAll<HTMLElement>("span", field) : [];
    const layerSection = select<HTMLElement>("#etages");
    const layerTitle = select<HTMLElement>("#etages h2");
    const layerDrawing = select<SVGSVGElement>("#etages svg");
    const clients = select<HTMLElement>("#clients");
    const staticClients = select<HTMLElement>("#clients .client-static");
    const activate = (items: readonly Element[], index: number) =>
      items.forEach((item, itemIndex) =>
        item.classList.toggle("on", itemIndex === index)
      );
    const renderScroll = () => {
      if (staticClients) staticClients.hidden = !((reduced && innerWidth <= 820) || innerHeight < 620);
      const middle = innerHeight * .5;
      const sectionBounds = sections.map((section) =>
        [section, section.getBoundingClientRect()] as const
      );
      const layerBounds = layerSection?.getBoundingClientRect();
      const layerTitleBounds = layerTitle?.getBoundingClientRect();
      const layerMatrix = layerDrawing?.getScreenCTM();
      const layerBoxes = layers.map((layer) => layer.getBBox());
      const fieldBounds = field?.getBoundingClientRect();
      const clientBounds = clients?.getBoundingClientRect();
      const clientNameHeight = clientNames[0]?.offsetHeight ?? 0;
      let register = "off";
      sectionBounds.forEach(([section, bounds]) => {
        if (bounds.top < middle) register = section.dataset.r ?? register;
      });
      root.dataset.r = register;
      if (
        layerSection && layerBounds && layers.length === 3 &&
        layerBounds.bottom > 0 && layerBounds.top < innerHeight
      ) {
        const p = clamp(
            -layerBounds.top / Math.max(1, layerBounds.height - innerHeight),
          ),
          first = reduced ? 1 : smooth(clamp((p - .2) * 4)),
          second = reduced ? 1 : smooth(clamp((p - .55) * 4));
        const rawZ = [-165, -77 + (1 - first) * 260, 35 + (1 - second) * 260];
        const z = rawZ.map((offset, index) => {
          if (index === 0 || !layerTitleBounds || !layerMatrix) return offset;
          const box = layerBoxes[index];
          const scale = Math.hypot(layerMatrix.c, layerMatrix.d);
          if (!box || scale <= 0) return offset;
          const unshiftedTop = layerMatrix.b * box.x +
            layerMatrix.d * box.y + layerMatrix.f;
          const maximumOffset = (unshiftedTop - layerTitleBounds.bottom - 8) /
            scale;
          return Math.min(offset, maximumOffset);
        });
        const opacity = [1, first, second];
        layers.forEach((layer, index) => {
          layer.setAttribute("transform", `translate(0 ${-z[index]})`);
          layer.style.opacity = String(opacity[index]);
        });
        if (wires) {
          const top = second > .02 ? z[2] : z[1];
          const points = [[-190, 190], [190, 190], [190, -190]];
          const paths = selectAll<SVGPathElement>("path", wires);
          points.forEach(([x, y], index) => {
            const point = [380 + (x - y) * .866, 330 + (x + y) * .5];
            const path = paths[index];
            if (!path) return;
            const d = `M${point[0]} ${point[1] - z[0]}V${point[1] - top}`;
            const opacityValue = String(second > .02 ? 1 : first);
            if (path.getAttribute("d") !== d) path.setAttribute("d", d);
            if (path.getAttribute("opacity") !== opacityValue) {
              path.setAttribute("opacity", opacityValue);
            }
          });
        }
        activate(layerItems, p < .3 ? 0 : p < .65 ? 1 : 2);
      }
      if (
        field && fieldBounds && fieldBounds.bottom > 0 &&
        fieldBounds.top < innerHeight
      ) {
        const p = reduced ? 2 : clamp(
          (innerHeight * .82 - fieldBounds.top) /
            (fieldBounds.height + innerHeight * .28),
        );
        fieldWords.forEach((word, index) =>
          word.classList.toggle("on", p > index / fieldWords.length)
        );
      }
      if (
        clients && clientBounds && names && clientNames.length &&
        clientBounds.bottom > 0 && clientBounds.top < innerHeight
      ) {
        const p = clamp(
            -clientBounds.top / Math.max(1, clientBounds.height - innerHeight),
          ),
          index = Math.min(4, Math.floor(p * 5));
        names.style.transform = `translateY(${
          -clientNameHeight / 2 - clamp(p * 5 - .5, 0, 4) * clientNameHeight
        }px)`;
        activate(clientNames, index);
        activate(clientLogos, index);
        activate(clientTexts, index);
      }
    };
    let scrollQueued = false;
    const queueScroll = () => {
      if (!scrollQueued) {
        scrollQueued = true;
        cancelAnimationFrame(scrollFrame);
        scrollFrame = requestAnimationFrame(() => {
          scrollQueued = false;
          if (running) renderScroll();
        });
      }
    };
    on(window, "scroll", queueScroll, { passive: true });
    on(window, "resize", queueScroll);
    renderScroll();
  };
  mountScrollScenes();

  const mountTitles = () => {
    const titles = selectAll<HTMLElement>(".ti");
    if (!reduced) {
      const observer = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("on");
              observer.unobserve(entry.target);
            }
          }),
        { threshold: .2 },
      );
      [...titles, ...selectAll<HTMLElement>("#ch")].forEach((item) =>
        observer.observe(item)
      );
      cleanups.push(() => observer.disconnect());
    } else titles.forEach((title) => title.classList.add("on"));
  };
  mountTitles();

  const svg = select<SVGSVGElement>("#ile");
  if (svg) {
    let islandMounted = false;
    const mountIsland = () => {
      if (islandMounted || !running) return;
      islandMounted = true;
      const film = copy.stages;
      const destinations = [
        [393, 166, ...copy.islets[0]],
        [700, 162, ...copy.islets[1]],
        [986, 206, ...copy.islets[2]],
        [150, 236, ...copy.islets[3]],
        [1030, 334, ...copy.islets[4]],
        [1046, 600, ...copy.islets[5]],
        [182, 648, ...copy.islets[6]],
        [800, 748, ...copy.islets[7]],
        [470, 758, ...copy.islets[8]],
      ] as const;
      const seaLand = selectAll<SVGGeometryElement>(".ilot .terre", svg);
      const fleet: IslandItem[] = [];
      const stagePlaces = selectAll<SVGGElement>("[data-z]", svg);
      const namespace = "http://www.w3.org/2000/svg";
      const allZones = selectAll<SVGGElement>(".z", svg);
      allZones.forEach((zone) => {
        const island = select<SVGGElement>(".ilot", zone);
        if (!island) return;
        const bounds = island.getBBox(),
          x = bounds.x + bounds.width / 2,
          y = bounds.y + bounds.height / 2;
        const destination = destinations.reduce((nearest, candidate) =>
          Math.hypot(candidate[0] - x, candidate[1] - y) <
              Math.hypot(nearest[0] - x, nearest[1] - y)
            ? candidate
            : nearest
        );
        zone.dataset.islandIndex = String(destinations.indexOf(destination));
        const hull = select<SVGGraphicsElement>(".coque", zone),
          boat = hull?.parentElement instanceof SVGGElement
            ? hull.parentElement
            : undefined;
        if (!zone.classList.contains("isle")) {
          const lift = document.createElementNS(namespace, "g"),
            bob = document.createElementNS(namespace, "g");
          lift.setAttribute("class", "lev");
          bob.setAttribute("class", "bob");
          bob.style.animationDelay = `${-fleet.length * .83}s`;
          lift.append(bob);
          [...zone.childNodes].forEach((child) => {
            if (child !== boat) bob.append(child);
          });
          zone.prepend(lift);
          zone.classList.add("isle");
        }
        if (!zone.dataset.z) zone.dataset.ilot = destination[2];
        const label = select<SVGTextElement>(":scope > .lab", zone) ??
          document.createElementNS(namespace, "text");
        label.textContent = destination[2];
        const gravity = x < 300 ? 0 : x > 900 ? 1 : .5;
        label.setAttribute(
          "x",
          String(
            gravity === 0
              ? bounds.x + 6
              : gravity === 1
              ? bounds.x + bounds.width - 6
              : x,
          ),
        );
        label.setAttribute(
          "y",
          String(y < 400 ? bounds.y + bounds.height + 21 : bounds.y - 12),
        );
        label.setAttribute("class", "lab");
        label.style.textAnchor =
          (["start", "middle", "end"] as const)[gravity * 2];
        if (!label.isConnected) zone.append(label);
        zone.dataset.o = String(gravity * 100);
        const destinationWords: readonly string[] = [
          destination[2],
          destination[3],
        ];
        if (!boat || !hull) {
          fleet.push({ z: zone, words: destinationWords });
          return;
        }
        const boatBounds = boat.getBBox(),
          centerX = boatBounds.x + boatBounds.width / 2,
          centerY = boatBounds.y + boatBounds.height;
        let route: SVGPathElement | undefined,
          nearestDistance = Number.POSITIVE_INFINITY;
        selectAll<SVGPathElement>(".mer-route:not(.visitor-route)", svg).forEach((path) => {
          const start = path.getPointAtLength(0),
            distance = Math.hypot(start.x - x, start.y - y);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            route = path;
          }
        });
        if (!route) {
          fleet.push({ z: zone, words: destinationWords, boat });
          return;
        }
        const length = route.getTotalLength(), water: number[] = [];
        for (let pointIndex = 0; pointIndex <= 80; pointIndex++) {
          const ratio = pointIndex / 80,
            point = route.getPointAtLength(length * ratio),
            probe = svg.createSVGPoint();
          const onLand = seaLand.some((land) =>
            [[0, 0], [-16, 0], [16, 0], [0, -8], [0, 10]].some(([u, v]) => {
              probe.x = point.x + u;
              probe.y = point.y + v;
              return land.isPointInFill?.(probe) ?? false;
            })
          );
          if (!onLand) water.push(ratio);
        }
        const from = Math.max(.42, water[0] ?? .3);
        const to = water.at(-1) ?? .6;
        zone.dataset.boatFrom = String(from);
        zone.dataset.boatTo = String(to);
        fleet.push({
          z: zone,
          words: destinationWords,
          boat,
          route,
          length,
          centerX,
          centerY,
          from,
          to,
          time: fleet.length * .37,
          velocity: 1,
        });
      });
      const labelLayer = document.createElementNS(namespace, "g");
      labelLayer.setAttribute("id", "island-label-layer");
      labelLayer.setAttribute("class", "island-label-layer");
      svg.append(labelLayer);
      const labelOwners = new Map<SVGGElement, SVGGElement>();
      const wrapLabels = () => {
        selectAll<SVGTextElement>("text", svg).forEach((text) => {
          if (text.closest(".badge")) return;
          const parent = text.parentElement;
          let group: SVGGElement | null =
            parent?.tagName.toLowerCase() === "g" &&
              parent.classList.contains("nom")
              ? parent as unknown as SVGGElement
              : null;
          if (!group) {
            const created = document.createElementNS(namespace, "g");
            created.setAttribute("class", "nom");
            text.before(created);
            created.append(document.createElementNS(namespace, "rect"), text);
            group = created;
          }
          const owner = labelOwners.get(group) ?? text.closest<SVGGElement>(".z");
          if (!owner) return;
          if (!labelOwners.has(group)) {
            const ownerId = `island-label-${labelOwners.size}`;
            owner.dataset.labelOwner = ownerId;
            group.dataset.labelOwner = ownerId;
            group.dataset.labelKind = owner.dataset.ilot ? "islet" : "place";
            if (owner.dataset.z) group.dataset.labelStage = owner.dataset.z;
            labelOwners.set(group, owner);
            labelLayer.append(group);
          }
          const rect = select<SVGRectElement>(":scope > rect", group);
          if (!rect) return;
          if (owner.dataset.ilot) {
            group.style.transformOrigin = "50% 50%";
          }
          const bounds = text.getBBox();
          rect.setAttribute("x", String(bounds.x - 8));
          rect.setAttribute("y", String(bounds.y - 3));
          rect.setAttribute("width", String(bounds.width + 16));
          rect.setAttribute("height", String(bounds.height + 6));
        });
      };
      wrapLabels();
      const syncLabelStates = () => {
        labelOwners.forEach((owner, label) => {
          label.classList.toggle("vif", owner.classList.contains("vif"));
          label.classList.toggle("focused", owner.matches(":focus-visible"));
        });
      };
      type ScreenBox = {
        left: number;
        right: number;
        top: number;
        bottom: number;
      };
      const overlaps = (first: ScreenBox, second: ScreenBox, margin = 0) =>
        first.left < second.right + margin &&
        first.right > second.left - margin &&
        first.top < second.bottom + margin &&
        first.bottom > second.top - margin;
      const screenBox = (rect: DOMRect): ScreenBox => ({
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      });
      const samplePath = (path: SVGPathElement, from = 0, to = 1) => {
        const matrix = path.getScreenCTM();
        if (!matrix) return [];
        const length = path.getTotalLength();
        return Array.from({ length: 81 }, (_, index) => {
          const point = path.getPointAtLength(
            length * (from + (to - from) * index / 80),
          );
          return new DOMPoint(point.x, point.y).matrixTransform(matrix);
        });
      };
      const layoutLabels = () => {
        labelLayer.dataset.measuring = "true";
        svg.dataset.measuring = "true";
        const labels = [...labelOwners.keys()];
        labels.forEach((label) => {
          label.style.removeProperty("--label-layout-x");
          label.style.removeProperty("--label-layout-y");
          label.dataset.layoutX = "0";
          label.dataset.layoutY = "0";
        });
        const mobile = svg.getBoundingClientRect().width <= 820;
        const svgBounds = screenBox(svg.getBoundingClientRect());
        const svgMatrix = svg.getScreenCTM();
        if (!svgMatrix) {
          delete labelLayer.dataset.measuring;
          delete svg.dataset.measuring;
          return;
        }
        const scale = Math.hypot(svgMatrix.a, svgMatrix.b) || 1;
        const buildings = selectAll<SVGGraphicsElement>(
          ".b-blanc,.b-ciel,.b-aqua,.b-encre,.b-canard,.b-chaud",
          svg,
        ).map((building) => screenBox(building.getBoundingClientRect()));
        const bridgePoints = selectAll<SVGPathElement>(".pont", svg)
          .flatMap((path) => samplePath(path));
        const mainIslandShapes = selectAll<SVGGeometryElement>(
          ".ilot > .lagon,.ilot > .terre",
          svg,
        ).filter((shape) => !shape.closest(".z"));
        const touchesMainIsland = (candidate: ScreenBox) => {
          const inverse = svg.getScreenCTM()?.inverse();
          if (!inverse) return false;
          const horizontalCount = Math.max(2, Math.ceil((candidate.right - candidate.left) / 4) + 1);
          const verticalCount = Math.max(2, Math.ceil((candidate.bottom - candidate.top) / 4) + 1);
          const horizontal = Array.from({ length: horizontalCount }, (_, index) =>
            candidate.left + (candidate.right - candidate.left) * index / (horizontalCount - 1));
          const vertical = Array.from({ length: verticalCount }, (_, index) =>
            candidate.top + (candidate.bottom - candidate.top) * index / (verticalCount - 1));
          return horizontal.some((x) => vertical.some((y) => {
            const point = new DOMPoint(x, y).matrixTransform(inverse);
            return mainIslandShapes.some((shape) => shape.isPointInFill(point));
          }));
        };
        const boatBoxes = fleet.flatMap((item) => {
          if (
            !item.route || !item.boat || item.from === undefined ||
            item.to === undefined
          ) return [];
          const boat = item.boat.getBoundingClientRect();
          return samplePath(item.route, item.from, item.to).map((point) => ({
            left: point.x - boat.width / 2,
            right: point.x + boat.width / 2,
            top: point.y + 4 * scale - boat.height,
            bottom: point.y + 4 * scale,
          }));
        });
        const placed: ScreenBox[] = [];
        type IsletPlacement = {
          label: SVGGElement;
          island: SVGGraphicsElement;
          bounds: ScreenBox;
        };
        const isletPlacements: IsletPlacement[] = [];
        const separateIsletLabels = () => {
          for (let pass = 0; pass < 4; pass += 1) {
            let changed = false;
            for (let firstIndex = 0; firstIndex < isletPlacements.length; firstIndex += 1) {
              for (let secondIndex = firstIndex + 1; secondIndex < isletPlacements.length; secondIndex += 1) {
                const first = isletPlacements[firstIndex];
                const second = isletPlacements[secondIndex];
                const verticalOverlap = Math.min(first.bounds.bottom, second.bounds.bottom) -
                  Math.max(first.bounds.top, second.bounds.top);
                if (verticalOverlap <= 0) continue;
                const firstCenter = (first.bounds.left + first.bounds.right) / 2;
                const secondCenter = (second.bounds.left + second.bounds.right) / 2;
                const [left, right] = firstCenter <= secondCenter
                  ? [first, second]
                  : [second, first];
                const missingGap = left.bounds.right + 4 - right.bounds.left;
                if (missingGap <= 0) continue;
                const shift = missingGap / 2;
                const move = (placement: IsletPlacement, requested: number) => {
                  const land = screenBox(placement.island.getBoundingClientRect());
                  const labelCenter = (placement.bounds.left + placement.bounds.right) / 2;
                  const landCenter = (land.left + land.right) / 2;
                  const currentOffset = labelCenter - landCenter;
                  const applied = Math.max(-24 - currentOffset, Math.min(24 - currentOffset, requested));
                  const layoutX = Number(placement.label.dataset.layoutX ?? 0) + applied / scale;
                  placement.label.dataset.layoutX = String(layoutX);
                  placement.label.style.setProperty("--label-layout-x", `${layoutX}px`);
                  Object.assign(placement.bounds, screenBox(placement.label.getBoundingClientRect()));
                  return applied;
                };
                const leftShift = move(left, -shift);
                const rightShift = move(right, shift);
                changed ||= Math.abs(leftShift) > .01 || Math.abs(rightShift) > .01;
              }
            }
            if (!changed) break;
          }
        };
        const ordered = labels
          .map((label) => ({ label, bounds: screenBox(label.getBoundingClientRect()) }))
          .sort((first, second) => {
            const firstIslet = first.label.dataset.labelKind === "islet" ? 1 : 0;
            const secondIslet = second.label.dataset.labelKind === "islet" ? 1 : 0;
            return secondIslet - firstIslet ||
              (second.bounds.right - second.bounds.left) -
                (first.bounds.right - first.bounds.left);
          });
        let remainingIslets = ordered.filter(({ label }) =>
          label.dataset.labelKind === "islet"
        ).length;
        ordered.forEach(({ label, bounds }) => {
          const owner = labelOwners.get(label);
          if (!owner) return;
          const islandIndex = owner.dataset.islandIndex === undefined
            ? undefined
            : Number(owner.dataset.islandIndex);
          if (islandIndex !== undefined) {
            const island = select<SVGGraphicsElement>(".ilot", owner);
            if (!island) return;
            const side = ISLET_LABEL_SIDES[islandIndex];
            const gap = 10;
            let layoutX = 0;
            let layoutY = 0;
            let actual = bounds;
            for (let correction = 0; correction < 4; correction += 1) {
              const land = screenBox(island.getBoundingClientRect());
              const deltaX = (land.left + land.right - actual.left - actual.right) / 2;
              const deltaY = side === "top"
                ? land.top - gap - actual.bottom
                : land.bottom + gap - actual.top;
              layoutX += deltaX / scale;
              layoutY += deltaY / scale;
              label.style.setProperty("--label-layout-x", `${layoutX}px`);
              label.style.setProperty("--label-layout-y", `${layoutY}px`);
              actual = screenBox(label.getBoundingClientRect());
              if (Math.abs(deltaX) <= .25 && Math.abs(deltaY) <= .25) break;
            }
            label.dataset.labelSide = side;
            label.dataset.layoutX = String(layoutX);
            label.dataset.layoutY = String(layoutY);
            placed.push(actual);
            isletPlacements.push({ label, island, bounds: actual });
            remainingIslets -= 1;
            if (remainingIslets === 0) separateIsletLabels();
            return;
          }
          delete label.dataset.labelSide;
          if (mobile) {
            placed.push(bounds);
            return;
          }
          const ownerBounds = owner.getBBox();
          const ownerCenterX = ownerBounds.x + ownerBounds.width / 2;
          const ownerCenterY = ownerBounds.y + ownerBounds.height / 2;
          let preferredX = ownerCenterX - 580;
          let preferredY = ownerCenterY - 455;
          if (owner.dataset.islandIndex === "3") {
            preferredX = -1;
            preferredY = 0;
          } else if (owner.dataset.islandIndex === "1") {
            preferredX = 1;
            preferredY = 0;
          }
          const preferredLength = Math.hypot(preferredX, preferredY) || 1;
          preferredX /= preferredLength;
          preferredY /= preferredLength;
          const candidates: { x: number; y: number; score: number }[] = [];
          for (let x = -228; x <= 228; x += 12) {
            for (let y = -180; y <= 180; y += 12) {
              if (owner.dataset.islandIndex === "3" && x > -12) continue;
              if (owner.dataset.islandIndex === "1" && x < 12) continue;
              const distance = Math.hypot(x, y);
              const direction = x * preferredX + y * preferredY;
              candidates.push({ x, y, score: distance - direction * .32 });
            }
          }
          candidates.sort((first, second) => first.score - second.score);
          const expansionX = (bounds.right - bounds.left) * .1;
          const expansionY = (bounds.bottom - bounds.top) * .1;
          const chosen = candidates.find(({ x, y }) => {
            const candidate = {
              left: bounds.left + x * scale - expansionX,
              right: bounds.right + x * scale + expansionX,
              top: bounds.top + y * scale - expansionY,
              bottom: bounds.bottom + y * scale + expansionY,
            };
            if (
              candidate.left < svgBounds.left + 4 ||
              candidate.right > svgBounds.right - 4 ||
              candidate.top < svgBounds.top + 4 ||
              candidate.bottom > svgBounds.bottom - 4
            ) return false;
            if (buildings.some((building) => overlaps(candidate, building, 4))) {
              return false;
            }
            if (boatBoxes.some((boat) => overlaps(candidate, boat, 4))) {
              return false;
            }
            if (placed.some((other) => overlaps(candidate, other, 4))) {
              return false;
            }
            if (owner.dataset.ilot && touchesMainIsland(candidate)) {
              return false;
            }
            return !bridgePoints.some((point) =>
              point.x >= candidate.left - 4 &&
              point.x <= candidate.right + 4 &&
              point.y >= candidate.top - 4 &&
              point.y <= candidate.bottom + 4
            );
          }) ?? candidates[0];
          label.dataset.layoutX = String(chosen.x);
          label.dataset.layoutY = String(chosen.y);
          label.style.setProperty("--label-layout-x", `${chosen.x}px`);
          label.style.setProperty("--label-layout-y", `${chosen.y}px`);
          placed.push({
            left: bounds.left + chosen.x * scale - expansionX,
            right: bounds.right + chosen.x * scale + expansionX,
            top: bounds.top + chosen.y * scale - expansionY,
            bottom: bounds.bottom + chosen.y * scale + expansionY,
          });
        });
        delete labelLayer.dataset.measuring;
        delete svg.dataset.measuring;
        labelLayer.dataset.layoutReady = mobile ? "mobile" : "desktop";
      };
      const boundActiveLabels = () => {
        labelLayer.dataset.measuring = "true";
        svg.dataset.measuring = "true";
        const viewportWidth = document.documentElement.clientWidth;
        const viewportHeight = document.documentElement.clientHeight;
        const svgBounds = svg.getBoundingClientRect();
        const viewBox = svg.viewBox.baseVal;
        const svgScale = Math.min(svgBounds.width / viewBox.width, svgBounds.height / viewBox.height) || 1;
        const margin = 9;
        selectAll<SVGGElement>(".nom", labelLayer).forEach((label) => {
          if (!label.classList.contains("vif")) {
            label.style.removeProperty("--label-shift-x");
            label.style.removeProperty("--label-shift-y");
            label.dataset.shiftX = "0";
            label.dataset.shiftY = "0";
            return;
          }
          let shiftX = Number(label.dataset.shiftX ?? 0);
          let shiftY = Number(label.dataset.shiftY ?? 0);
          for (let correction = 0; correction < 2; correction += 1) {
            const bounds = label.getBoundingClientRect();
            const deltaX = bounds.left < margin
              ? margin - bounds.left
              : bounds.right > viewportWidth - margin
              ? viewportWidth - margin - bounds.right
              : 0;
            const deltaY = bounds.top < margin
              ? margin - bounds.top
              : bounds.bottom > viewportHeight - margin
              ? viewportHeight - margin - bounds.bottom
              : 0;
            if (Math.abs(deltaX) > .25) {
              shiftX += deltaX / svgScale;
              label.dataset.shiftX = String(shiftX);
              label.style.setProperty("--label-shift-x", `${shiftX}px`);
            }
            if (Math.abs(deltaY) > .25) {
              shiftY += deltaY / svgScale;
              label.dataset.shiftY = String(shiftY);
              label.style.setProperty("--label-shift-y", `${shiftY}px`);
            }
            if (Math.abs(deltaX) <= .25 && Math.abs(deltaY) <= .25) break;
          }
        });
        delete labelLayer.dataset.measuring;
        delete svg.dataset.measuring;
      };
      const queueLabelBounds = () => {
        cancelAnimationFrame(labelFrame);
        labelFrame = requestAnimationFrame(boundActiveLabels);
      };
      const queueLabelLayout = () => {
        cancelAnimationFrame(labelFrame);
        labelFrame = requestAnimationFrame(() => {
          layoutLabels();
          syncLabelStates();
          boundActiveLabels();
        });
      };
      const labelTransitionEnd = (event: TransitionEvent) => {
        if (!(event.target instanceof SVGElement)) return;
        if (event.target.classList.contains("nom")) queueLabelBounds();
        if (event.target.classList.contains("lev")) queueLabelLayout();
      };
      svg.addEventListener("transitionend", labelTransitionEnd);
      cleanups.push(() => svg.removeEventListener("transitionend", labelTransitionEnd));
      cleanups.push(() => {
        labelOwners.forEach((owner, label) => {
          label.classList.remove("vif", "focused");
          label.style.removeProperty("--label-layout-x");
          label.style.removeProperty("--label-layout-y");
          owner.append(label);
          delete owner.dataset.labelOwner;
        });
        labelLayer.remove();
      });
      void document.fonts.ready.then(() => {
        if (running) {
          wrapLabels();
          queueLabelLayout();
        }
      });
      const routeMap = new Map<
        string,
        { path: SVGPathElement; length: number }
      >();
      for (let index = 0; index < 6; index++) {
        const path = select<SVGPathElement>(`[data-rt="${index}"]`, svg);
        if (path) {
          routeMap.set(`r${index}`, { path, length: path.getTotalLength() });
        }
      }
      const visitorLayer = select<SVGGElement>(".visitor-arrivals", svg);
      const visitorRoute = select<SVGPathElement>(".visitor-route", svg);
      const visitorBoats = selectAll<SVGGElement>(".visitor-boat", svg);
      const visitorHalo = select<SVGCircleElement>(".halo-phare", svg);
      let visitorLength = visitorRoute?.getTotalLength() ?? 0;
      let visitorTime = 320;
      const visitorArrival = (delta: number) => {
        if (!visitorLayer || !visitorRoute || !visitorLength) return;
        if (!reduced) visitorTime = (visitorTime + delta) % 10500;
        const progress: number[] = [];
        visitorBoats.forEach((boat, index) => {
          if (reduced && index > 0) {
            boat.style.opacity = "0";
            boat.style.display = "none";
            return;
          }
          const localTime = reduced ? 6160 : visitorTime - index * 3500;
          if (localTime < 0 || localTime > 7000) {
            boat.style.opacity = "0";
            return;
          }
          const raw = clamp(localTime / 7000);
          const eased = 1 - (1 - raw) * (1 - raw);
          const point = visitorRoute.getPointAtLength(eased * visitorLength);
          const next = visitorRoute.getPointAtLength(Math.min(visitorLength, eased * visitorLength + 1));
          const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
          boat.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
          boat.style.display = "";
          boat.style.opacity = String(reduced ? 1 : clamp((1 - raw) / .12));
          progress.push(raw);
        });
        if (visitorHalo) {
          const pulse = progress.reduce((largest, raw) => {
            const phase = clamp((raw - .82) / .18);
            return Math.max(largest, Math.sin(phase * Math.PI));
          }, 0);
          visitorHalo.classList.toggle("visitor-arrival", pulse > 0);
          visitorHalo.style.transform = `scale(${1 + pulse * .85})`;
          visitorHalo.style.opacity = String(.25 + pulse * .45);
        }
        visitorLayer.dataset.reduced = String(reduced);
      };
      visitorArrival(0);
      cleanups.push(() => {
        visitorBoats.forEach(boat => {
          boat.style.removeProperty("display");
          boat.style.removeProperty("opacity");
        });
        visitorHalo?.classList.remove("visitor-arrival");
        visitorHalo?.style.removeProperty("transform");
        visitorHalo?.style.removeProperty("opacity");
        visitorLayer?.removeAttribute("data-reduced");
        visitorLayer?.removeAttribute("data-running");
      });
      const fineRoutes = selectAll<SVGPathElement>("[data-f]", svg).map((
        path,
        index,
      ) => ({ path, length: path.getTotalLength(), offset: index / 6 }));
      const dots = selectAll<SVGCircleElement>("#paq circle", svg),
        head = dots.slice(0, 5),
        fineDots = dots.slice(5);
      head.forEach((circle, index) => {
        circle.setAttribute("r", String([9, 7, 5.5, 4, 3][index]));
        circle.setAttribute("fill", "var(--home-rose)");
        circle.setAttribute("opacity", String(1 - index * .19));
      });
      fineDots.forEach((circle) => {
        circle.setAttribute("r", "3.2");
        circle.setAttribute("fill", "var(--home-rose)");
      });
      const waves = selectAll<SVGEllipseElement>("#ronds ellipse", svg),
        bars = selectAll<HTMLElement>("#pas i"),
        legendVariants = selectAll<HTMLElement>(".legend-variant");
      const showLegend = (words: readonly string[]) => {
        legendVariants.forEach((variant) => {
          const active = variant.querySelector("b")?.textContent === words[0] &&
            variant.querySelector("span")?.textContent === words[1];
          variant.classList.toggle("active", active);
          if (active) variant.removeAttribute("aria-hidden");
          else variant.setAttribute("aria-hidden", "true");
        });
      };
      const routeNames = [null, null, "r0", "r1", "r2", "r3", "r4"] as const;
      const focusPoints = [
        null,
        [262, 352],
        [332, 478],
        [470, 540],
        [640, 528],
        [722, 448],
        [838, 384],
      ] as const;
      let stage = 0,
        stageTime = 0,
        previousTime = 0,
        playing = !reduced,
        islandVisible = false,
        hovered: SVGGElement | null = null;
      const setStage = (index: number) => {
        stage = index;
        stageTime = 0;
        showLegend(film[index]);
        stagePlaces.forEach((place) =>
          place.classList.toggle("vif", Number(place.dataset.z) === index)
        );
        syncLabelStates();
        queueLabelBounds();
      };
      const sail = (delta: number) =>
        fleet.forEach((item) => {
          if (
            !item.route || !item.boat || item.length === undefined ||
            item.from === undefined || item.to === undefined ||
            item.time === undefined || item.velocity === undefined ||
            item.centerX === undefined || item.centerY === undefined
          ) return;
          item.velocity +=
            ((item.z.classList.contains("vif") ? 5 : 1) - item.velocity) * .08;
          item.time += delta / 9000 * item.velocity;
          const q = .5 - .5 * Math.cos(item.time * Math.PI),
            point = item.route.getPointAtLength(
              (item.from + (item.to - item.from) * q) * item.length,
            );
          item.boat.setAttribute(
            "transform",
            `translate(${point.x - item.centerX} ${
              point.y + 4 - item.centerY
            })`,
          );
        });
      const islandFrame = (timestamp: number) => {
        const delta = Math.min(60, timestamp - (previousTime || timestamp));
        previousTime = timestamp;
        if (!running || !islandVisible) return;
        if (playing && !hovered) stageTime += delta;
        if (!reduced) {
          sail(delta);
          visitorArrival(delta);
        }
        const route = routeNames[stage]
            ? routeMap.get(routeNames[stage] as string)
            : undefined,
          focus = focusPoints[stage];
        if (route) {
          const q = smooth(clamp(stageTime / 1300));
          head.forEach((circle, index) => {
            const point = route.path.getPointAtLength(
              clamp(q - index * .045) * route.length,
            );
            circle.setAttribute("cx", String(point.x));
            circle.setAttribute("cy", String(point.y));
            circle.style.display = q < 1 ? "" : "none";
          });
        } else {head.forEach((circle) => {
            circle.style.display = "none";
          });}
        waves.forEach((wave, index) => {
          const q = clamp((stageTime - 900 - index * 450) / 1500);
          wave.style.display = focus && q > 0 && q < 1 ? "" : "none";
          if (focus) {
            wave.setAttribute("cx", String(focus[0]));
            wave.setAttribute("cy", String(focus[1]));
            wave.setAttribute("rx", String(46 + q * 46));
            wave.setAttribute("ry", String((46 + q * 46) * .52));
            wave.setAttribute("opacity", String(1 - q));
          }
        });
        fineRoutes.forEach((routeItem, routeIndex) =>
          [0, 1].forEach((copyIndex) => {
            const dot = fineDots[routeIndex * 2 + copyIndex];
            if (!dot) return;
            const point = routeItem.path.getPointAtLength(
              ((timestamp / 5200 + routeItem.offset + copyIndex / 2) % 1) *
                routeItem.length,
            );
            dot.setAttribute("cx", String(point.x));
            dot.setAttribute("cy", String(point.y));
          })
        );
        bars.forEach((bar, index) => {
          bar.style.transform = `scaleX(${
            index < stage ? 1 : index === stage ? clamp(stageTime / 3600) : 0
          })`;
        });
        if (stageTime >= 3600 && playing) {
          const next = (stage + 1) % film.length;
          setStage(next);
          if (!next) playing = false;
        }
        cancelAnimationFrame(islandFrameId);
        islandFrameId = requestAnimationFrame(islandFrame);
      };
      const pilot = select<SVGPathElement>(".pl.coeur", svg)?.closest<
        SVGGElement
      >(".z");
      if (pilot) fleet.push({ z: pilot, words: copy.pilot });
      const itemFor = (zone: SVGGElement) =>
        fleet.find((item) => item.z === zone);
      const wordsFor = (zone: SVGGElement) =>
        itemFor(zone)?.words ?? film[Number(zone.dataset.z)];
      const show = (zone: SVGGElement | null) => {
        if (hovered === zone) return;
        if (hovered) hovered.classList.remove("vif");
        hovered = zone;
        if (!zone) {
          const saved = stageTime;
          setStage(stage);
          stageTime = saved;
          return;
        }
        stagePlaces.forEach((place) => place.classList.remove("vif"));
        zone.classList.add("vif");
        const words = wordsFor(zone);
        showLegend(words);
        syncLabelStates();
        queueLabelBounds();
      };
      [...stagePlaces, ...fleet.map((item) => item.z)].forEach((zone) => {
        zone.setAttribute("tabindex", "0");
        zone.setAttribute("role", "button");
        const words = wordsFor(zone);
        zone.setAttribute("aria-label", `${words[0]}. ${words[1]}`);
        const enter = (event: PointerEvent) => {
            if (event.pointerType === "mouse") show(zone);
          },
          leave = (event: PointerEvent) => {
            if (event.pointerType === "mouse") show(null);
          },
          click = () => show(zone),
          focus = () => show(zone),
          blur = () => show(null),
          key = (event: KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              show(zone);
            }
          };
        zone.addEventListener("pointerenter", enter);
        zone.addEventListener("pointerleave", leave);
        zone.addEventListener("click", click);
        zone.addEventListener("focus", focus);
        zone.addEventListener("blur", blur);
        zone.addEventListener("keydown", key);
        cleanups.push(() => {
          zone.removeEventListener("pointerenter", enter);
          zone.removeEventListener("pointerleave", leave);
          zone.removeEventListener("click", click);
          zone.removeEventListener("focus", focus);
          zone.removeEventListener("blur", blur);
          zone.removeEventListener("keydown", key);
        });
      });
      const frameView = () => {
        const bounds = svg.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const source = { x: 30, y: 127, width: 1094, height: 661 };
        let viewX: number;
        let viewY: number;
        let width: number;
        let height: number;
        if (bounds.width <= 820) {
          const margin = 55;
          const ratio = bounds.width / bounds.height;
          width = Math.max(
            source.width + 2 * margin,
            (source.height + 2 * margin) * ratio,
          );
          height = width / ratio;
          viewX = source.x + source.width / 2 - width / 2;
          viewY = source.y + source.height / 2 - height / 2;
        } else {
          const isletBounds = allZones.flatMap((zone) => {
            const island = select<SVGGraphicsElement>(".ilot", zone);
            if (!island || zone.dataset.islandIndex === undefined) return [];
            return [island.getBBox()];
          });
          const isletLabels = selectAll<SVGGElement>(".nom[data-label-kind='islet']", labelLayer);
          const buttonBounds = select<HTMLElement>(".hero .rev-button.exec")?.getBoundingClientRect();
          if (!isletBounds.length || !isletLabels.length || !buttonBounds) return;
          const frame = calculateDesktopIslandFrame({
            svgWidth: bounds.width,
            svgHeight: bounds.height,
            svgTop: bounds.top,
            buttonBottom: buttonBounds.bottom,
            labelHeight: Math.max(...isletLabels.map(label => label.getBoundingClientRect().height)),
            topIslet: Math.min(...isletBounds.map(box => box.y)),
            bottomIslet: Math.max(...isletBounds.map(box => box.y + box.height)),
            contentLeft: source.x,
            contentRight: source.x + source.width,
          });
          ({ viewX, viewY, viewWidth: width, viewHeight: height } = frame);
          svg.dataset.frameScale = String(frame.scale);
        }
        svg.setAttribute(
          "viewBox",
          `${viewX} ${viewY} ${width} ${height}`,
        );
        if (visitorRoute) {
          visitorRoute.setAttribute("d", `M${viewX - 20} 500 C96 500 145 480 185 450 C215 428 235 407 258 394`);
          visitorLength = visitorRoute.getTotalLength();
        }
        svg.style.setProperty(
          "--k",
          String(
            Math.max(1, Math.min(2, 16 / (16 * bounds.width / width))),
          ),
        );
        const screenScale = bounds.width / width;
        const restingScale = Math.max(1, Math.min(2, 1 / screenScale));
        svg.style.setProperty(
          "--active-k",
          String(bounds.width <= 820 ? 13.5 / (16 * screenScale) : restingScale * 1.16),
        );
        queueLabelLayout();
      };
      const queueView = () => {
        cancelAnimationFrame(viewFrame);
        viewFrame = requestAnimationFrame(frameView);
      };
      void document.fonts.ready.then(() => {
        if (running) queueView();
      });
      const resize = new ResizeObserver(queueView);
      resize.observe(svg);
      const heroAction = select<HTMLElement>(".hero .rev-button.exec");
      if (heroAction) resize.observe(heroAction);
      cleanups.push(() => resize.disconnect());
      frameView();
      setStage(0);
      if (reduced) {
        sail(0);
        visitorArrival(0);
        fineRoutes.forEach((routeItem, routeIndex) =>
          [0, 1].forEach((copyIndex) => {
            const dot = fineDots[routeIndex * 2 + copyIndex];
            if (!dot) return;
            const point = routeItem.path.getPointAtLength(
              ((routeItem.offset + copyIndex / 2) % 1) * routeItem.length,
            );
            dot.setAttribute("cx", String(point.x));
            dot.setAttribute("cy", String(point.y));
          })
        );
      }
      selectAll<HTMLButtonElement>("#pas button").forEach((button, index) =>
        on(button, "click", () => {
          show(null);
          playing = false;
          setStage(index);
          stageTime = 3599;
        })
      );
      if (!reduced) {
        const observer = new IntersectionObserver((entries) => {
          const entry = entries.at(-1);
          if (!entry) return;
          const wasVisible = islandVisible;
          islandVisible = entry.isIntersecting;
          if (visitorLayer) visitorLayer.dataset.running = String(islandVisible);
          if (islandVisible && !wasVisible) {
            previousTime = 0;
            cancelAnimationFrame(islandFrameId);
            islandFrameId = requestAnimationFrame(islandFrame);
          }
          if (!islandVisible) cancelAnimationFrame(islandFrameId);
        });
        observer.observe(svg);
        cleanups.push(() => observer.disconnect());
      }
    };
    if (reduced || typeof IntersectionObserver === "undefined") {
      mountIsland();
    } else {
      const mountObserver = new IntersectionObserver((entries) => {
        const entry = entries.at(-1);
        if (!entry?.isIntersecting) return;
        mountIsland();
        mountObserver.disconnect();
      });
      mountObserver.observe(svg);
      cleanups.push(() => mountObserver.disconnect());
    }
  }

  return () => {
    cleanups.reverse().forEach((cleanup) => cleanup());
  };
}

export function HomeIslandClient({ copy }: { copy: HomeIslandClientCopy }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".island-home");
    if (!root) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cleanup = monter(root, copy, media.matches);
    const remount = () => {
      cleanup();
      cleanup = monter(root, copy, media.matches);
    };
    media.addEventListener("change", remount);
    return () => {
      media.removeEventListener("change", remount);
      cleanup();
    };
  }, [copy]);
  return null;
}
