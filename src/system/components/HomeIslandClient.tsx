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
        selectAll<SVGPathElement>(".mer-route", svg).forEach((path) => {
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
            group.style.transformOrigin = `${owner.dataset.o}% 50%`;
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
        const labels = [...labelOwners.keys()];
        labels.forEach((label) => {
          label.style.removeProperty("--label-layout-x");
          label.style.removeProperty("--label-layout-y");
          label.dataset.layoutX = "0";
          label.dataset.layoutY = "0";
        });
        if (svg.getBoundingClientRect().width <= 820) {
          labelLayer.dataset.layoutReady = "mobile";
          return;
        }
        const svgBounds = screenBox(svg.getBoundingClientRect());
        const svgMatrix = svg.getScreenCTM();
        if (!svgMatrix) return;
        const scale = Math.hypot(svgMatrix.a, svgMatrix.b) || 1;
        const buildings = selectAll<SVGGraphicsElement>(
          ".b-blanc,.b-ciel,.b-aqua,.b-encre,.b-canard,.b-chaud",
          svg,
        ).map((building) => screenBox(building.getBoundingClientRect()));
        const bridgePoints = selectAll<SVGPathElement>(".pont", svg)
          .flatMap((path) => samplePath(path));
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
        const ordered = labels
          .map((label) => ({ label, bounds: screenBox(label.getBoundingClientRect()) }))
          .sort((first, second) =>
            (second.bounds.right - second.bounds.left) -
            (first.bounds.right - first.bounds.left)
          );
        ordered.forEach(({ label, bounds }) => {
          const owner = labelOwners.get(label);
          if (!owner) return;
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
        labelLayer.dataset.layoutReady = "desktop";
      };
      const boundActiveLabels = () => {
        const viewportWidth = document.documentElement.clientWidth;
        const viewportHeight = document.documentElement.clientHeight;
        const svgBounds = svg.getBoundingClientRect();
        const viewBox = svg.viewBox.baseVal;
        const svgScale = Math.min(svgBounds.width / viewBox.width, svgBounds.height / viewBox.height) || 1;
        const margin = 8;
        selectAll<SVGGElement>(".nom", labelLayer).forEach((label) => {
          if (!label.classList.contains("vif")) {
            label.style.removeProperty("--label-shift-x");
            label.style.removeProperty("--label-shift-y");
            label.dataset.shiftX = "0";
            label.dataset.shiftY = "0";
            return;
          }
          const bounds = label.getBoundingClientRect();
          const shiftX = Number(label.dataset.shiftX ?? 0);
          const shiftY = Number(label.dataset.shiftY ?? 0);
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
            const next = shiftX + deltaX / svgScale;
            label.dataset.shiftX = String(next);
            label.style.setProperty("--label-shift-x", `${next}px`);
          }
          if (Math.abs(deltaY) > .25) {
            const next = shiftY + deltaY / svgScale;
            label.dataset.shiftY = String(next);
            label.style.setProperty("--label-shift-y", `${next}px`);
          }
        });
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
        if (event.target instanceof SVGGElement && event.target.classList.contains("nom")) queueLabelBounds();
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
        if (!reduced) sail(delta);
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
        const margin = bounds.width <= 820 ? 55 : 4,
          source = { x: 30, y: 127, width: 1094, height: 661 },
          ratio = bounds.width / bounds.height,
          width = Math.max(
            source.width + 2 * margin,
            (source.height + 2 * margin) * ratio,
          ),
          height = width / ratio;
        svg.setAttribute(
          "viewBox",
          `${source.x + source.width / 2 - width / 2} ${
            source.y + source.height / 2 - height / 2
          } ${width} ${height}`,
        );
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
      const resize = new ResizeObserver(queueView);
      resize.observe(svg);
      cleanups.push(() => resize.disconnect());
      frameView();
      setStage(0);
      if (reduced) {
        sail(0);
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
    if (typeof IntersectionObserver === "undefined") {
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
