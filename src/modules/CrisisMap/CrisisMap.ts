import "leaflet/dist/leaflet.css";
import basemapUrl from "@assets/maps/ecuador.json?url";

interface MapData {
  attribution: string;
  places: { id: string; name: string; lat: number; lng: number; severity: string }[];
  alerts: { name: string; lat: number; lng: number; summary: string; latest: string }[];
}

const MIN_ZOOM = 5;
const MAX_ZOOM = 10;
const INITIAL_MAX_ZOOM = 7;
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
  const leaflet = await import("leaflet");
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

  const map = leaflet.map(canvas, { scrollWheelZoom: false, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM });
  map.fitBounds(
    leaflet.latLngBounds(data.places.map((place) => [place.lat, place.lng] as [number, number])),
    { padding: [36, 36], maxZoom: INITIAL_MAX_ZOOM }
  );
  map.attributionControl.addAttribution(data.attribution);
  leaflet
    .geoJSON(basemap, {
      interactive: false,
      style: (feature) => ({ className: `map-area map-area--${feature?.properties.kind}` })
    })
    .addTo(map);

  for (const alert of data.alerts) {
    const popup = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = alert.name;
    popup.append(title, document.createElement("br"), alert.summary, document.createElement("br"), alert.latest);
    leaflet
      .circleMarker([alert.lat, alert.lng], { radius: 6, color: "#0c1b2a", weight: 2, fillColor: "#ffffff", fillOpacity: 1 })
      .bindPopup(popup)
      .addTo(map);
  }

  for (const place of data.places) {
    const icon = leaflet.divIcon({
      className: `map-marker map-marker--${place.severity}`,
      html: `<span class="map-pin map-pin--${place.severity}"></span>`,
      iconSize: [36, 36]
    });
    leaflet
      .marker([place.lat, place.lng], { icon, title: place.name, alt: place.name, zIndexOffset: MARKER_PRIORITY[place.severity] ?? 500 })
      .on("click", () => openPlace(place.id))
      .addTo(map);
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
