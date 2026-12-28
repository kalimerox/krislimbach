function el(tag, attrs, kids) {
  var n = document.createElement(tag);
  for (var k in attrs || {}) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
  (kids || []).forEach(function (c) { n.appendChild(c); });
  return n;
}

/* Contact details are stored encoded, so simple address harvesters find nothing in the page source */
function decode(s) { return atob(s.split('').reverse().join('')); }
document.querySelectorAll('[data-mail]').forEach(function (n) {
  var m = decode(n.getAttribute('data-mail'));
  n.textContent = '';
  n.appendChild(el('a', { href: 'mailto:' + m, text: m }));
});
document.querySelectorAll('[data-lines]').forEach(function (n) {
  var lines = decode(n.getAttribute('data-lines')).split('|');
  n.textContent = '';
  lines.forEach(function (l, i) { if (i) n.appendChild(el('br')); n.appendChild(document.createTextNode(l)); });
});

/* Dates sort themselves: an event is upcoming until its last day is over (Berlin time).
   Entries without a day, such as 'Aug/Sep', count until the end of the month. */
var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function lastDay(e) {
  var m = MONTHS.indexOf((e[1].match(/[A-Z][a-z]{2}/g) || ['Dec']).pop()) + 1;
  var d = (e[1].match(/\d+/g) || ['31']).pop();
  return e[0] + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
}
var today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
function isUpcoming(e) { return lastDay(e) >= today; }

/* Event text with links: first the ones given in data.js, then titles that have their own page */
var PAGES = [
  ['The Lost Color', 'the-lost-color.html'], ['Music for Dysfunctional Airports', 'music-for-dysfunctional-airports.html'], ['Ohnmacht', 'ohnmacht.html'],
  ['Vertical Movements', 'vertical-movements.html'], ['Secret Shots', 'secret-shots.html'], ['Panoptik', 'panoptik.html'], ['Ployz', 'feedback-for-the-last-shelter.html'],
  ['Performance for film and tapes', 'film-and-tapes.html'], ['performance for film and tapes', 'film-and-tapes.html'], ['T.A.T.V.', 'tatv.html'],
  ['emitter micro', 'emitter-micro.html'], ['John Bock', 'john-bock.html']
];
function linked(text, links) {
  var span = el('span'), spots = [];
  function add(word, url) {
    var at = text.indexOf(word), end = at + word.length;
    if (at < 0 || spots.some(function (s) { return at < s[1] && end > s[0]; })) return;
    spots.push([at, end, url]);
  }
  for (var w in links || {}) add(w, links[w]);
  PAGES.forEach(function (p) { add(p[0], p[1]); });
  spots.sort(function (a, b) { return a[0] - b[0]; });
  var pos = 0;
  spots.forEach(function (s) {
    span.appendChild(document.createTextNode(text.slice(pos, s[0])));
    var a = el('a', { href: s[2], text: text.slice(s[0], s[1]) });
    if (/^https?:/.test(s[2])) { a.target = '_blank'; a.rel = 'noopener'; }
    span.appendChild(a); pos = s[1];
  });
  span.appendChild(document.createTextNode(text.slice(pos)));
  return span;
}

/* Archive: grouped by year, latest 3 years open */
var archive = document.getElementById('archive');
if (archive) {
var archToggle = document.getElementById('archive-toggle');
var years = [];
EVENTS.forEach(function (e) { if (years.indexOf(e[0]) < 0) years.push(e[0]); });
var archAll = false;
function renderArchive() {
  archive.innerHTML = '';
  (archAll ? years : years.slice(0, 3)).forEach(function (y) {
    var list = EVENTS.filter(function (e) { return e[0] === y; });
    var ul = el('ul');
    list.forEach(function (e) {
      var txt = linked(e[2], e[3]);
      if (isUpcoming(e)) txt.appendChild(el('em', { class: 'soon', text: 'upcoming' }));
      ul.appendChild(el('li', {}, [el('time', { text: e[1] }), txt]));
    });
    var h = el('h4', { text: y });
    archive.appendChild(el('div', { class: 'year' }, [h, ul]));
  });
  archToggle.textContent = archAll ? 'show less' : 'full archive (' + years[years.length - 1] + ' to ' + years[3] + ')';
}
archToggle.addEventListener('click', function () { archAll = !archAll; renderArchive(); });
renderArchive();
}

