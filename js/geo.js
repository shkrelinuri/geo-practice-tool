// Distances, points, the world map and reading a location. No page code in here.
(function (root) {
  const RAD = Math.PI / 180;

  function distanceKm(a, b) {
    const half = (x) => Math.sin(x / 2) ** 2;
    const h = half((b.lat - a.lat) * RAD) + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * half((b.lng - a.lng) * RAD);
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  const MAX = 5000;
  const HINT_COST = 500;
  /** Full points within 50 km, about half of them at 1,400 km. Every hint takes 500 off. */
  function points(km, hints = 0) {
    const base = km <= 50 ? MAX : MAX * Math.exp(-(km - 50) / 2000);
    return Math.max(0, Math.round(base) - hints * HINT_COST);
  }

  const wrapLng = (lng) => ((((lng + 180) % 360) + 360) % 360) - 180;

  /** Turns the packed borders into a list of countries with their rings of [lng, lat]. */
  function unpackWorld({ transform, arcs, countries }) {
    const [sx, sy] = transform.scale;
    const [tx, ty] = transform.translate;
    const lines = arcs.map((arc) => {
      let x = 0;
      let y = 0;
      return arc.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]);
    });
    const ring = (parts) => parts.flatMap((index, n) => {
      const line = index < 0 ? [...lines[~index]].reverse() : lines[index];
      return n ? line.slice(1) : line;
    });
    // A ring that crosses the date line goes on past 180 instead of jumping back to -180.
    const unroll = (points) => {
      let shift = 0;
      const open = points.map(([lng, lat], n) => {
        if (n) shift -= 360 * Math.round((lng - points[n - 1][0]) / 360);
        return [lng + shift, lat];
      });
      const [first, last] = [open[0], open[open.length - 1]];
      // Antarctica goes all the way round, so it is closed below the pole.
      return Math.abs(last[0] - first[0]) > 180 ? [...open, [last[0], -90], [first[0], -90], first] : open;
    };
    return countries.filter((item) => item.arcs).map((item) => ({
      name: item.properties.name,
      polygons: (item.type === 'Polygon' ? [item.arcs] : item.arcs)
        // The data also has the South Pole as a line of its own. Only the coast is needed.
        .map((polygon) => polygon.map((parts) => unroll(ring(parts))).filter((points) => points.some(([, lat]) => lat > -89))),
    }));
  }

  function inRing([x, y], ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  /** The country at a point, or null for the sea. */
  function countryAt(world, { lat, lng }) {
    const turns = [0, 360, -360].map((turn) => [wrapLng(lng) + turn, lat]);
    const found = world.find((item) => item.polygons.some(([outer, ...holes]) => turns.some((point) => inRing(point, outer) && !holes.some((hole) => inRing(point, hole)))));
    return found ? found.name : null;
  }

  /** Coordinates written in a Google Maps, Apple Maps or OpenStreetMap link, or typed as "41.3, 19.8". */
  function readCoordinates(text) {
    const number = '(-?\\d{1,3}(?:\\.\\d+)?)';
    let decoded = text.trim();
    try { decoded = decodeURIComponent(decoded); } catch { /* keep it as it is */ }
    const patterns = [`!3d${number}!4d${number}`, `[?&](?:q|query|ll|center|destination)=(?:loc:)?${number},\\s*${number}`, `@${number},${number}`, `#map=[\\d.]+/${number}/${number}`, `^${number}\\s*[,;\\s]\\s*${number}$`];
    for (const pattern of patterns) {
      const match = decoded.match(new RegExp(pattern));
      if (!match) continue;
      const [lat, lng] = [Number(match[1]), Number(match[2])];
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    }
    return null;
  }

  /** The location a camera saved inside a JPEG, or null. Reads the bytes here, so the photo is never sent anywhere. */
  function photoLocation(buffer) {
    const view = new DataView(buffer);
    try {
      if (view.getUint16(0) !== 0xffd8) return null;
      let at = 2;
      while (at < view.byteLength - 4) {
        const marker = view.getUint16(at);
        const size = view.getUint16(at + 2);
        if (marker === 0xffe1 && view.getUint32(at + 4) === 0x45786966) return readGps(view, at + 10);
        if ((marker & 0xff00) !== 0xff00 || marker === 0xffda || size < 2) return null;
        at += 2 + size;
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error; // a photo that was cut off
    }
    return null;
  }

  function readGps(view, start) {
    const little = view.getUint16(start) === 0x4949;
    const u16 = (at) => view.getUint16(at, little);
    const u32 = (at) => view.getUint32(at, little);
    const tags = (offset) => {
      const list = new Map();
      const count = u16(start + offset);
      for (let i = 0; i < count; i += 1) {
        const entry = start + offset + 2 + i * 12;
        list.set(u16(entry), entry + 8);
      }
      return list;
    };
    const gpsAt = tags(u32(start + 4)).get(0x8825);
    if (!gpsAt) return null;
    const gps = tags(u32(gpsAt));
    const read = (refTag, valueTag, negative) => {
      if (!gps.has(refTag) || !gps.has(valueTag)) return NaN;
      const at = start + u32(gps.get(valueTag));
      const part = (n) => u32(at + n * 8) / (u32(at + n * 8 + 4) || 1);
      const value = part(0) + part(1) / 60 + part(2) / 3600;
      return String.fromCharCode(view.getUint8(gps.get(refTag))) === negative ? -value : value;
    };
    const lat = read(1, 2, 'S');
    const lng = read(3, 4, 'W');
    const ok = Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0);
    return ok ? { lat, lng } : null;
  }

  const api = { MAX, HINT_COST, distanceKm, points, wrapLng, unpackWorld, countryAt, readCoordinates, photoLocation };
  root.Geo = api;
  if (typeof module === 'object') module.exports = api;
})(globalThis);
