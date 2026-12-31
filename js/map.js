// The world map and the photo viewer, both with Leaflet. The map is drawn from the borders in data/world.js,
// so it has no names on it and works offline.
(function (root) {
  const pinIcon = (kind) => L.divIcon({ className: `pin pin-${kind}`, html: '<svg viewBox="0 0 28 38" aria-hidden="true"><path d="M14 37C5 25 1 20 1 13.5a13 13 0 0 1 26 0C27 20 23 25 14 37z"/><circle cx="14" cy="13.5" r="4.5"/></svg>', iconSize: [28, 38], iconAnchor: [14, 37] });
  const countries = Geo.unpackWorld(WORLD);
  const shapes = countries.map((item) => ({ type: 'Feature', properties: { name: item.name }, geometry: { type: 'MultiPolygon', coordinates: item.polygons } }));

  function worldMap(element, { onPin } = {}) {
    const map = L.map(element, { minZoom: 0, maxZoom: 9, zoomSnap: 0.25, worldCopyJump: true, attributionControl: false, zoomControl: false, preferCanvas: true, maxBounds: [[-85, -720], [85, 720]], maxBoundsViscosity: 0.6 });
    L.control.zoom({ position: 'topright' }).addTo(map);
    // Drawn three times, so there is no empty edge next to the date line.
    for (const shift of [0, -360, 360]) {
      L.geoJSON({ type: 'FeatureCollection', features: shapes }, {
        interactive: false,
        coordsToLatLng: ([lng, lat]) => L.latLng(lat, lng + shift),
        style: { color: '#a9b3ac', weight: 1, fillColor: '#eef1ec', fillOpacity: 1 },
      }).addTo(map);
    }
    const home = () => map.fitBounds([[-52, -130], [70, 155]]);
    home();
    let pin = null;
    const put = ({ lat, lng }) => {
      if (pin) pin.setLatLng([lat, lng]);
      else {
        pin = L.marker([lat, lng], { icon: pinIcon('guess'), draggable: Boolean(onPin), keyboard: false, alt: 'Your pin' }).addTo(map);
        pin.on('dragend', () => onPin?.(pin.getLatLng()));
      }
    };
    if (onPin) map.on('click', (event) => { put(event.latlng); onPin(event.latlng); });
    // The panel changes size when the phone turns or the page around it changes.
    const watcher = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    watcher.observe(element);

    return {
      map,
      put,
      /** Keyboard: drops the pin in the middle of the map. */
      pinAtCentre() { const centre = map.getCenter(); put(centre); onPin?.(centre); },
      showAnswer(answer, guess) {
        const target = [answer.lat, answer.lng];
        L.marker(target, { icon: pinIcon('answer'), keyboard: false, alt: 'The real place' }).addTo(map);
        if (!guess) { map.setView(target, 4); return; }
        // The short way round, also across the date line.
        let lng = guess.lng;
        while (lng - answer.lng > 180) lng -= 360;
        while (lng - answer.lng < -180) lng += 360;
        put({ lat: guess.lat, lng });
        L.polyline([[guess.lat, lng], target], { color: '#1a1a1a', weight: 2, dashArray: '2 6' }).addTo(map);
        map.fitBounds([[guess.lat, lng], target], { padding: [48, 48], maxZoom: 6 });
      },
      remove() { watcher.disconnect(); map.remove(); },
    };
  }

  /** A photo you can zoom with two fingers, the wheel or the buttons. */
  function photoViewer(element, src, { width, height }) {
    const map = L.map(element, { crs: L.CRS.Simple, minZoom: -5, maxZoom: 3, zoomSnap: 0.25, attributionControl: false, zoomControl: false, maxBoundsViscosity: 0.8 });
    L.control.zoom({ position: 'topright' }).addTo(map);
    const bounds = [[0, 0], [height, width]];
    L.imageOverlay(src, bounds).addTo(map);
    map.fitBounds(bounds);
    map.setMinZoom(map.getZoom());
    map.setMaxBounds(L.latLngBounds(bounds).pad(0.1));
    return map;
  }

  root.Maps = { countries, worldMap, photoViewer };
})(globalThis);