/* Videos: load the player only on click */
document.querySelectorAll('.vid').forEach(function (v) {
  v.querySelector('button').addEventListener('click', function () {
    v.innerHTML = '';
    v.appendChild(el('iframe', { src: v.getAttribute('data-src'), title: 'Video', allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: '' }));
  });
});

/* Bandcamp players: nothing is requested from Bandcamp until the button is clicked */
var players = document.getElementById('players');
if (players) {
  var loadBtn = el('button', { type: 'button', class: 'ghost', text: 'Load players' });
  var loadBox = el('div', { class: 'load-players' }, [loadBtn, el('p', { text: 'Loads the players from Bandcamp, which then receives your IP address and may set cookies.' })]);
  players.appendChild(loadBox);
  loadBtn.addEventListener('click', function () {
    players.innerHTML = '';
    RELEASES.forEach(function (r) {
      var src = 'https://bandcamp.com/EmbeddedPlayer/album=' + r[1] + '/size=large/bgcol=22151b/linkcol=f49ac1/tracklist=false/';
      players.appendChild(el('iframe', { src: src, title: r[0], loading: 'lazy', seamless: '' }));
    });
  });
}

/* Discography */
var disco = document.getElementById('disco');
if (disco) {
var discoToggle = document.getElementById('disco-toggle');
var discoAll = false;
function renderDisco() {
  disco.innerHTML = '';
  (discoAll ? DISCO : DISCO.slice(0, 8)).forEach(function (d) {
    var t = !d[2] ? document.createTextNode(d[0]) : /^https?:/.test(d[2]) ? el('a', { href: d[2], target: '_blank', rel: 'noopener', text: d[0] }) : el('a', { href: d[2], text: d[0] });
    if (d[3]) {
      /* A series: the row opens to show each part with its cover */
      var parts = el('ul', { class: 'parts' });
      d[3].forEach(function (p) {
        var cover = p[3] ? el('img', { src: p[3], alt: 'Cover of ' + p[0], loading: 'lazy' }) : el('div', { class: 'nocover' });
        var link = el('a', { href: p[2], target: '_blank', rel: 'noopener' }, [cover, el('b', { text: p[0] })].concat(p[1] ? [el('span', { text: p[1] })] : []));
        parts.appendChild(el('li', {}, [link]));
      });
      var sum = el('summary', {}, [el('b', { text: d[0] }), el('span', { text: d[1] })]);
      var more = el('a', { class: 'ghost', href: d[2], text: 'about the series' });
      disco.appendChild(el('li', { class: 'series' }, [el('details', {}, [sum, parts, more])]));
      return;
    }
    disco.appendChild(el('li', {}, [el('b', {}, [t]), el('span', { text: d[1] })]));
  });
  discoToggle.textContent = discoAll ? 'show less' : 'all releases (' + DISCO.length + ')';
}
discoToggle.addEventListener('click', function () { discoAll = !discoAll; renderDisco(); });
renderDisco();
}

/* Next upcoming date on the home page */
var nd = document.getElementById('next-date');
if (nd) {
  var up = EVENTS.filter(isUpcoming).sort(function (a, b) { return lastDay(a) < lastDay(b) ? -1 : 1; })[0];
  if (up) {
    nd.appendChild(el('small', { text: 'Next' }));
    nd.appendChild(el('b', { text: up[1] + ' ' + up[0] }));
    nd.appendChild(linked(up[2], up[3]));
    nd.hidden = false;
  }
}

