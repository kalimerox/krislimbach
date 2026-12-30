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
  ['emitter micro', 'emitter-micro.html'], ['John Bock', 'john-bock.html'], ['Hopek Quirin', 'hopek-quirin.html']
];
function linked(text, links) {
  var span = el('span'), spots = [];
  function add(word, url) {
    var at = text.indexOf(word), end = at + word.length;
    if (at < 0 || spots.some(function (s) { return at < s[1] && end > s[0]; })) return;
    spots.push([at, end, url]);
  }
  for (var w in links || {}) add(w, links[w]);
  PAGES.forEach(function (p) { if (!location.pathname.endsWith('/' + p[1])) add(p[0], p[1]); });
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

/* All releases in one flat list, newest first. The parts of begin _if_ () stand alone, The Last Minute Of is one entry */
function releaseList() {
  var list = [];
  DISCO.forEach(function (d) {
    if (d[3] && d[0] === 'The Last Minute Of') return list.push({ title: d[0], credits: d[1], url: d[2], year: d[3][0][0], c: { id: 'the-last-minute-of', img: d[3][0][3] }, page: d[2] });
    (d[3] || [d]).forEach(function (r) {
      var c = COVERS[r[0]];
      list.push({ title: r[0], credits: r[1], url: r[2], year: (c && c.year) || (r[1].match(/\b20\d\d\b/g) || ['']).pop(), c: c });
    });
  });
  return list.map(function (r, i) { return [r, i]; }).sort(function (a, b) { return b[0].year - a[0].year || a[1] - b[1]; }).map(function (r) { return r[0]; });
}
/* Under a cover: title, label, and the year small at the end */
function caption(r) {
  return [el('b', { text: r.title })].concat(r.c.va ? [el('span', { text: 'various artists' })] : [], r.c.label ? [el('span', { text: r.c.label })] : [], [el('small', { text: r.year })]);
}
function link(url, text) {
  var a = el('a', { href: url, text: text });
  if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
  return a;
}

/* Releases page: a grid of covers, each opens a panel below its row */
var grid = document.getElementById('covers');
if (grid) {
  var openTile = null, panel = null;
  var closePanel = function () {
    if (panel) panel.remove();
    if (openTile) openTile.setAttribute('aria-expanded', 'false');
    panel = openTile = null;
  };
  var hash = function (h) { try { history.replaceState(null, '', h ? '#' + h : location.pathname); } catch (err) {} };
  var place = function () {
    /* after the last cover of the same row */
    var li = openTile.parentNode, top = li.offsetTop, last = li;
    while (last.nextElementSibling && last.nextElementSibling !== panel && last.nextElementSibling.offsetTop === top) last = last.nextElementSibling;
    last.after(panel);
  };
  var openRelease = function (r, tile) {
    var again = tile === openTile; closePanel();
    if (again) { hash(''); return; }
    var name = (r.c.img || 'img/rel/' + r.c.id + '.jpg');
    var text = el('div', { class: 'rel-text' }, [el('h3', { text: r.title }), el('p', { class: 'meta', text: r.credits.replace(/ · review:.*$/, '').replace(new RegExp('( ·|,) ' + r.year + '$'), '') }), el('small', { text: r.year })]);
    (r.c.notes || []).forEach(function (n) { text.appendChild(el('p', { text: n })); });
    var links = el('div', { class: 'rel-links' });
    if (r.url) links.appendChild(link(r.url, /bandcamp|archive\.org|mixcloud|freemusic|earshelt/.test(r.url) ? 'Listen' : /yearbook/.test(r.url) ? 'Watch' : /thewire/.test(r.url) ? 'The Wire' : 'Label page'));
    (r.c.links || []).forEach(function (l) { links.appendChild(link(l[1], l[0])); });
    text.appendChild(links);
    /* photos of the object: pics in COVERS, a click opens the large picture */
    if (r.c.pics) text.appendChild(el('div', { class: 'rel-pics' }, r.c.pics.map(function (p, i) { var a = link(p, ''); a.target = '_blank'; a.rel = 'noopener'; a.appendChild(el('img', { src: p, alt: r.title + ', photo ' + (i + 1), loading: 'lazy' })); return a; })));
    if (r.c.player) {
      var box = el('div', { class: 'rel-play' }), b = el('button', { type: 'button', class: 'ghost', text: 'Play here' });
      box.appendChild(b); box.appendChild(el('p', { text: 'Loads the player from Bandcamp, which then receives your IP address and may set cookies.' }));
      b.addEventListener('click', function () {
        box.innerHTML = '';
        box.appendChild(el('iframe', { src: 'https://bandcamp.com/EmbeddedPlayer/' + r.c.player + '/size=large/bgcol=22151b/linkcol=f49ac1/artwork=none/', title: r.title, seamless: '' }));
      });
      text.appendChild(box);
    }
    (r.c.reviews || []).forEach(function (v) { text.appendChild(el('div', { class: 'rel-review' }, v[1] ? [el('p', { text: v[1] }), link(v[2], v[0])] : [link(v[2], 'Review: ' + v[0])])); });
    var x = el('button', { type: 'button', class: 'rel-close', 'aria-label': 'Close', text: '×' });
    x.addEventListener('click', function () { var t = openTile; closePanel(); hash(''); t.focus(); });
    panel = el('li', { class: 'rel-panel' }, [el('img', { src: name, alt: '' }), text, x]);
    openTile = tile; tile.setAttribute('aria-expanded', 'true');
    place(); hash(r.c.id);
    panel.scrollIntoView({ block: 'nearest' });
  };
  var rest = document.getElementById('rest'), tiles = {};
  releaseList().forEach(function (r) {
    if (!r.c) return rest.appendChild(el('li', {}, [el('b', {}, [r.url ? link(r.url, r.title) : document.createTextNode(r.title)]), el('span', { text: r.credits })]));
    var inner = [el('img', { src: r.c.img || 'img/rel/' + r.c.id + '.jpg', alt: '', loading: 'lazy' })].concat(caption(r));
    var tile = r.page ? el('a', { href: r.page }, inner) : el('button', { type: 'button', 'aria-expanded': 'false' }, inner);
    if (!r.page) { tile.addEventListener('click', function () { openRelease(r, tile); }); tiles[r.c.id] = tile; }
    grid.appendChild(el('li', {}, [tile]));
  });
  window.addEventListener('resize', function () { if (panel) place(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openTile) { var t = openTile; closePanel(); hash(''); t.focus(); } });
  var fromLink = function () { var t = tiles[decodeURIComponent(location.hash.slice(1))]; if (t && t !== openTile) { t.click(); t.scrollIntoView({ block: 'start' }); } };
  window.addEventListener('hashchange', fromLink);
  fromLink();
}

/* Collaboration page: every release and date that names this person, taken from data.js */
var withList = document.getElementById('with-releases');
if (withList) {
  var who = withList.getAttribute('data-with');
  releaseList().forEach(function (r) {
    if ((r.title + ' ' + r.credits).indexOf(who) < 0 || !r.c) return;
    withList.appendChild(el('li', {}, [el('a', { href: 'releases.html#' + r.c.id }, [el('img', { src: r.c.img || 'img/rel/' + r.c.id + '.jpg', alt: '', loading: 'lazy' })].concat(caption(r)))]));
  });
  var dates = document.getElementById('with-dates');
  EVENTS.forEach(function (e) {
    if (e[2].indexOf(who) >= 0) dates.appendChild(el('li', {}, [el('time', { text: e[1] + ' ' + e[0] }), linked(e[2], e[3])]));
  });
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

/* Works page: featured works with pictures, the other works as one quiet line */
var featured = document.getElementById('featured');
if (featured) {
  FEATURED.forEach(function (w) {
    featured.appendChild(el('li', {}, [el('a', { href: w[2] }, [el('img', { src: w[3], alt: w[4], loading: 'lazy', style: 'object-position: ' + (w[5] || '50% 50%') }), el('b', { text: w[0] }), el('span', { text: w[1] })])]));
  });
  var more = document.getElementById('more-works');
  WORKS.filter(function (w) { return !w[4] && !FEATURED.some(function (f) { return f[2] === w[2]; }); }).forEach(function (w) {
    more.appendChild(el('a', { href: w[2], text: w[0] }));
  });
}

/* Archive page: works, releases and dates in one list, with filters and search */
var full = document.getElementById('full-archive');
if (full) {
  var FILTERS = [['', 'All'], ['film', 'Film'], ['sound', 'Sound'], ['live', 'Live'], ['release', 'Releases'], ['exhibition', 'Exhibitions'], ['curating', 'Curating'], ['teaching', 'Workshops & residencies'], ['listen', 'Interviews & recordings'], ['mastering', 'Mastering']];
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
      var c = COVERS[title]; if (c) url = 'releases.html#' + c.id;
      var a = url ? el('a', { href: url, text: title }) : el('span', { text: title });
      if (/^https?:/.test(url || '')) { a.target = '_blank'; a.rel = 'noopener'; }
      /* title, label, then the year, small. Without a cover entry the credits stand in for the label */
      var label = (c && c.label && (c.va ? 'various artists · ' : '') + c.label) || (c ? '' : credits.replace(new RegExp('( ·|,) ' + year + '$'), ''));
      return el('span', { class: 'rel-line' }, [a].concat(label ? [el('span', { text: label })] : [], title.slice(-4) === year ? [] : [el('small', { text: year })]));
    } });
  }
  DISCO.forEach(function (d) {
    if (d[3]) return d[3].forEach(function (p) {
      var own = /^\d{4}$/.test(p[0]);
      release(own ? d[0] + ' ' + p[0] : p[0], p[1], p[2], own ? p[0] : p[1].match(/\d{4}/g).pop());
    });
    release(d[0], d[1], d[2], (COVERS[d[0]] || {}).year || (d[1].match(/\b20\d\d\b/g) || ['']).pop());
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
    if (current === 'release') {
      var list = [];
      years.forEach(function (y) { entries.forEach(function (e) { if (e.year === y && hit(e.year + ' ' + e.when + ' ' + e.text, e.kinds)) list.push(el('li', {}, [e.node()])); }); });
      if (list.length) full.appendChild(el('ul', { class: 'rel-lines' }, list));
    } else years.forEach(function (y) {
      group(y, entries.filter(function (e) { return e.year === y && hit(e.year + ' ' + e.when + ' ' + e.text, e.kinds); }).map(function (e) {
        var n = e.node(); if (e.soon) n.appendChild(el('em', { class: 'soon', text: 'upcoming' }));
        return el('li', {}, [el('time', { text: e.when }), n]);
      }));
    });
    [['Interviews', INTERVIEWS, 'listen', 'interview'], ['Live & other recordings', RECORDINGS, 'listen', 'live recording'], ['Mastering', MASTERED, 'mastering', 'mastering']].forEach(function (g) {
      var rows = g[1].filter(function (m) { return hit(m[2] + ' ' + g[3] + ' ' + m[0] + ' ' + m[1] + (m[4] ? ' ' + m[4].text.join(' ') : ''), [g[2]]); });
      if (rows.length) full.appendChild(el('div', { class: 'year' }, [el('h2', { text: g[0] }), el('ul', {}, rows.map(function (m) {
        if (m[4]) return el('li', {}, [el('time', { text: m[2] }), el('details', { class: 'more-text' }, [
          el('summary', { class: 'rel-line' }, [el('b', { text: m[0] }), el('span', { text: m[1] })])
        ].concat(m[4].text.map(function (t) { return el('p', { text: t }); }), [
          el('p', { class: 'more-links' }, m[4].links.map(function (l) { return el('a', { href: l[1], target: '_blank', rel: 'noopener', 'aria-label': m[0] + ' ' + l[0], text: l[0] }); }))
        ]))]);
        return el('li', {}, [el('time', { text: m[2] }), el('span', { class: 'rel-line' }, [m[3] ? el('a', { href: m[3], target: '_blank', rel: 'noopener', text: m[0] }) : el('b', { text: m[0] }), el('span', { text: m[1] })])]);
      }))]));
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

/* Pictures that change on the first of each month, the same for everybody. December 2026 shows the first one of the list */
/* A sixth item (1 to 12) ties a picture to that month of every year, the others take turns */
function ofTheMonth(list) {
  var fixed = list.filter(function (x) { return x[5] === Number(today.slice(5, 7)); })[0];
  if (fixed) return fixed;
  list = list.filter(function (x) { return !x[5]; });
  var month = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - (2026 * 12 + 12);
  return list[((month % list.length) + list.length) % list.length];
}
/* The caption line is always there, so the page keeps the same height */
var front = document.getElementById('front-img');
if (front) {
  var f = ofTheMonth(FRONT);
  front.appendChild(el('img', { src: f[0], width: '1800', height: '1213', alt: f[1] }));
  front.appendChild(el('figcaption', {}, [f[2] ? el('a', { href: f[3], text: f[2] }) : document.createTextNode('\u00a0'), document.createTextNode(f[4] ? ' · ' + f[4] : '')]));
}
var portrait = document.getElementById('portrait');
if (portrait) {
  var p = ofTheMonth(PORTRAITS);
  portrait.appendChild(el('img', { class: 'portrait', src: p[0], alt: p[1], style: 'object-position: ' + (p[3] || '50% 50%') }));
  portrait.appendChild(el('figcaption', { text: p[2] || '\u00a0' }));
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
    var play = el('button', { type: 'button', text: '' });
    var label = function () { play.textContent = film && !film.paused ? 'Pause' : wide ? 'Listen to the last sound of ' + m[0] : 'Listen: ' + title; };
    label();
    var info = null;
    var close = function () { film.remove(); film = null; if (info) { info.remove(); info = null; } if (wide) wide.classList.remove('playing'); label(); };
    play.addEventListener('click', function () {
      if (film) { if (film.paused) film.play(); else film.pause(); return; }
      film = el('video', { src: m[4], poster: m[3], playsinline: '', 'aria-label': title });
      film.addEventListener('play', label);
      film.addEventListener('pause', label);
      film.addEventListener('ended', close);
      film.addEventListener('click', function () { if (film.paused) film.play(); else film.pause(); });
      if (wide) { wide.classList.add('playing'); wide.insertBefore(film, wide.firstChild);
        /* below the picture while it plays: title, text of that year (second item in data.js) and the links */
        info = el('p', { class: 'now' }, [el('a', { href: 'the-last-minute-of.html', text: title }), document.createTextNode(' · ' + (m[1] || 'one minute of sound from the past year') + ' · '), onBandcamp('Bandcamp')]);
        wide.appendChild(info); } else listen.parentNode.insertBefore(film, listen.nextSibling);
      var started = film.play();
      if (started) started.catch(function () {});
      if (film.getBoundingClientRect().top < 0) film.scrollIntoView({ block: 'center' });
    });
    listen.appendChild(play);
    if (!wide) listen.appendChild(onBandcamp('Bandcamp'));
  } else {
    listen.appendChild(onBandcamp('Listen: ' + title));
  }
  var all = document.getElementById('minutes');
  if (all) minutes.forEach(function (p) {
    all.appendChild(el('li', {}, [el('a', { href: p[2], target: '_blank', rel: 'noopener' }, [el('img', { src: p[3], alt: 'Cover of The Last Minute Of ' + p[0], loading: 'lazy' }), el('b', { text: p[0] })])]));
  });
}
