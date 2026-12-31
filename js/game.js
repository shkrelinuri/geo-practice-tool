// Which places come next, and what is remembered between games.
(function (root) {
  const ROUNDS = 5;

  function random(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, next) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const dayNumber = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };

  /** The same five places for everyone on the same day. All places come by before any of them returns. */
  function dailyPlaces(places, key) {
    const perCycle = Math.floor(places.length / ROUNDS);
    const day = dayNumber(key);
    const cycle = Math.floor(day / perCycle);
    const order = shuffle(places, random(cycle * 7919 + 17));
    const from = (((day % perCycle) + perCycle) % perCycle) * ROUNDS;
    return order.slice(from, from + ROUNDS);
  }

  const empty = () => ({ seen: {}, daily: {}, best: 0, games: 0 });

  /** Five places for a free game: the ones played least often first. */
  function freePlaces(places, saved, next = Math.random) {
    const count = (place) => saved.seen[place.id]?.times ?? 0;
    return shuffle(places, next).sort((a, b) => count(a) - count(b)).slice(0, ROUNDS);
  }

  const MISSED = 3000;
  /** Places where the last guess got few points, the worst first. */
  const missedPlaces = (places, saved) => places.filter((place) => saved.seen[place.id] && saved.seen[place.id].last < MISSED).sort((a, b) => saved.seen[a.id].last - saved.seen[b.id].last);

  function remember(saved, place, points, km) {
    const before = saved.seen[place.id];
    return { ...saved, seen: { ...saved.seen, [place.id]: { times: (before?.times ?? 0) + 1, last: points, km: Math.round(km) } } };
  }

  /** Days in a row with a finished daily game, up to today or yesterday. */
  function streak(daily, today) {
    const done = new Set(Object.keys(daily).map(dayNumber));
    let day = dayNumber(today);
    if (!done.has(day)) day -= 1;
    let count = 0;
    while (done.has(day)) { count += 1; day -= 1; }
    return count;
  }

  /** How far off the last guesses were in each part of the world, the best first. */
  function byRegion(places, saved) {
    const regions = new Map();
    for (const place of places) {
      const entry = saved.seen[place.id];
      if (entry) regions.set(place.region, [...(regions.get(place.region) ?? []), entry.km]);
    }
    return [...regions].map(([region, list]) => ({ region, count: list.length, km: Math.round(list.reduce((a, b) => a + b, 0) / list.length) })).sort((a, b) => a.km - b.km);
  }

  const square = (points) => (points >= 4000 ? '🟩' : points >= 2000 ? '🟨' : '🟥');
  const shareText = (title, rounds, address) => `${title}: ${rounds.reduce((sum, round) => sum + round.points, 0).toLocaleString('en')} / ${(rounds.length * 5000).toLocaleString('en')}\n${rounds.map((round) => square(round.points)).join('')}\n${address}`;

  function parse(text) {
    try {
      const data = JSON.parse(text);
      if (!data || typeof data.seen !== 'object' || typeof data.daily !== 'object' || !data.seen || !data.daily) return empty();
      return { ...empty(), ...data };
    } catch {
      return empty();
    }
  }

  const api = { ROUNDS, MISSED, dayKey, dailyPlaces, freePlaces, missedPlaces, remember, streak, byRegion, shareText, parse, empty, random };
  root.Game = api;
  if (typeof module === 'object') module.exports = api;
})(globalThis);