/* Front page: three dates. Upcoming ones first, soonest on top, then the most recent past ones */
var latest = document.getElementById('latest');
if (latest) {
  var byDay = function (a, b) { return lastDay(a) < lastDay(b) ? -1 : 1; };
  var soon = EVENTS.filter(isUpcoming).sort(byDay).slice(0, 3);
  var past = EVENTS.filter(function (e) { return !isUpcoming(e); }).sort(byDay).reverse();
  soon.concat(past).slice(0, 3).forEach(function (e) {
    var txt = linked(e[2], e[3]);
    if (isUpcoming(e)) txt.appendChild(el('em', { class: 'soon', text: 'upcoming' }));
    latest.appendChild(el('li', {}, [el('time', { text: e[1] + ' ' + e[0] }), txt]));
  });
}

/* Archive page: works, releases and dates in one list, with filters and search */
var full = document.getElementById('full-archive');
if (full) {
  var FILTERS = [['', 'All'], ['film', 'Film'], ['sound', 'Sound'], ['live', 'Live'], ['release', 'Releases'], ['exhibition', 'Exhibitions'], ['curating', 'Curating'], ['teaching', 'Workshops & residencies']];
  var RELEASE_YEARS = { 'Extra Skeleton': '2017', '9th result of the double-deaf experiment with bubbles': '2013' };
  var kinds = function (t) {
    var k = [];
    if (/T\.A\.T\.V|emitter (micro|night)/.test(t) && !/release/.test(t)) k.push('curating');
    if (/workshop|talk|symposium|martial arts/i.test(t)) k.push('teaching');
    if (/residency/i.test(t)) k.push('teaching');
    if (/Lost Color|Dysfunctional Airports|shooting|screening|Miradas|Ohnmacht/i.test(t)) k.push('film');
    if (/exhibition|installation|Broken Music|window interface/i.test(t)) k.push('exhibition');
    if (/vinyl release/i.test(t)) k.push('release');
    if (!k.length || /perform|concert|\blive\b|duo|solo|trio|T\.A\.T\.V/i.test(t)) k.push('live');
    return k;
  };
  var entries = [];
  EVENTS.forEach(function (e) { entries.push({ year: e[0], when: e[1], text: e[2], kinds: kinds(e[2]), node: function () { return linked(e[2], e[3]); }, soon: isUpcoming(e) }); });
  function release(title, credits, url, year) {
    entries.push({ year: year, when: 'release', text: title + ' ' + credits, kinds: ['release'], node: function () {
      var a = url ? el('a', { href: url, text: title }) : el('span', { text: title });
      if (/^https?:/.test(url || '')) { a.target = '_blank'; a.rel = 'noopener'; }
      return el('span', {}, [a, el('small', { text: credits ? ' ' + credits : '' })]);
    } });
  }
  DISCO.forEach(function (d) {
    if (d[3]) return d[3].forEach(function (p) {
      var own = /^\d{4}$/.test(p[0]);
      release(own ? d[0] + ' ' + p[0] : p[0], p[1], p[2], own ? p[0] : p[1].match(/\d{4}/g).pop());
    });
    release(d[0], d[1], d[2], RELEASE_YEARS[d[0]] || (d[1].match(/\b20\d\d\b/g) || ['']).pop());
  });
  var plain = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var box = document.getElementById('find'), bar = document.getElementById('filters'), current = '';
  function group(name, items) {
    if (!items.length) return;
    full.appendChild(el('div', { class: 'year' }, [el('h2', { text: name }), el('ul', {}, items)]));
  }
  function draw() {
    var words = plain(box.value).split(/\s+/).filter(Boolean);
    var hit = function (text, k) { text = plain(text); return (!current || k.indexOf(current) >= 0) && words.every(function (w) { return text.indexOf(w) >= 0; }); };
    full.innerHTML = '';
    group('Works', WORKS.filter(function (w) { return hit(w[0] + ' ' + w[1], w[3].split(' ')); }).map(function (w) {
      return el('li', { class: 'work' }, [el('a', { href: w[2], text: w[0] }), el('small', { text: w[1] })]);
    }));
    var years = entries.map(function (e) { return e.year; }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort().reverse();
    years.forEach(function (y) {
      group(y, entries.filter(function (e) { return e.year === y && hit(e.year + ' ' + e.when + ' ' + e.text, e.kinds); }).map(function (e) {
        var n = e.node(); if (e.soon) n.appendChild(el('em', { class: 'soon', text: 'upcoming' }));
        return el('li', {}, [el('time', { text: e.when }), n]);
      }));
    });
    if (!full.firstChild) full.appendChild(el('p', { class: 'none', text: 'Nothing found. Try fewer words or another filter.' }));
    bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === current); });
  }
  FILTERS.forEach(function (f) {
    var b = el('button', { type: 'button', 'data-f': f[0], text: f[1] });
    b.addEventListener('click', function () { current = f[0]; try { history.replaceState(null, '', f[0] ? '#' + f[0] : location.pathname); } catch (err) {} draw(); });
    bar.appendChild(b);
  });
  function fromHash() { var h = location.hash.slice(1); current = FILTERS.some(function (f) { return f[0] === h; }) ? h : ''; draw(); }
  window.addEventListener('hashchange', fromHash);
  box.addEventListener('input', draw);
  fromHash();
}

