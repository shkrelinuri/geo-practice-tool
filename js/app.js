(function () {
  const KEY = 'geo-practice';
  const app = document.getElementById('app');
  let saved = Game.empty();
  try { saved = Game.parse(localStorage.getItem(KEY)); } catch { /* storage is blocked */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* the game still works until the page is closed */ } };

  let live = null; // the map, timer and photo address of the open screen
  const close = () => { live?.(); live = null; };

  /** Makes an element: h('p.note', { id: 'x' }, 'text', child). Text is always added as text. */
  function h(tag, attributes, ...children) {
    const [name, ...classes] = tag.split('.');
    const element = document.createElement(name);
    if (classes.length) element.className = classes.join(' ');
    for (const [key, value] of Object.entries(attributes ?? {})) {
      if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
      else if (value === true) element.setAttribute(key, '');
      else if (value !== false && value != null) element.setAttribute(key, value);
    }
    element.append(...children.flat().filter((child) => child != null && child !== false));
    return element;
  }
  const button = (label, onclick, kind = '') => h(`button${kind ? `.${kind}` : ''}`, { type: 'button', onclick }, label);
  const number = (value) => value.toLocaleString('en');
  const WITH_THE = /^(Central African Republic|Democratic|Dominican Republic|Republic|Gambia|Bahamas|Maldives|Netherlands|Philippines|United|Vatican|US )|Islands$/;
  const withThe = (country) => (WITH_THE.test(country) ? `the ${country}` : country);
  const distance = (km) => (km < 1 ? 'less than 1 km' : km < 10 ? `${km.toFixed(1)} km` : `${number(Math.round(km))} km`);

  function show(...children) {
    close();
    app.className = '';
    app.replaceChildren(...children);
    scrollTo(0, 0);
    app.querySelector('h1')?.focus({ preventScroll: true });
  }
  const title = (text) => h('h1', { tabindex: '-1' }, text);

  // Home

  let timed = false;

  function home() {
    const today = Game.dayKey(new Date());
    const done = saved.daily[today];
    const missed = Game.missedPlaces(PLACES, saved);
    const seen = PLACES.filter((place) => saved.seen[place.id]).length;
    const streak = Game.streak(saved.daily, today);
    const regions = Game.byRegion(PLACES, saved);

    show(h('div.page',
      {},
      h('header', {}, title('Geo Practice'), h('p.lead', {}, 'Look at a photo and put a pin on the map. After every guess you see which clues give the place away.')),
      h('div.choices', {},
        h('div', {},
          h('h2', {}, 'Today'),
          h('p', {}, done ? `You got ${number(done.points)} of 25,000. New places tomorrow.` : 'Five places, the same for everyone today.'),
          done ? button('Copy my result', (event) => copy(done.text, event.currentTarget)) : button('Play today’s game', () => play('daily', Game.dailyPlaces(PLACES, today)), 'main')),
        h('div', {},
          h('h2', {}, 'Practice'),
          h('p', {}, 'Five places, as often as you like. New ones come first.'),
          button('Play', () => play('free', Game.freePlaces(PLACES, saved)), done ? 'main' : '')),
        missed.length > 0 && h('div', {},
          h('h2', {}, 'The ones you missed'),
          h('p', {}, `${missed.length} ${missed.length === 1 ? 'place' : 'places'} where you got less than ${number(Game.MISSED)} points.`),
          button('Try them again', () => play('missed', missed.slice(0, Game.ROUNDS)))),
        h('div', {},
          h('h2', {}, 'Your own photo'),
          h('p', {}, 'For photos you took yourself. The photo stays on your device.'),
          button('Choose a photo', ownPhoto))),
      h('label.check', {}, h('input', { type: 'checkbox', checked: timed, onchange: (event) => { timed = event.target.checked; } }), 'One minute for each photo'),
      seen > 0 && h('section', {},
        h('h2', {}, 'Your progress'),
        h('dl.facts', {},
          fact('Places seen', `${seen} of ${PLACES.length}`),
          saved.best > 0 && fact('Best game', number(saved.best)),
          streak > 0 && fact('Days in a row', streak)),
        h('table', {},
          h('thead', {}, h('tr', {}, h('th', {}, 'Part of the world'), h('th', {}, 'Places'), h('th', {}, 'How far off'))),
          h('tbody', {}, regions.map((item) => h('tr', {}, h('td', {}, item.region), h('td', {}, String(item.count)), h('td', {}, distance(item.km)))))),
        h('button.link', { type: 'button', onclick: clearProgress }, 'Clear my progress')),
      h('footer', {},
        h('button.link', { type: 'button', onclick: guide }, 'What to look for'),
        h('button.link', { type: 'button', onclick: credits }, 'Photos and map'),
        h('a', { href: 'https://github.com/shkrelinuri/geo-practice-tool' }, 'Code'),
        h('a', { href: 'https://shkrelinuri.github.io/portfolio/' }, 'Made by Nuri Shkreli'))));
  }
  const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, String(value)));

  function clearProgress(event) {
    const link = event.currentTarget;
    if (link.dataset.sure) { saved = Game.empty(); save(); home(); return; }
    link.dataset.sure = 'yes';
    link.textContent = 'Press again to clear everything';
  }

  async function copy(text, target) {
    const before = target.textContent;
    try {
      await navigator.clipboard.writeText(text);
      target.textContent = 'Copied';
    } catch {
      target.replaceWith(h('textarea.share', { readonly: true, rows: 4, 'aria-label': 'Your result' }, text));
      return;
    }
    setTimeout(() => { target.textContent = before; }, 1500);
  }

  // Playing

  function play(kind, places) {
    const rounds = [];
    const next = () => (rounds.length < places.length ? round(kind, places, rounds, next) : summary(kind, rounds));
    next();
  }

  function round(kind, places, rounds, next) {
    const place = places[rounds.length];
    const own = kind === 'own';
    let guess = null;
    let hints = 0;
    let seconds = timed && !own ? 60 : 0;

    const mapBox = h('div.map', { role: 'application', 'aria-label': 'World map. Move with the arrow keys, zoom with plus and minus, and press Enter to put the pin in the middle.', tabindex: '0' });
    const photo = h('img', { src: place.photo, alt: 'Photo of the place to find' });
    const clueList = h('ul.hints', { 'aria-live': 'polite' });
    const hintButton = !own && button(`Hint (−${Geo.HINT_COST})`, () => {
      clueList.append(h('li', {}, place.clues[hints][0]));
      hints += 1;
      if (hints === place.clues.length) hintButton.disabled = true;
    });
    const guessButton = button('Put a pin on the map', () => finish(), 'main');
    guessButton.disabled = true;
    const clock = seconds > 0 && h('span.clock', { role: 'timer' }, `${seconds} s`);
    const total = rounds.reduce((sum, item) => sum + item.points, 0);

    show(
      h('div.bar', {},
        h('button.link', { type: 'button', onclick: leave }, 'Leave'),
        h('h1', { tabindex: '-1' }, own ? 'Your photo' : `Photo ${rounds.length + 1} of ${places.length}`),
        clock || h('span', {}, own ? '' : number(total))),
      h('div.photo', {}, h('button', { type: 'button', 'aria-label': 'Open the photo large', onclick: () => openPhoto(photo) }, photo), clueList),
      mapBox,
      h('div.actions', {}, hintButton, guessButton));
    app.className = 'playing';

    const map = Maps.worldMap(mapBox, { onPin(point) { guess = { lat: point.lat, lng: Geo.wrapLng(point.lng) }; guessButton.disabled = false; guessButton.textContent = 'Guess'; } });
    mapBox.addEventListener('keydown', (event) => { if (event.key === 'Enter' && event.target === mapBox) map.pinAtCentre(); });
    const timer = seconds > 0 && setInterval(() => {
      seconds -= 1;
      clock.textContent = `${seconds} s`;
      clock.classList.toggle('late', seconds <= 10);
      if (seconds <= 0) finish();
    }, 1000);
    live = () => { clearInterval(timer); map.remove(); document.querySelector('dialog')?.close(); };

    function leave(event) {
      const link = event.currentTarget;
      if (!rounds.length && !guess) return home();
      if (link.dataset.sure) return home();
      link.dataset.sure = 'yes';
      link.textContent = 'Really leave?';
    }

    function finish() {
      clearInterval(timer);
      const km = guess ? Geo.distanceKm(guess, place) : null;
      const points = guess ? Geo.points(km, hints) : 0;
      const country = guess && Geo.countryAt(Maps.countries, guess);
      rounds.push({ place, guess, km, points, hints });
      if (!own) { saved = Game.remember(saved, place, points, km ?? 20000); save(); }
      result({ kind, place, guess, km, points, country, hints, last: rounds.length === places.length, next });
    }
  }

  function result({ kind, place, guess, km, points, country, hints, last, next }) {
    const own = kind === 'own';
    const mapBox = h('div.map', { 'aria-label': 'Map with your pin and the real place' });
    const photo = h('img', { src: place.photo, alt: `Photo of ${place.name}` });
    const same = country && country === place.country;
    show(
      mapBox,
      h('div.answer', {},
        title(place.name),
        h('p.score', {}, h('strong', {}, number(points)), ` of ${number(Geo.MAX)} points`),
        h('p', {}, guess
          ? `${km < 1 ? 'Less than 1 km' : distance(km)} away. ${same ? 'The right country.' : country ? `Your pin was in ${withThe(country)}.` : 'Your pin was in the sea.'}${hints ? ` ${hints} ${hints === 1 ? 'hint' : 'hints'} took off ${number(hints * Geo.HINT_COST)}.` : ''}`
          : 'The time was over before you put a pin.'),
        h('div.answer-photo', {}, h('button', { type: 'button', 'aria-label': 'Open the photo large', onclick: () => openPhoto(photo) }, photo)),
        !own && h('div', {}, h('h2', {}, 'What gives it away'), h('ol.clues', {}, place.clues.map(([look, means]) => h('li', {}, h('b', {}, look), h('span', {}, means))))),
        !own && h('p.credit', {}, 'Photo: ', h('a', { href: place.source }, place.author), `, ${place.licence}`)),
      h('div.actions', {}, button(own ? 'Done' : last ? 'See the result' : 'Next photo', own ? home : next, 'main')));
    app.className = 'showing';
    const map = Maps.worldMap(mapBox);
    map.showAnswer(place, guess);
    live = () => { map.remove(); document.querySelector('dialog')?.close(); };
  }

  function summary(kind, rounds) {
    const total = rounds.reduce((sum, item) => sum + item.points, 0);
    const today = Game.dayKey(new Date());
    const full = rounds.length === Game.ROUNDS;
    const record = full && total > saved.best;
    const text = Game.shareText(kind === 'daily' ? `Geo Practice ${today}` : 'Geo Practice', rounds, 'https://shkrelinuri.github.io/geo/');
    saved = { ...saved, games: saved.games + 1, best: full ? Math.max(saved.best, total) : saved.best };
    if (kind === 'daily' && !saved.daily[today]) saved.daily = { ...saved.daily, [today]: { points: total, text } };
    save();
    show(h('div.page', {},
      title(`${number(total)} points`),
      h('p.lead', {}, `Out of ${number(rounds.length * Geo.MAX)}.${record ? ' Your best game so far.' : ''}`),
      h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, 'Place'), h('th', {}, 'Off by'), h('th', {}, 'Points'))),
        h('tbody', {}, rounds.map((item) => h('tr', {}, h('td', {}, item.place.name), h('td', {}, item.guess ? distance(item.km) : 'No pin'), h('td', {}, number(item.points)))))),
      h('div.buttons', {},
        button('Play again', () => play('free', Game.freePlaces(PLACES, saved)), 'main'),
        button('Copy the result', (event) => copy(text, event.currentTarget)),
        button('Home', home))));
  }

  function openPhoto(photo) {
    if (!photo.naturalWidth) return;
    const box = h('div.viewer', {});
    const dialog = h('dialog', { 'aria-label': 'Large photo' }, box, button('Close', () => dialog.close()));
    document.body.append(dialog);
    dialog.showModal();
    const viewer = Maps.photoViewer(box, photo.src, { width: photo.naturalWidth, height: photo.naturalHeight });
    dialog.addEventListener('close', () => { viewer.remove(); dialog.remove(); });
  }

  // Your own photo

  function ownPhoto() {
    let address = null;
    let location = null;
    const preview = h('img', { alt: 'Your photo', hidden: true });
    const message = h('p', { role: 'status' });
    const file = h('input', { type: 'file', accept: 'image/*', id: 'file', onchange: choose });
    const link = h('input', { type: 'text', id: 'link', placeholder: '41.3275, 19.8187', autocomplete: 'off', oninput: check });
    const byHand = h('div', { hidden: true }, h('label', { for: 'link' }, 'Where was it? Paste a map link or coordinates'), link, h('p.note', {}, 'Short links do not work, because the location is not written in them.'));
    const start = button('Guess on the map', () => {
      const photo = address;
      address = null; // the next screen still needs it
      play('own', [{ id: 'own', name: 'The real place', country: Geo.countryAt(Maps.countries, location), lat: location.lat, lng: location.lng, photo, clues: [] }]);
    }, 'main');
    start.disabled = true;

    show(h('div.page', {},
      h('button.link', { type: 'button', onclick: home }, 'Back'),
      title('Your own photo'),
      h('p.lead', {}, 'Use a photo you took yourself. It is read on your device and never uploaded.'),
      h('label', { for: 'file' }, 'Photo'), file, preview, message, byHand, start));
    live = () => { if (address) URL.revokeObjectURL(address); };

    async function choose() {
      const [picked] = file.files;
      if (!picked) return;
      if (address) URL.revokeObjectURL(address);
      address = URL.createObjectURL(picked);
      preview.src = address;
      preview.hidden = false;
      preview.onerror = () => { preview.hidden = true; start.disabled = true; byHand.hidden = true; message.textContent = 'This browser cannot open that file. Try a JPG or PNG.'; };
      location = Geo.photoLocation(await picked.arrayBuffer());
      byHand.hidden = Boolean(location);
      start.disabled = !location;
      link.value = '';
      message.textContent = location
        ? 'The photo has a location inside. It stays hidden until you guess.'
        : 'There is no location inside this photo. Screenshots and photos from social media almost never have one.';
    }
    function check() { location = Geo.readCoordinates(link.value); start.disabled = !location; }
  }

  // Reading

  function guide() {
    show(h('div.page', {},
      h('button.link', { type: 'button', onclick: home }, 'Back'),
      title('What to look for'),
      h('p.lead', {}, 'Start with what rules out most of the world, then look for details.'),
      GUIDE.map(([name, lines]) => h('section', {}, h('h2', {}, name), h('ul', {}, lines.map((line) => h('li', {}, line)))))));
  }

  function credits() {
    show(h('div.page', {},
      h('button.link', { type: 'button', onclick: home }, 'Back'),
      title('Photos and map'),
      h('p', {}, 'The borders are from Natural Earth, which shows who controls a place, not who claims it. The map is drawn with Leaflet.'),
      h('p', {}, 'All photos are from Wikimedia Commons. They are made smaller. The list gives away the places, so open it after you have played.'),
      h('details', {}, h('summary', {}, 'Show the photographers'),
        h('ul.credits', {}, PLACES.map((place) => h('li', {}, h('a', { href: place.source }, place.name), `, ${place.author}, ${place.licence}`))))));
  }

  home();
})();
