import "leaflet/dist/leaflet.css";
import basemapUrl from "@assets/maps/ecuador.json?url";
import leaflet, { type Map as LeafletMap } from "leaflet";

interface MapData {
  attribution: string;
  places: { id: string; name: string; lat: number; lng: number; severity: string }[];
  alerts: { name: string; lat: number; lng: number; summary: string; latest: string }[];
  /** Extra room around the places when the map first fits them, in pixels: [top-left, bottom-right]. */
  /** South-west and north-east corners the view must also include, e.g. the whole country. */
  frame?: [[number, number], [number, number]];
}

const MIN_ZOOM = 5;
const MAX_ZOOM = 10;
const INITIAL_MAX_ZOOM = 8;
// Places west of this longitude are in the Galápagos, about 1,000 km off the coast. Fitting them on the
// same map as the coast shrinks the mainland to a strip, so they get their own small map in a corner.
const GALAPAGOS_LNG = -85;
const GALAPAGOS_FRAME: [[number, number], [number, number]] = [
  [-1.45, -91.7],
  [0.65, -89.2]
];
const MARKER_PRIORITY: Record<string, number> = { critical: 1500, high: 1000, moderate: 500 };

function mountDrawer(): (placeId: string) => void {
  const drawer = document.querySelector<HTMLDialogElement>("[data-place-drawer]");
  if (!drawer) {
    return () => {};
  }

  function openPlace(placeId: string) {
    for (const panel of drawer!.querySelectorAll<HTMLElement>("[data-place-panel]")) {
      panel.hidden = panel.dataset.placePanel !== placeId;
    }
    if (!drawer!.open) {
      drawer!.showModal();
    }
    drawer!.scrollTop = 0;
  }

  drawer.querySelector("[data-place-close]")?.addEventListener("click", () => drawer.close());
  drawer.addEventListener("click", (event) => {
    if (event.target === drawer) {
      drawer.close();
    }
  });
  for (const button of document.querySelectorAll<HTMLElement>("[data-place-open]")) {
    button.addEventListener("click", () => openPlace(button.dataset.placeOpen ?? ""));
  }
  return openPlace;
}

async function drawMap(canvas: HTMLElement, data: MapData, openPlace: (placeId: string) => void) {
  const status = canvas.querySelector<HTMLElement>("[data-map-status]");
  let basemap: GeoJSON.FeatureCollection;
  try {
    basemap = await (await fetch(basemapUrl)).json();
  } catch {
    if (status) {
      status.textContent = status.dataset.unavailable ?? "";
    }
    return;
  }
  status?.remove();

  const framed = Boolean(data.frame && window.matchMedia("(min-width: 62rem)").matches);
  const mainland = data.places.filter((place) => place.lng > GALAPAGOS_LNG);
  const islands = data.places.filter((place) => place.lng <= GALAPAGOS_LNG);
  const mainPlaces = mainland.length > 0 ? mainland : data.places;

  // A framed map uses quarter zoom steps, so the affected coast fills the frame as closely as it can.
  const map = leaflet.map(canvas, {
    scrollWheelZoom: false,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    zoomSnap: framed ? 0.25 : 0.5
  });
  // The legend takes the top left of a framed map, so the zoom buttons move to the bottom right.
  if (framed) map.zoomControl.setPosition("bottomright");
  const bounds = leaflet.latLngBounds(mainPlaces.map((place) => [place.lat, place.lng] as [number, number]));
  if (framed && data.frame) bounds.extend(data.frame);
  map.fitBounds(bounds, { padding: framed ? [16, 16] : [40, 40], maxZoom: INITIAL_MAX_ZOOM });
  map.attributionControl.addAttribution(data.attribution);
  const drawBasemap = (target: LeafletMap) =>
    leaflet
      .geoJSON(basemap, {
        interactive: false,
        style: (feature) => ({ className: `map-area map-area--${feature?.properties.kind}` })
      })
      .addTo(target);
  drawBasemap(map);

  for (const alert of data.alerts) {
    const popup = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = alert.name;
    popup.append(title, document.createElement("br"), alert.summary, document.createElement("br"), alert.latest);
    leaflet
      .circleMarker([alert.lat, alert.lng], { radius: 6, weight: 2, fillOpacity: 1, className: "map-alert" })
      .bindPopup(popup)
      .addTo(map);
  }

  // Hovering a place in the list lights up its pin, and the other way round.
  const rows = new Map<string, HTMLElement[]>();
  for (const row of document.querySelectorAll<HTMLElement>(".place-row[data-place-open]")) {
    rows.set(row.dataset.placeOpen ?? "", [...(rows.get(row.dataset.placeOpen ?? "") ?? []), row]);
  }

  const addPlaces = (target: LeafletMap, places: MapData["places"]) => {
    for (const place of places) {
      const icon = leaflet.divIcon({
        className: `map-marker map-marker--${place.severity}`,
        html: `<span class="map-pin map-pin--${place.severity}"></span>`,
        iconSize: [36, 36]
      });
      const marker = leaflet
        .marker([place.lat, place.lng], {
          icon,
          title: place.name,
          alt: place.name,
          zIndexOffset: MARKER_PRIORITY[place.severity] ?? 500
        })
        .on("click", () => openPlace(place.id))
        .addTo(target);
      const pin = marker.getElement();
      const linked = rows.get(place.id) ?? [];
      const highlight = (on: boolean) => {
        pin?.classList.toggle("is-active", on);
        for (const row of linked) row.classList.toggle("is-active", on);
      };
      for (const element of [...linked, ...(pin ? [pin] : [])]) {
        element.addEventListener("mouseenter", () => highlight(true));
        element.addEventListener("mouseleave", () => highlight(false));
        element.addEventListener("focus", () => highlight(true));
        element.addEventListener("blur", () => highlight(false));
      }
    }
  };
  addPlaces(map, mainPlaces);

  if (mainland.length > 0 && islands.length > 0) {
    const inset = document.createElement("div");
    inset.className = "map-inset";
    const insetCanvas = document.createElement("div");
    insetCanvas.className = "map-inset__canvas";
    const label = document.createElement("span");
    label.className = "map-inset__label";
    label.textContent = "Galápagos";
    inset.append(insetCanvas, label);
    canvas.append(inset);
    // Clicks and drags on the small map must not move the big one underneath.
    leaflet.DomEvent.disableClickPropagation(inset);
    leaflet.DomEvent.disableScrollPropagation(inset);
    const insetMap = leaflet.map(insetCanvas, {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
      zoomSnap: 0.25
    });
    const insetBounds = leaflet.latLngBounds(GALAPAGOS_FRAME);
    for (const place of islands) insetBounds.extend([place.lat, place.lng]);
    insetMap.fitBounds(insetBounds, { padding: [6, 6] });
    drawBasemap(insetMap);
    addPlaces(insetMap, islands);
  }
}

export function mountCrisisMap() {
  const openPlace = mountDrawer();
  const canvas = document.querySelector<HTMLElement>("[data-crisis-map]");
  const dataElement = document.querySelector("[data-map-data]");
  if (!canvas || !dataElement) {
    return;
  }
  const data: MapData = JSON.parse(dataElement.textContent ?? "{}");
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        drawMap(canvas, data, openPlace);
      }
    },
    { rootMargin: "400px" }
  );
  observer.observe(canvas);
}