/* Front page picture: a new one on the first of each month, the same for everybody. Order: list FRONT in data.js, December 2026 is the first one */
var front = document.getElementById('front-img');
if (front) {
  var month = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - (2026 * 12 + 12);
  var f = FRONT[((month % FRONT.length) + FRONT.length) % FRONT.length];
  front.appendChild(el('img', { src: f[0], width: '1800', height: '1213', alt: f[1] }));
  /* the caption line is always there, so the page keeps the same height */
  front.appendChild(el('figcaption', {}, [f[2] ? el('a', { href: f[3], text: f[2] }) : document.createTextNode('\u00a0')]));
}

/* Listen: always the newest Last Minute Of. With a video or sound file it plays on the site:
   on the front page it takes the place of the picture and gives it back at the end. Without a file it opens Bandcamp */
var listen = document.getElementById('listen');
if (listen) {
  var minutes = DISCO.filter(function (d) { return d[0] === 'The Last Minute Of'; })[0][3];
  var m = minutes[0], title = 'The Last Minute Of ' + m[0];
  var onBandcamp = function (text) { return el('a', { href: m[2], target: '_blank', rel: 'noopener', text: text }); };
  if (m[4]) {
    var film = null, wide = document.getElementById('front-img');
    var play = el('button', { type: 'button', text: 'Listen: ' + title });
    var label = function () { play.textContent = (film && !film.paused ? 'Pause: ' : 'Listen: ') + title; };
    var close = function () { film.remove(); film = null; if (wide) wide.classList.remove('playing'); label(); };
    play.addEventListener('click', function () {
      if (film) { if (film.paused) film.play(); else film.pause(); return; }
      film = el('video', { src: m[4], poster: m[3], playsinline: '', 'aria-label': title });
      film.addEventListener('play', label);
      film.addEventListener('pause', label);
      film.addEventListener('ended', close);
      film.addEventListener('click', function () { if (film.paused) film.play(); else film.pause(); });
      if (wide) { wide.classList.add('playing'); wide.insertBefore(film, wide.firstChild); } else listen.parentNode.insertBefore(film, listen.nextSibling);
      var started = film.play();
      if (started) started.catch(function () {});
      if (film.getBoundingClientRect().top < 0) film.scrollIntoView({ block: 'center' });
    });
    listen.appendChild(play);
    listen.appendChild(onBandcamp('Bandcamp'));
  } else {
    listen.appendChild(onBandcamp('Listen: ' + title));
  }
  var all = document.getElementById('minutes');
  if (all) minutes.forEach(function (p) {
    all.appendChild(el('li', {}, [el('a', { href: p[2], target: '_blank', rel: 'noopener' }, [el('img', { src: p[3], alt: 'Cover of The Last Minute Of ' + p[0], loading: 'lazy' }), el('b', { text: p[0] })])]));
  });
}
