'use strict';
/* Orkestbanden — PWA voor het beheren en afspelen van orkestbanden.
   Data (IndexedDB): 'songs' = metadata, 'audio' = audiobestanden, 'setlists' = setlists.
   Song-model is voorbereid op meezingteksten: song.lyrics = [{ t: seconden, text: 'regel' }] */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const P = {
  home: 'M12 3 3 10v11h6v-6h6v6h6V10z',
  search: 'M10.5 3a7.5 7.5 0 0 1 5.96 12.05l4.25 4.24-1.42 1.42-4.24-4.25A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z',
  library: 'M3 3h2v18H3zm5 0h2v18H8zm5.2.6 1.9-.6 5.6 17.4-1.9.6z',
  settings: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
  play: 'M8 5.1v13.8a1 1 0 0 0 1.5.86l11.2-6.9a1 1 0 0 0 0-1.72L9.5 4.24A1 1 0 0 0 8 5.1z',
  pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
  prev: 'M6 5h2v14H6zm3.5 7L19 5.5v13z',
  next: 'M16 5h2v14h-2zM5 5.5 14.5 12 5 18.5z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z',
  autonext: 'M3 6h12v2H3zm0 5h12v2H3zm0 5h8v2H3zm13-3 6 4-6 4z',
  volume: 'M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z',
  note: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3z',
  close: 'M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z',
  edit: 'M3 17.25V21h3.75L17.8 9.94l-3.75-3.75zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75z',
  trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z',
  left: 'M15.4 5 8.4 12l7 7 1.4-1.4L11.2 12l5.6-5.6z',
  sbclose: 'M4 4h16v16H4zm2 2v12h4V6zm12 3.4L16.6 8l-4 4 4 4 1.4-1.4L15.4 12z',
  sbopen: 'M4 4h16v16H4zm2 2v12h4V6zm6.6 3.4L14 8l4 4-4 4-1.4-1.4L15.2 12z',
  right: 'M8.6 5 7.2 6.4 12.8 12l-5.6 5.6L8.6 19l7-7z',
  listadd: 'M3 6h12v2H3zm0 5h12v2H3zm0 5h8v2H3zm14-2v-3h2v3h3v2h-3v3h-2v-3h-3v-2z',
  download: 'M11 4h2v8.2l3.6-3.6L18 10l-6 6-6-6 1.4-1.4L11 12.2zM5 18h14v2H5z',
  upload: 'M11 20h2v-8.2l3.6 3.6L18 14l-6-6-6 6 1.4 1.4 3.6-3.6zM5 4h14v2H5z',
  mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11z',
};
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = t => { if (!isFinite(t) || t < 0) t = 0; t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const fmtP = t => { if (!isFinite(t) || t < 0) t = 0; return fmt(t) + '.' + Math.floor((t % 1) * 10); };
const fmtLong = t => { const m = Math.round(t / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} u ${m % 60} min`; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const collator = new Intl.Collator('nl', { sensitivity: 'base', numeric: true });
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

const COLORS = { blue: ['Blauw', '#4c8dff'], red: ['Rood', '#f15e6c'], orange: ['Oranje', '#ff9a3c'], green: ['Groen', '#1ed760'], purple: ['Paars', '#a974ff'] };
const END_LABEL = { '': 'Standaard', next: 'Door naar volgende', repeat: 'Herhalen', stop: 'Stoppen' };

/* ---------------- Database ---------------- */
let db;
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = t => new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); });
function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('orkestbanden', 3);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('songs')) d.createObjectStore('songs', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('audio')) d.createObjectStore('audio');
      if (!d.objectStoreNames.contains('setlists')) d.createObjectStore('setlists', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('pitched')) d.createObjectStore('pitched');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const getAll = store => req(db.transaction(store).objectStore(store).getAll());
const getAudio = id => req(db.transaction('audio').objectStore('audio').get(id));
async function put(store, obj) { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(obj); await done(t); }
const saveSong = s => put('songs', s);
const saveSetlist = l => { l.updated = Date.now(); return put('setlists', l); };
async function removeSongFromDB(id) {
  const t = db.transaction(['songs', 'audio', 'setlists', 'pitched'], 'readwrite');
  t.objectStore('songs').delete(id);
  t.objectStore('audio').delete(id);
  t.objectStore('pitched').delete(id);
  for (const l of state.setlists) {
    if (l.songIds.includes(id)) { l.songIds = l.songIds.filter(x => x !== id); t.objectStore('setlists').put(l); }
  }
  await done(t);
}

/* ---------------- State ---------------- */
const state = {
  songs: [], setlists: [],
  view: 'home', setlistId: null, orderMode: false,
  query: '', field: 'all', artist: '', sort: localStorage.getItem('sort') || 'title',
  selectedId: null, currentId: null, queue: [], queueSource: null, visible: [],
  endDefault: localStorage.getItem('endDefault') || (localStorage.getItem('autoNext') === '1' ? 'next' : 'stop'),
  repeat: false,
};
const norm = s => Object.assign({
  title: 'Naamloos', artist: '', key: '', tempo: '', notes: '', cover: '', color: '', lyrics: [], lyricsPlain: '', lyricsMode: 'timed',
  plays: 0, lastPlayed: 0, duration: 0, fileName: '', mime: '', added: Date.now(),
  trimStart: 0, trimEnd: 0, endAction: '', nextDelay: 0, speed: 1, pitch: 0,
}, s);
const byId = id => state.songs.find(s => s.id === id);
const slById = id => state.setlists.find(l => l.id === id);
const cur = () => byId(state.currentId);
const audio = new Audio();
audio.preload = 'auto';
let currentUrl = null;

/* Afspeelbereik (inkorten) en speelduur */
function span(s) {
  const st = Math.max(0, s.trimStart || 0);
  let d = s.duration || 0;
  if (s.id === state.currentId && isFinite(audio.duration) && audio.duration) d = audio.duration;
  let en = s.trimEnd && s.trimEnd > st ? s.trimEnd : d;
  if (d && en > d) en = d;
  return { st, en };
}
const playLen = s => { const { st, en } = span(s); return Math.max(0, en - st) / (s.speed || 1); };

function sorted(list, mode = state.sort) {
  const a = [...list];
  if (mode === 'artist') a.sort((x, y) => collator.compare(x.artist || '~', y.artist || '~') || collator.compare(x.title, y.title));
  else if (mode === 'added') a.sort((x, y) => y.added - x.added);
  else if (mode === 'plays') a.sort((x, y) => (y.plays || 0) - (x.plays || 0) || collator.compare(x.title, y.title));
  else a.sort((x, y) => collator.compare(x.title, y.title));
  return a;
}
function filtered() {
  let list = state.songs;
  if (state.artist) list = list.filter(s => (s.artist || '') === state.artist);
  const q = state.query.trim().toLowerCase();
  if (!q) return list;
  return list.filter(s => {
    const hay = state.field === 'title' ? s.title : state.field === 'artist' ? (s.artist || '') : [s.title, s.artist, s.key, s.notes].join(' ');
    return hay.toLowerCase().includes(q);
  });
}

/* ---------------- Hoesjes ---------------- */
function hue(str) { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; }
function initials(t) {
  const w = String(t).replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || '♪') + (w[1]?.[0] || '')).toUpperCase();
}
function coverHTML(s, cls = '') {
  if (s.cover) return `<img class="cover ${cls}" src="${s.cover}" alt="">`;
  return `<div class="cover gen ${cls}" style="--h:${hue(s.id)}"><span>${esc(initials(s.title))}</span>${ico('note')}</div>`;
}
const slCover = (l, cls = '') => coverHTML({ id: l.id, title: l.name, cover: '' }, 'sl ' + cls);
const tagStyle = s => COLORS[s.color] ? ` style="--tag:${COLORS[s.color][1]}"` : '';

/* ---------------- Weergave ---------------- */
const isPlaying = id => id === state.currentId && !audio.paused;
const mark = s => (s.id === state.selectedId ? ' selected' : '') + (s.id === state.currentId ? ' current' : '') + (COLORS[s.color] ? ' tagged' : '');
let cardCovers = localStorage.getItem('cardCovers') !== '0';
function plainCardHTML(s, idx) {
  const ordering = idx !== undefined && state.orderMode;
  return `
  <div class="card plain${mark(s)}" data-id="${s.id}"${tagStyle(s)}>
    <div class="card-title">${esc(s.title)}</div>
    <div class="card-sub">${esc(s.artist || 'Onbekende artiest')}</div>
    ${ordering ? `<div class="order-ctl">
      <button data-mv="-1" data-idx="${idx}" aria-label="Eerder">${ico('left')}</button>
      <button class="rm" data-rm="${idx}" aria-label="Uit setlist halen">${ico('close')}</button>
      <button data-mv="1" data-idx="${idx}" aria-label="Later">${ico('right')}</button>
    </div>` : ''}
  </div>`;
}
function cardHTML(s, idx) {
  if (!cardCovers) return plainCardHTML(s, idx);
  const meta = [s.pitch ? (transposeKey(s.key, s.pitch) || s.key) + ` (${s.pitch > 0 ? '+' : '−'}${Math.abs(s.pitch)})` : s.key, s.tempo ? s.tempo + ' bpm' : '', (s.speed || 1) !== 1 ? Math.round(s.speed * 100) + '% snelheid' : ''].filter(Boolean).join(' · ');
  const inSet = idx !== undefined;
  return `
  <div class="card${mark(s)}" data-id="${s.id}"${tagStyle(s)}>
    <div class="card-art">${coverHTML(s)}
      ${inSet ? `<span class="num-badge">${idx + 1}</span>` : ''}
      <span class="dur-badge">${fmt(playLen(s))}</span>
      <button class="fab" data-play="${s.id}" aria-label="Afspelen">${ico(isPlaying(s.id) ? 'pause' : 'play')}</button>
      ${inSet ? `<div class="order-ctl">
        <button data-mv="-1" data-idx="${idx}" aria-label="Eerder">${ico('left')}</button>
        <button class="rm" data-rm="${idx}" aria-label="Uit setlist halen">${ico('close')}</button>
        <button data-mv="1" data-idx="${idx}" aria-label="Later">${ico('right')}</button>
      </div>` : ''}
    </div>
    <div class="card-title">${esc(s.title)}</div>
    <div class="card-sub">${COLORS[s.color] ? '<i class="tag-dot"></i>' : ''}${esc(s.artist || 'Onbekende artiest')}</div>
    ${meta ? `<div class="card-meta">${esc(meta)}</div>` : ''}
  </div>`;
}
const tileHTML = s => `
  <div class="tile${mark(s)}" data-id="${s.id}"${tagStyle(s)}>
    ${coverHTML(s)}<span class="tile-text"><span class="tile-title">${esc(s.title)}</span><span class="tile-sub">${esc(s.artist || '')}</span></span>
    <button class="fab" data-play="${s.id}" aria-label="Afspelen">${ico(isPlaying(s.id) ? 'pause' : 'play')}</button>
  </div>`;
const emptyHTML = () => `
  <div class="empty">
    <h2>Nog geen orkestbanden</h2>
    <p>Voeg je eerste nummers toe. Tik één keer op een kaart voor de info, en dubbeltik om het nummer meteen af te spelen.</p>
    <button class="btn-green" data-action="add">Nummers toevoegen</button>
  </div>`;

function filterBarHTML() {
  const seg = (k, l) => `<button class="seg-btn${state.field === k ? ' active' : ''}" data-field="${k}">${l}</button>`;
  const ph = state.field === 'title' ? 'Zoek op titel…' : state.field === 'artist' ? 'Zoek op artiest…' : 'Zoek op titel of artiest…';
  const counts = new Map();
  state.songs.forEach(s => { if (s.artist) counts.set(s.artist, (counts.get(s.artist) || 0) + 1); });
  const artists = [...counts.keys()].sort(collator.compare);
  if (state.artist && !counts.has(state.artist)) state.artist = '';
  const opt = (k, l) => `<option value="${k}"${state.sort === k ? ' selected' : ''}>${l}</option>`;
  return `
  <div class="filterbar">
    <div class="filter-row">
      <div class="searchbox">${ico('search')}<input id="q" type="search" placeholder="${ph}" value="${esc(state.query)}" autocomplete="off" enterkeyhint="search">
        <button class="clear${state.query ? '' : ' hidden'}" data-clear aria-label="Wissen">${ico('close')}</button></div>
      <div class="seg">${seg('all', 'Alles')}${seg('title', 'Titel')}${seg('artist', 'Artiest')}</div>
      <label class="sort">Sorteer
        <select id="sortSel">${opt('title', 'Titel A–Z')}${opt('artist', 'Artiest A–Z')}${opt('added', 'Nieuwst toegevoegd')}${opt('plays', 'Meest gespeeld')}</select>
      </label>
    </div>
    ${artists.length ? `<div class="artist-chips">
      <button class="chip${state.artist ? '' : ' active'}" data-artist="">Alle artiesten</button>
      ${artists.map(a => `<button class="chip${state.artist === a ? ' active' : ''}" data-artist="${esc(a)}">${esc(a)} <span>${counts.get(a)}</span></button>`).join('')}
    </div>` : ''}
  </div>`;
}

function render() {
  renderSidebar();
  const m = $('#main');
  m.dataset.view = state.view;
  if (state.view === 'setlist') return renderSetlist();
  if (!state.songs.length) { m.innerHTML = emptyHTML(); state.visible = []; return; }
  let html = '';
  html += filterBarHTML() + `<section><div class="sec-head"><h2 id="resTitle"></h2><span class="muted" id="resCount"></span></div><div id="results"></div></section>`;
  m.innerHTML = html;
  const q = $('#q');
  q.addEventListener('input', () => { state.query = q.value; $('[data-clear]').classList.toggle('hidden', !q.value); renderResults(); });
  $('#sortSel').addEventListener('change', e => { state.sort = e.target.value; localStorage.setItem('sort', state.sort); renderResults(); });
  renderResults();
}
function renderResults() {
  const list = sorted(filtered());
  state.visible = list.map(s => s.id);
  const filteredOn = state.query.trim() || state.artist;
  $('#resTitle').textContent = state.artist || (state.query.trim() ? 'Zoekresultaten' : 'Al je orkestbanden');
  $('#resCount').textContent = plural(list.length, 'nummer', 'nummers');
  $('#results').innerHTML = list.length ? `<div class="grid">${list.map(s => cardHTML(s)).join('')}</div>`
    : `<p class="muted nothing">Niets gevonden${state.query.trim() ? ` voor “${esc(state.query)}”` : ''}. ${filteredOn ? '<button class="chip" data-reset>Filters wissen</button>' : ''}</p>`;
}

function renderSidebar() {
  $$('.nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === 'home' && state.view === 'home'));
  const lists = [...state.setlists].sort((a, b) => collator.compare(a.name, b.name));
  $('#setlists').innerHTML = lists.length ? lists.map(l => `
    <button class="sl-item${state.view === 'setlist' && state.setlistId === l.id ? ' active' : ''}" data-sl="${l.id}" title="${esc(l.name)}">
      ${slCover(l)}<span class="lbl sl-text"><span class="sl-name">${esc(l.name)}</span><span class="sl-sub">Setlist · ${plural(l.songIds.length, 'nummer', 'nummers')}</span></span>
    </button>`).join('')
    : `<p class="lbl side-text">Maak een setlist voor een optreden, bijvoorbeeld per locatie of datum. Tik op +.</p>`;
}

function renderSetlist() {
  const l = slById(state.setlistId);
  if (!l) { state.view = 'home'; return render(); }
  const songs = l.songIds.map(byId).filter(Boolean);
  state.visible = songs.map(s => s.id);
  const total = songs.reduce((a, s) => a + playLen(s), 0);
  const playingHere = state.queueSource === l.id && !audio.paused && state.visible.includes(state.currentId);
  $('#main').innerHTML = `
  <div class="pl-top" style="--h:${hue(l.id)}">
    <header class="pl-hero">
      <div class="pl-art">${slCover(l)}</div>
      <div class="pl-meta"><span class="eyebrow">Setlist</span><h1>${esc(l.name)}</h1>
        <p>${plural(songs.length, 'nummer', 'nummers')}${songs.length ? ' · ' + fmtLong(total) : ''}</p></div>
    </header>
    <div class="pl-actions">
      ${songs.length ? `<button class="big-play" data-slplay aria-label="Setlist afspelen">${ico(playingHere ? 'pause' : 'play')}</button>` : ''}
      <button class="chip lg" data-sladd>${ico('plus')} Nummers toevoegen</button>
      ${songs.length > 1 ? `<button class="chip lg${state.orderMode ? ' active' : ''}" data-slorder>${state.orderMode ? 'Klaar' : 'Volgorde aanpassen'}</button>` : ''}
      <span class="spacer"></span>
      <button class="icon-btn" data-slrename title="Naam wijzigen" aria-label="Naam wijzigen">${ico('edit')}</button>
      <button class="icon-btn" data-sldel title="Setlist verwijderen" aria-label="Setlist verwijderen">${ico('trash')}</button>
    </div>
  </div>
  <section>${songs.length
    ? `${state.orderMode ? '<p class="muted order-hint">Gebruik de pijltjes om nummers te verplaatsen, of het kruisje om een nummer uit de setlist te halen.</p>' : ''}
       <div class="grid${state.orderMode ? ' ordering' : ''}">${songs.map((s, i) => cardHTML(s, i)).join('')}</div>`
    : `<div class="empty"><h2>Deze setlist is nog leeg</h2><p>Voeg nummers toe uit je bibliotheek. De volgorde kun je daarna aanpassen.</p><button class="btn-green" data-sladd>Nummers toevoegen</button></div>`}
  </section>`;
}

function refreshMarks() {
  $$('#main [data-id]').forEach(el => {
    el.classList.toggle('selected', el.dataset.id === state.selectedId);
    el.classList.toggle('current', el.dataset.id === state.currentId);
  });
  $$('#main [data-play]').forEach(b => { b.innerHTML = ico(isPlaying(b.dataset.play) ? 'pause' : 'play'); });
  const bp = $('#main [data-slplay]');
  if (bp) bp.innerHTML = ico(state.queueSource === state.setlistId && !audio.paused && state.visible.includes(state.currentId) ? 'pause' : 'play');
}

/* ---------------- Setlists ---------------- */
function openSetlist(id) {
  state.view = 'setlist'; state.setlistId = id; state.orderMode = false;
  render(); $('#main').scrollTop = 0;
}
async function createSetlist(thenAddSong) {
  const d = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' });
  const name = prompt('Naam van de nieuwe setlist (bijv. locatie of datum):', `Optreden ${d}`);
  if (!name || !name.trim()) return null;
  const l = { id: uid(), name: name.trim(), songIds: thenAddSong ? [thenAddSong] : [], created: Date.now(), updated: Date.now() };
  await saveSetlist(l); state.setlists.push(l);
  return l;
}
async function renameSetlist() {
  const l = slById(state.setlistId); if (!l) return;
  const name = prompt('Nieuwe naam voor de setlist:', l.name);
  if (!name || !name.trim()) return;
  l.name = name.trim(); await saveSetlist(l); render();
}
async function deleteSetlist() {
  const l = slById(state.setlistId); if (!l) return;
  if (!confirm(`Setlist “${l.name}” verwijderen?\nDe nummers zelf blijven gewoon bewaard.`)) return;
  const t = db.transaction('setlists', 'readwrite'); t.objectStore('setlists').delete(l.id); await done(t);
  state.setlists = state.setlists.filter(x => x.id !== l.id);
  if (state.queueSource === l.id) state.queueSource = null;
  state.view = 'home'; render(); toast('Setlist verwijderd');
}
function syncQueue(l) { if (state.queueSource === l.id) state.queue = [...l.songIds]; }
async function moveInSetlist(idx, d) {
  const l = slById(state.setlistId); if (!l) return;
  const j = idx + d; if (j < 0 || j >= l.songIds.length) return;
  [l.songIds[idx], l.songIds[j]] = [l.songIds[j], l.songIds[idx]];
  await saveSetlist(l); syncQueue(l); renderSetlist();
}
async function removeFromSetlist(idx) {
  const l = slById(state.setlistId); if (!l) return;
  l.songIds.splice(idx, 1);
  await saveSetlist(l); syncQueue(l); render();
}
function playSetlist() {
  const l = slById(state.setlistId); if (!l || !state.visible.length) return;
  if (state.queueSource === l.id && state.visible.includes(state.currentId)) return playOrToggle(state.currentId);
  playSong(state.visible[0]);
}

/* Nummer aan een setlist toevoegen (vanuit het infopaneel) */
const slDlg = $('#slDlg');
function openAddToSetlist(songId) {
  slDlg.dataset.song = songId;
  const lists = [...state.setlists].sort((a, b) => collator.compare(a.name, b.name));
  $('#slList').innerHTML = lists.map(l => {
    const has = l.songIds.includes(songId);
    return `<button class="sl-pick${has ? ' has' : ''}" data-slpick="${l.id}"${has ? ' disabled' : ''}>${slCover(l)}<span>${esc(l.name)}</span><small>${has ? 'Staat er al in' : plural(l.songIds.length, 'nummer', 'nummers')}</small></button>`;
  }).join('') + `<button class="sl-pick new" data-slnew><span class="newic">${ico('plus')}</span><span>Nieuwe setlist…</span></button>`;
  slDlg.showModal();
}
slDlg.addEventListener('click', async e => {
  if (e.target === slDlg || e.target.closest('[data-close]')) return slDlg.close();
  const songId = slDlg.dataset.song, s = byId(songId); if (!s) return;
  const pick = e.target.closest('[data-slpick]');
  if (pick) {
    const l = slById(pick.dataset.slpick); l.songIds.push(songId);
    await saveSetlist(l); syncQueue(l); slDlg.close(); render(); renderPanel();
    toast(`Toegevoegd aan “${l.name}”`);
  } else if (e.target.closest('[data-slnew]')) {
    slDlg.close();
    const l = await createSetlist(songId);
    if (l) { render(); renderPanel(); toast(`Setlist “${l.name}” gemaakt`); }
  }
});

/* Meerdere nummers kiezen voor de open setlist */
const pickDlg = $('#pickDlg');
let pickSel = new Set();
function openPicker() {
  const l = slById(state.setlistId); if (!l) return;
  if (!state.songs.length) { toast('Voeg eerst nummers toe aan je bibliotheek'); return; }
  pickSel = new Set(); $('#pickQ').value = '';
  $('#pickTitle').textContent = `Toevoegen aan “${l.name}”`;
  renderPick(); pickDlg.showModal();
}
function renderPick() {
  const l = slById(state.setlistId); if (!l) return;
  const q = $('#pickQ').value.trim().toLowerCase();
  const list = sorted(state.songs, 'title').filter(s => !q || `${s.title} ${s.artist}`.toLowerCase().includes(q));
  $('#pickList').innerHTML = list.length ? list.map(s => {
    const has = l.songIds.includes(s.id), on = pickSel.has(s.id);
    return `<button class="pick-item${on ? ' on' : ''}${has ? ' has' : ''}" data-pid="${s.id}"${has ? ' disabled' : ''}>
      ${coverHTML(s, 'sm')}<span class="pi-text"><b>${esc(s.title)}</b><small>${esc(s.artist || '')}${has ? ' · staat al in setlist' : ''}</small></span>
      <span class="check">${has || on ? '✓' : ''}</span></button>`;
  }).join('') : '<p class="muted" style="padding:16px">Niets gevonden.</p>';
  $('#pickOk').textContent = pickSel.size ? `Toevoegen (${pickSel.size})` : 'Toevoegen';
}
$('#pickQ').addEventListener('input', renderPick);
$('#pickList').addEventListener('click', e => {
  const b = e.target.closest('[data-pid]'); if (!b || b.disabled) return;
  const id = b.dataset.pid; pickSel.has(id) ? pickSel.delete(id) : pickSel.add(id); renderPick();
});
$('#pickAll').onclick = () => {
  const l = slById(state.setlistId);
  $$('#pickList [data-pid]').forEach(b => { if (!l.songIds.includes(b.dataset.pid)) pickSel.add(b.dataset.pid); });
  renderPick();
};
$('#pickCancel').onclick = () => pickDlg.close();
$('#pickOk').onclick = async () => {
  const l = slById(state.setlistId);
  if (l && pickSel.size) { l.songIds.push(...pickSel); await saveSetlist(l); syncQueue(l); toast(`${plural(pickSel.size, 'nummer', 'nummers')} toegevoegd`); }
  pickDlg.close(); render();
};

/* ---------------- Info-paneel ---------------- */
function showInfo(id) { state.selectedId = id; renderPanel(); refreshMarks(); }
function closeInfo() { state.selectedId = null; renderPanel(); refreshMarks(); }
function renderPanel() {
  const s = byId(state.selectedId);
  document.body.classList.toggle('panel-open', !!s);
  const p = $('#panel');
  if (!s) { p.innerHTML = ''; return; }
  const playing = isPlaying(s.id);
  const { st, en } = span(s);
  const trimmed = (s.trimStart || 0) > 0 || (s.trimEnd || 0) > 0;
  const inLists = state.setlists.filter(l => l.songIds.includes(s.id));
  const endTxt = s.endAction ? END_LABEL[s.endAction] : `Standaard (${state.endDefault === 'next' ? 'door naar volgende' : 'stoppen'})`;
  p.innerHTML = `
    <div class="panel-top"><span>Info</span><button class="icon-btn" data-act="close" aria-label="Sluiten">${ico('close')}</button></div>
    <div class="panel-cover">${coverHTML(s)}</div>
    <h2 class="panel-title">${esc(s.title)}</h2>
    <p class="muted">${COLORS[s.color] ? `<i class="tag-dot" style="--tag:${COLORS[s.color][1]}"></i>` : ''}${esc(s.artist || 'Onbekende artiest')}</p>
    <div class="panel-actions">
      <button class="btn-play" data-act="play">${ico(playing ? 'pause' : 'play')}<span>${playing ? 'Pauze' : 'Afspelen'}</span></button>
      <button class="icon-btn" data-act="addsl" aria-label="Aan setlist toevoegen" title="Aan setlist toevoegen">${ico('listadd')}</button>
      <button class="icon-btn" data-act="edit" aria-label="Bewerken" title="Bewerken">${ico('edit')}</button>
    </div>
    <p class="hint">Tip: dubbeltik op een kaart om direct af te spelen.</p>
    <div class="facts">
      <div${s.pitch ? ' class="wide"' : ''}><span>Toonsoort</span><b>${s.pitch ? `${esc(transposeKey(s.key, s.pitch) || s.key || '')} ${esc(pitchLabel(s.pitch))}${s.key && transposeKey(s.key, s.pitch) ? ` (origineel ${esc(s.key)})` : ''}` : esc(s.key) || '–'}</b></div>
      <div><span>Tempo</span><b>${s.tempo ? esc(s.tempo) + ' bpm' : '–'}</b></div>
      <div><span>Speelduur</span><b>${fmt(playLen(s))}</b></div>
      <div><span>Snelheid</span><b>${Math.round((s.speed || 1) * 100)}%</b></div>
      <div class="wide"><span>Na afloop</span><b>${esc(endTxt)}${s.nextDelay && (s.endAction || state.endDefault) === 'next' ? ` · ${s.nextDelay} s pauze` : ''}</b></div>
      ${trimmed ? `<div class="wide"><span>Ingekort</span><b>${fmt(st)} – ${fmt(en)}</b></div>` : ''}
    </div>
    ${s.notes ? `<div class="notes"><h3>Notities</h3><p>${esc(s.notes).replace(/\n/g, '<br>')}</p></div>` : ''}
    <div class="notes"><h3>Setlists</h3>${inLists.length
      ? `<div class="panel-tags">${inLists.map(l => `<button class="chip" data-act="opensl" data-slid="${l.id}">${esc(l.name)}</button>`).join('')}</div>`
      : '<p class="muted">Staat nog in geen enkele setlist.</p>'}
      ${state.view === 'setlist' && slById(state.setlistId)?.songIds.includes(s.id) ? '<button class="btn-outline full" data-act="unlist">Uit deze setlist halen</button>' : ''}
    </div>
    <div class="notes"><h3>Songtekst</h3><p class="muted">${lyricsSummary(s)}</p>
      <div class="panel-tags" style="margin-top:10px"><button class="chip" data-act="lyredit">${ico('edit')} ${hasLyrics(s) ? 'Bewerken' : 'Toevoegen'}</button>
      ${hasLyrics(s) ? `<button class="chip" data-act="lyrshow">${ico('mic')} Meezingscherm</button>` : ''}</div></div>
    <p class="muted small">Bestand: ${esc(s.fileName)}<br>Toegevoegd: ${new Date(s.added).toLocaleDateString('nl-NL')} · ${s.plays || 0}× gespeeld</p>
    <button class="btn-delete" data-act="delete">${ico('trash')}<span>Nummer verwijderen</span></button>`;
}
$('#panel').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const s = byId(state.selectedId); if (!s) return;
  const act = b.dataset.act;
  if (act === 'close') closeInfo();
  else if (act === 'play') playOrToggle(s.id);
  else if (act === 'edit') openEdit(s);
  else if (act === 'addsl') openAddToSetlist(s.id);
  else if (act === 'opensl') openSetlist(b.dataset.slid);
  else if (act === 'unlist') { const i = slById(state.setlistId).songIds.indexOf(s.id); if (i >= 0) { await removeFromSetlist(i); renderPanel(); } }
  else if (act === 'lyredit') openLyrEditor(s);
  else if (act === 'lyrshow') { state.selectedId = s.id; openLyrics(false); }
  else if (act === 'delete') deleteSong(s);
});
async function deleteSong(s) {
  if (!confirm(`“${s.title}” definitief verwijderen van deze tablet?\nHet nummer verdwijnt ook uit alle setlists.`)) return false;
  if (state.currentId === s.id) stop();
  await removeSongFromDB(s.id);
  state.songs = state.songs.filter(x => x.id !== s.id);
  state.queue = state.queue.filter(x => x !== s.id);
  if (state.selectedId === s.id) state.selectedId = null;
  render(); renderPanel(); updateStorage();
  toast('Nummer verwijderd');
  return true;
}

/* ---------------- Tikken: 1× = info, 2× = afspelen ---------------- */
let lastTap = { id: null, t: 0 };
$('#main').addEventListener('click', e => {
  const t = e.target;
  const pb = t.closest('[data-play]');
  if (pb) { e.stopPropagation(); lastTap = { id: null, t: 0 }; playOrToggle(pb.dataset.play); return; }
  const mv = t.closest('[data-mv]'); if (mv) { moveInSetlist(+mv.dataset.idx, +mv.dataset.mv); return; }
  const rm = t.closest('[data-rm]'); if (rm) { removeFromSetlist(+rm.dataset.rm); return; }
  if (t.closest('[data-slplay]')) return playSetlist();
  if (t.closest('[data-sladd]')) return openPicker();
  if (t.closest('[data-slorder]')) { state.orderMode = !state.orderMode; renderSetlist(); return; }
  if (t.closest('[data-slrename]')) return renameSetlist();
  if (t.closest('[data-sldel]')) return deleteSetlist();
  const fld = t.closest('[data-field]');
  if (fld) { state.field = fld.dataset.field; render(); if (state.query) $('#q').focus(); return; }
  const art = t.closest('[data-artist]');
  if (art) { state.artist = art.dataset.artist; render(); return; }
  if (t.closest('[data-clear]')) { state.query = ''; render(); $('#q').focus(); return; }
  if (t.closest('[data-reset]')) { state.query = ''; state.artist = ''; render(); return; }
  if (t.closest('[data-action=add]')) { $('#fileInput').click(); return; }
  const el = t.closest('[data-id]'); if (!el || state.orderMode) return;
  const id = el.dataset.id, now = performance.now();
  if (lastTap.id === id && now - lastTap.t < 450) { lastTap = { id: null, t: 0 }; playOrToggle(id); }
  else { lastTap = { id, t: now }; showInfo(id); }
});
$('#setlists').addEventListener('click', e => { const b = e.target.closest('[data-sl]'); if (b) openSetlist(b.dataset.sl); });
$('#newSetlistBtn').onclick = async () => {
  const l = await createSetlist();
  if (l) { openSetlist(l.id); if (state.songs.length) openPicker(); }
};

/* ---------------- Afspelen ---------------- */
function applySpeed(s) {
  const r = s.speed || 1;
  audio.preservesPitch = true;
  audio.defaultPlaybackRate = r; audio.playbackRate = r;
}
async function playSong(id, fromQueue = false, opts = {}) {
  cancelPending();
  const s = byId(id); if (!s) return;
  const blob = await sourceBlob(s);
  if (!blob) { toast('Audiobestand niet gevonden'); return; }
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(blob);
  audio.src = currentUrl;
  state.currentId = id;
  audio.currentTime = span(s).st;
  applySpeed(s);
  if (!fromQueue || !state.queue.includes(id)) {
    state.queue = state.visible.includes(id) ? [...state.visible] : [id];
    state.queueSource = state.view === 'setlist' && state.visible.includes(id) ? state.setlistId : null;
  }
  if (opts.noPlay) { audio.pause(); setMediaSession(s); updatePlayer(); return; }
  try { await audio.play(); } catch (err) { console.warn(err); }
  s.plays = (s.plays || 0) + 1; s.lastPlayed = Date.now();
  saveSong(s);
  setMediaSession(s);
  updatePlayer();
  if (lvOpen) { if (!hasLyrics(s) && lvAuto) closeLyrics(); else renderLyrics(); }
  else if (LS.auto && hasLyrics(s)) openLyrics(true);
}
function playOrToggle(id) {
  if (id === state.currentId && audio.src) {
    cancelPending();
    if (audio.paused) { const s = cur(), { st, en } = span(s); if (audio.currentTime >= en - 0.1) audio.currentTime = st; audio.play(); }
    else audio.pause();
  } else playSong(id);
}
function stop() {
  cancelPending();
  audio.pause(); audio.removeAttribute('src'); audio.load();
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = null; state.currentId = null; updatePlayer();
}
const nextInQueue = () => { const q = state.queue, i = q.indexOf(state.currentId); return i >= 0 ? q[i + 1] || null : null; };
function step(d) {
  const q = state.queue, i = q.indexOf(state.currentId), j = i + d;
  if (i < 0 || j < 0 || j >= q.length) return false;
  playSong(q[j], true); return true;
}
function prev() {
  cancelPending();
  const s = cur(); if (!s) return;
  const { st } = span(s);
  if (audio.currentTime - st > 3 || !step(-1)) audio.currentTime = st;
}

/* Einde van een nummer: volgens instelling van het nummer of de standaard */
let ending = false;
function trackEnded() {
  if (ending) return;
  const s = cur(); if (!s) return;
  ending = true; setTimeout(() => { ending = false; }, 300);
  const { st } = span(s);
  const action = state.repeat ? 'repeat' : (s.endAction || state.endDefault);
  if (action === 'repeat') { audio.currentTime = st; audio.play(); return; }
  audio.pause(); audio.currentTime = st;
  if (action === 'next') {
    const nid = nextInQueue();
    if (!nid) { updatePlayer(); return; }
    if (s.nextDelay > 0) scheduleNext(nid, s.nextDelay); else playSong(nid, true);
  } else updatePlayer();
}
let pending = null;
function scheduleNext(id, delay) {
  pending = { id, left: delay, iv: setInterval(() => {
    pending.left--;
    if (pending.left <= 0) { const nid = pending.id; cancelPending(true); playSong(nid, true); }
    else updatePlayer();
  }, 1000) };
  updatePlayer();
}
function cancelPending(silent) {
  if (!pending) return;
  clearInterval(pending.iv); pending = null;
  if (!silent) updatePlayer();
}

function updatePlayer() {
  const s = cur();
  $('#npTitle').textContent = s ? s.title : 'Niets aan het spelen';
  $('#npArtist').textContent = pending ? `Volgende over ${pending.left} s: ${byId(pending.id)?.title || ''}`
    : s ? (s.artist || 'Onbekende artiest') : 'Dubbeltik op een nummer om te starten';
  $('#npArtist').classList.toggle('counting', !!pending);
  $('#npCover').innerHTML = s ? coverHTML(s) : '';
  $('#playBtn').innerHTML = ico(audio.paused ? 'play' : 'pause');
  $('#autoBtn').classList.toggle('on', state.endDefault === 'next');
  $('#repeatBtn').classList.toggle('on', state.repeat);
  $('#lyrBtn').classList.toggle('on', lvOpen);
  if (!s) { seek.max = 0; seek.value = 0; setFill(seek); $('#tCur').textContent = $('#tDur').textContent = '0:00'; }
  else updateSeek();
  refreshMarks(); renderPanel();
}

const seek = $('#seek'), vol = $('#vol');
let seeking = false;
function setFill(r) { const max = +r.max || 1, min = +r.min || 0; r.style.setProperty('--p', (Math.min(Math.max((+r.value - min) / (max - min || 1), 0), 1) * 100) + '%'); }
function updateSeek() {
  const s = cur(); if (!s) return;
  const { st, en } = span(s);
  seek.max = Math.max(0, en - st);
  $('#tDur').textContent = fmt(en - st);
  if (!seeking) { seek.value = Math.max(0, audio.currentTime - st); $('#tCur').textContent = fmt(audio.currentTime - st); setFill(seek); }
}
seek.addEventListener('input', () => { seeking = true; $('#tCur').textContent = fmt(+seek.value); setFill(seek); });
seek.addEventListener('change', () => { const s = cur(); if (s && audio.src) audio.currentTime = span(s).st + +seek.value; seeking = false; });
vol.addEventListener('input', () => { audio.volume = +vol.value; setFill(vol); localStorage.setItem('vol', vol.value); });

audio.addEventListener('loadedmetadata', () => {
  const s = cur(); if (!s) return;
  if (isFinite(audio.duration) && Math.abs((s.duration || 0) - audio.duration) > 0.5) { s.duration = audio.duration; saveSong(s); }
  const { st } = span(s);
  if (audio.currentTime < st - 0.2) audio.currentTime = st;
  applySpeed(s); updateSeek();
});
function checkTrimEnd() {
  const s = cur(); if (!s || audio.paused || !s.trimEnd) return;
  if (audio.currentTime >= span(s).en - 0.02) trackEnded();
}
audio.addEventListener('timeupdate', () => {
  checkTrimEnd(); updateSeek();
  // Hier komt later de meezingtekst-synchronisatie (song.lyrics) aan te hangen.
});
audio.addEventListener('play', () => { updatePlayer(); keepAwake(true); });
audio.addEventListener('pause', () => { updatePlayer(); keepAwake(false); });
audio.addEventListener('ended', trackEnded);

$('#playBtn').onclick = () => {
  if (pending) { const nid = pending.id; cancelPending(true); playSong(nid, true); return; }
  if (state.currentId) playOrToggle(state.currentId);
  else if (state.visible.length) playSong(state.visible[0]);
};
$('#prevBtn').onclick = prev;
$('#nextBtn').onclick = () => { if (pending) { const nid = pending.id; cancelPending(true); playSong(nid, true); } else step(1); };
function setEndDefault(v) {
  state.endDefault = v; localStorage.setItem('endDefault', v);
  $$('#endDefSeg [data-endd]').forEach(b => b.classList.toggle('active', b.dataset.endd === v));
  updatePlayer();
}
$('#autoBtn').onclick = () => {
  setEndDefault(state.endDefault === 'next' ? 'stop' : 'next');
  toast(state.endDefault === 'next' ? 'Automatisch doorspelen: aan' : 'Automatisch doorspelen: uit (stopt na elk nummer)');
};
$('#repeatBtn').onclick = () => {
  state.repeat = !state.repeat;
  toast(state.repeat ? 'Herhalen: aan' : 'Herhalen: uit'); updatePlayer();
};

/* Scherm aan houden tijdens het spelen */
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* niet ondersteund */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !audio.paused) keepAwake(true); });

/* Bediening via vergrendelscherm / bluetooth */
function setMediaSession(s) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: s.title, artist: s.artist || 'Orkestband', album: 'Orkestbanden',
    artwork: s.cover ? [{ src: s.cover, sizes: '500x500', type: 'image/jpeg' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
  });
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const h = (a, f) => { try { ms.setActionHandler(a, f); } catch { } };
  h('play', () => $('#playBtn').click()); h('pause', () => audio.pause());
  h('previoustrack', prev); h('nexttrack', () => $('#nextBtn').click());
  h('seekto', d => { audio.currentTime = d.seekTime; });
}

/* ---------------- Albumhoes: uit het bestand zelf, anders online ---------------- */
const be32 = (u, p) => ((u[p] << 24) | (u[p + 1] << 16) | (u[p + 2] << 8) | u[p + 3]) >>> 0;
const syncsafe = (u, p) => (u[p] << 21) | (u[p + 1] << 14) | (u[p + 2] << 7) | u[p + 3];
const ascii = (u, a, b) => String.fromCharCode(...u.subarray(a, b));
const deUnsync = u => { const o = new Uint8Array(u.length); let j = 0; for (let i = 0; i < u.length; i++) { o[j++] = u[i]; if (u[i] === 0xFF && u[i + 1] === 0x00) i++; } return o.subarray(0, j); };
const imgMime = m => { m = (m || '').toLowerCase(); if (m.includes('/')) return m; return m.includes('png') ? 'image/png' : 'image/jpeg'; };

async function embeddedCover(file) {
  try {
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (ascii(head, 0, 3) === 'ID3') return await id3Cover(file);
    if (ascii(head, 4, 8) === 'ftyp') return await mp4Cover(file);
    if (ascii(head, 0, 4) === 'fLaC') return await flacCover(file);
  } catch (err) { console.warn('Hoes uit bestand lezen mislukt', err); }
  return null;
}
async function id3Cover(file) { // MP3 (ID3v2.2 / 2.3 / 2.4)
  const h = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  const ver = h[3], flags = h[5], size = syncsafe(h, 6);
  let buf = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer());
  if (flags & 0x80 && ver < 4) buf = deUnsync(buf);
  let p = 0;
  if (flags & 0x40 && ver > 2) p += ver === 4 ? syncsafe(buf, 0) : be32(buf, 0) + 4;
  const v2 = ver === 2, hl = v2 ? 6 : 10;
  while (p + hl <= buf.length) {
    const id = ascii(buf, p, p + (v2 ? 3 : 4));
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
    const fsz = v2 ? (buf[p + 3] << 16) | (buf[p + 4] << 8) | buf[p + 5] : ver === 4 ? syncsafe(buf, p + 4) : be32(buf, p + 4);
    let d = buf.subarray(p + hl, p + hl + fsz);
    const fflags = v2 ? 0 : buf[p + 9];
    p += hl + fsz;
    if (id !== 'APIC' && id !== 'PIC') continue;
    if (ver === 4) { if (fflags & 0x01) d = d.subarray(4); if ((fflags & 0x02) || (flags & 0x80)) d = deUnsync(d); }
    const enc = d[0]; let i = 1, mime;
    if (v2) { mime = ascii(d, 1, 4); i = 4; }
    else { mime = ''; while (i < d.length && d[i] !== 0) mime += String.fromCharCode(d[i++]); i++; }
    i++; // soort afbeelding
    if (enc === 1 || enc === 2) { while (i + 1 < d.length && !(d[i] === 0 && d[i + 1] === 0)) i += 2; i += 2; }
    else { while (i < d.length && d[i] !== 0) i++; i++; }
    if (mime === '-->' || i >= d.length) continue;
    return new Blob([d.subarray(i)], { type: imgMime(mime) });
  }
  return null;
}
async function mp4Cover(file) { // M4A / AAC
  let off = 0, moov = null;
  while (off + 8 <= file.size) {
    const dv = new DataView(await file.slice(off, off + 16).arrayBuffer());
    let size = dv.getUint32(0), hl = 8;
    const type = String.fromCharCode(dv.getUint8(4), dv.getUint8(5), dv.getUint8(6), dv.getUint8(7));
    if (size === 1) { size = Number(dv.getBigUint64(8)); hl = 16; } else if (size === 0) size = file.size - off;
    if (size < 8) break;
    if (type === 'moov') { moov = new Uint8Array(await file.slice(off + hl, off + size).arrayBuffer()); break; }
    off += size;
  }
  if (!moov) return null;
  const find = (b, path) => {
    let p = 0;
    while (p + 8 <= b.length) {
      const size = be32(b, p), type = ascii(b, p + 4, p + 8);
      if (size < 8) break;
      if (type === path[0]) {
        let inner = b.subarray(p + 8, p + size);
        if (type === 'meta') inner = inner.subarray(4);
        return path.length === 1 ? inner : find(inner, path.slice(1));
      }
      p += size;
    }
    return null;
  };
  const data = find(moov, ['udta', 'meta', 'ilst', 'covr', 'data']);
  if (!data || data.length <= 8) return null;
  return new Blob([data.subarray(8)], { type: (be32(data, 0) & 0xffffff) === 14 ? 'image/png' : 'image/jpeg' });
}
async function flacCover(file) { // FLAC
  let off = 4;
  for (let n = 0; n < 64 && off + 4 <= file.size; n++) {
    const h = new Uint8Array(await file.slice(off, off + 4).arrayBuffer());
    const last = h[0] & 0x80, type = h[0] & 0x7f, len = (h[1] << 16) | (h[2] << 8) | h[3];
    if (type === 6) {
      const b = new Uint8Array(await file.slice(off + 4, off + 4 + len).arrayBuffer());
      let p = 4; const ml = be32(b, p); p += 4;
      const mime = ascii(b, p, p + ml); p += ml;
      const dl = be32(b, p); p += 4 + dl + 16;
      const il = be32(b, p); p += 4;
      return new Blob([b.subarray(p, p + il)], { type: imgMime(mime) });
    }
    off += 4 + len;
    if (last) break;
  }
  return null;
}

/* Online zoeken via de iTunes Search API (gratis, geen account nodig). Alleen artiest + titel worden verstuurd. */
function coverSearchTerm(s) {
  return `${s.artist || ''} ${s.title || ''}`
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\b(karaoke|instrumental|instrumentaal|backing ?track|playback|orkestband|minus ?one|met koor|zonder koor|zonder zang|versie|version|remastered|demo)\b/gi, ' ')
    .replace(/[_\-–]+/g, ' ').replace(/\s+/g, ' ').trim();
}
const normTxt = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function scoreHit(h, s) {
  const t = normTxt(coverSearchTerm({ title: s.title })), a = normTxt(s.artist);
  const ht = normTxt(h.trackName), ha = normTxt(h.artistName);
  const sim = (x, y) => !x || !y ? 0 : x === y ? 3 : (x.includes(y) || y.includes(x)) ? 2 : 0;
  let sc = Math.max(sim(ht, t) + sim(ha, a), sim(ht, a) + sim(ha, t)); // ook als artiest en titel omgedraaid staan
  if (!a && ha && t.includes(ha.split(' ').pop())) sc += 2;            // artiest staat in de titel
  if (/\b(live|karaoke|instrumental|remix|medley)\b/i.test(h.trackName + ' ' + (h.collectionName || ''))) sc -= 1;
  return sc;
}
async function itunesSearch(term) {
  const url = `https://itunes.apple.com/search?media=music&entity=song&limit=10&country=NL&term=${encodeURIComponent(term)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(url);
    if (r.ok) return (await r.json()).results || [];
    if (r.status !== 403 && r.status !== 429) return [];
    await new Promise(res => setTimeout(res, 3000 * (attempt + 1))); // te veel verzoeken achter elkaar: even wachten
  }
  return [];
}
async function onlineCover(s) {
  const term = coverSearchTerm(s);
  if (!term || !navigator.onLine) return '';
  const hits = (await itunesSearch(term)).filter(h => h.artworkUrl100);
  if (!hits.length) return '';
  let best = hits[0], bestSc = -99;
  hits.forEach(h => { const sc = scoreHit(h, s); if (sc > bestSc) { bestSc = sc; best = h; } });
  const url = best.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
  try { const ir = await fetch(url); if (ir.ok) return await resizeImage(await ir.blob()); } catch { }
  return url;
}
async function autoCover(s, file) {
  const emb = file && await embeddedCover(file);
  if (emb) { try { return await resizeImage(emb); } catch { } }
  try { return await onlineCover(s); } catch (err) { console.warn('Online hoes zoeken mislukt', err); return ''; }
}
let autoCoverRunning = false;
async function autoFillCovers() {
  if (autoCoverRunning || !navigator.onLine) return;
  autoCoverRunning = true;
  try {
    for (const s of state.songs.filter(x => !x.cover && !x.coverTried)) {
      if (!byId(s.id) || s.cover) continue;
      const c = await autoCover(s, await getAudio(s.id));
      s.coverTried = true; if (c) s.cover = c;
      await saveSong(s);
      if (c) { render(); renderPanel(); if (s.id === state.currentId) updatePlayer(); }
      await new Promise(r => setTimeout(r, 1200));
    }
  } catch (err) { console.warn(err); } finally { autoCoverRunning = false; }
}
async function findMissingCovers() {
  const stEl = $('#coverStatus'), list = state.songs.filter(s => !s.cover);
  if (!list.length) { stEl.textContent = 'Alle nummers hebben al een hoes.'; return; }
  let found = 0;
  for (const [i, s] of list.entries()) {
    stEl.textContent = `Hoesjes zoeken… ${i + 1} van ${list.length}`;
    const c = await autoCover(s, await getAudio(s.id));
    if (c) { s.cover = c; await saveSong(s); found++; }
  }
  stEl.textContent = `Klaar: ${found} van ${list.length} hoesjes gevonden.${found < list.length ? ' Voor de rest kun je zelf een afbeelding kiezen bij Bewerken.' : ''}`;
  render(); renderPanel(); updatePlayer();
}

/* ---------------- Toonsoort verschuiven (zonder tempo-verandering) ----------------
   Eenmalig per nummer: decoderen → tijdrekken (WSOLA) → herbemonsteren → WAV.
   Het resultaat wordt in IndexedDB ('pitched') bewaard zodat het op het podium direct klaarstaat. */
const PITCH_WORKER = `
self.onmessage = e => {
  const { channels, ratio, sampleRate } = e.data;
  const n = channels[0].length, C = channels.length;
  const mono = new Float32Array(n);
  for (const ch of channels) for (let i = 0; i < n; i++) mono[i] += ch[i] / C;
  const N = sampleRate > 30000 ? 2048 : 1024, Hs = N / 2, Ha = Hs / ratio, tol = Math.round(N * 0.2);
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const outLen = Math.ceil(n * ratio) + 2 * N;
  const outs = channels.map(() => new Float32Array(outLen));
  const frames = Math.max(1, Math.floor(n / Ha));
  let pos = 0, k = 0;
  while (pos + N < n && k * Hs + N < outLen) {
    const o = k * Hs;
    for (let c = 0; c < C; c++) { const src = channels[c], dst = outs[c]; for (let i = 0; i < N; i++) dst[o + i] += src[pos + i] * win[i]; }
    const target = pos + Hs;
    const base = Math.round((k + 1) * Ha);
    if (target + N >= n || base + N >= n) break;
    const lo = Math.max(-tol, -base), hi = Math.min(tol, n - N - 1 - base);
    let best = 0, bestV = -Infinity;
    for (let d = lo; d <= hi; d += 4) {
      let s = 0; const b = base + d;
      for (let i = 0; i < N; i += 8) s += mono[b + i] * mono[target + i];
      if (s > bestV) { bestV = s; best = d; }
    }
    let fine = best, fineV = -Infinity;
    for (let d = Math.max(lo, best - 3); d <= Math.min(hi, best + 3); d++) {
      let s = 0; const b = base + d;
      for (let i = 0; i < N; i += 2) s += mono[b + i] * mono[target + i];
      if (s > fineV) { fineV = s; fine = d; }
    }
    pos = base + fine; k++;
    if (k % 300 === 0) self.postMessage({ progress: 0.9 * k / frames });
  }
  // herbemonsteren: ratio sneller afspelen → toonhoogte omhoog, lengte weer gelijk aan het origineel
  const res = outs.map(s => {
    const r = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i * ratio, j = Math.floor(x), f = x - j;
      const y0 = s[j - 1] || 0, y1 = s[j] || 0, y2 = s[j + 1] || 0, y3 = s[j + 2] || 0;
      r[i] = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
    }
    return r;
  });
  self.postMessage({ progress: 0.95 });
  const bytes = n * C * 2, buf = new ArrayBuffer(44 + bytes), v = new DataView(buf);
  const str = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true); v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * C * 2, true); v.setUint16(32, C * 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, bytes, true);
  const pcm = new Int16Array(buf, 44);
  for (let i = 0, p = 0; i < n; i++) for (let c = 0; c < C; c++) {
    let s = res[c][i]; s = s < -1 ? -1 : s > 1 ? 1 : s;
    pcm[p++] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  self.postMessage({ wav: buf }, [buf]);
};`;
let pitchWorkerUrl = null;
const pitchJobs = new Map();
async function pitchProcess(blob, semis, onProgress) {
  const ctx = new OfflineAudioContext(1, 1, 44100);
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  const channels = [];
  for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) channels.push(buf.getChannelData(c).slice());
  if (!pitchWorkerUrl) pitchWorkerUrl = URL.createObjectURL(new Blob([PITCH_WORKER], { type: 'text/javascript' }));
  return new Promise((res, rej) => {
    const w = new Worker(pitchWorkerUrl);
    w.onmessage = e => {
      if (e.data.progress != null) onProgress?.(e.data.progress);
      else if (e.data.wav) { w.terminate(); res(new Blob([e.data.wav], { type: 'audio/wav' })); }
    };
    w.onerror = e => { w.terminate(); rej(new Error(e.message || 'verwerking mislukt')); };
    w.postMessage({ channels, ratio: Math.pow(2, semis / 12), sampleRate: buf.sampleRate }, channels.map(c => c.buffer));
  });
}
async function getPitched(s, onProgress) {
  const rec = await req(db.transaction('pitched').objectStore('pitched').get(s.id));
  if (rec && rec.semis === s.pitch) return rec.blob;
  const key = s.id + ':' + s.pitch;
  if (!pitchJobs.has(key)) {
    const semis = s.pitch;
    pitchJobs.set(key, (async () => {
      const blob = await pitchProcess(await getAudio(s.id), semis, onProgress);
      if (byId(s.id)?.pitch === semis) { const t = db.transaction('pitched', 'readwrite'); t.objectStore('pitched').put({ semis, blob }, s.id); await done(t); }
      return blob;
    })().finally(() => pitchJobs.delete(key)));
  }
  return pitchJobs.get(key);
}
async function dropPitched(id) { const t = db.transaction('pitched', 'readwrite'); t.objectStore('pitched').delete(id); await done(t); }
const pitchToast = s => p => toast(`Toonsoort van “${s.title}” aanpassen… ${Math.round(p * 100)}%`, true);
/* Welke audio speelt er: origineel of de verschoven versie */
async function sourceBlob(s) {
  if (!s.pitch) return getAudio(s.id);
  try { const b = await getPitched(s, pitchToast(s)); toast('Toonsoort aangepast'); return b; }
  catch (err) { console.error(err); toast('Toonsoort aanpassen mislukt, het origineel wordt gespeeld'); return getAudio(s.id); }
}
async function reloadCurrent() {
  const s = cur(); if (!s) return;
  const t = audio.currentTime, playing = !audio.paused;
  const blob = await sourceBlob(s);
  if (cur() !== s || !blob) return;
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(blob);
  audio.src = currentUrl; audio.currentTime = t; applySpeed(s);
  if (playing) { try { await audio.play(); } catch { } }
}

/* Toonsoort- en akkoordnamen meeverschuiven */
const NOTES_S = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTES_F = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
function transNote(root, acc, semis, flat) {
  let i = NOTE_IDX[root.toUpperCase()]; if (i == null) return root + (acc || '');
  if (acc === '#' || acc === 'is') i++; else if (acc === 'b' || acc === 'es' || acc === 's') i--;
  return (flat ? NOTES_F : NOTES_S)[((i + semis) % 12 + 12) % 12];
}
function transposeChord(ch, semis) {
  if (!semis) return ch;
  return ch.replace(/^([A-G])(#|b)?/, (m, r, a) => transNote(r, a, semis, a === 'b'))
           .replace(/\/([A-G])(#|b)?/, (m, r, a) => '/' + transNote(r, a, semis, a === 'b'));
}
function transposeKey(key, semis) {
  const m = String(key || '').trim().match(/^([A-Ha-h])(is|es|#|b|s)?(.*)$/);
  if (!m || !semis || !/^(m|min|maj)?(\s.*)?$/i.test(m[3])) return '';
  const n = transNote(m[1], m[2], semis, ['b', 'es', 's'].includes(m[2]));
  return (m[1] === m[1].toLowerCase() ? n.toLowerCase() : n) + m[3];
}
const pitchLabel = p => p ? `${p > 0 ? '+' : '−'}${Math.abs(p)} halve ${Math.abs(p) === 1 ? 'toon' : 'tonen'}` : 'Origineel';

/* ---------------- Importeren ---------------- */
const MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac' };
const mimeFor = name => MIME[(name.split('.').pop() || '').toLowerCase()] || 'audio/mpeg';
const GENERIC_PART = /^(orkestband(en)?|orkest|karaoke|playback|play-back|instrumental|instrumentaal|backing ?track|minus ?one|mp3|track)$/i;
/* Eerder verkeerd ingelezen: artiest "Orkestband" en titel "Artiest - Titel" → rechtzetten */
async function fixGenericArtists() {
  for (const s of state.songs) {
    if (!GENERIC_PART.test((s.artist || '').trim())) continue;
    const p = parseName(s.title + '.x');
    if (!p.artist) continue;
    s.artist = p.artist; s.title = p.title; await saveSong(s);
  }
}
function parseName(name) {
  let base = name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  base = base.replace(/^\d{1,3}\s*[-.)]\s*/, '');
  const parts = base.split(/\s+[-–—]\s+/).filter(p => p.trim() && !GENERIC_PART.test(p.trim()));
  if (parts.length === 1) return { artist: '', title: parts[0].trim() };
  if (parts.length >= 2) return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  return { artist: '', title: base };
}
function probeDuration(file) {
  return new Promise(res => {
    const a = document.createElement('audio'), u = URL.createObjectURL(file);
    let fin = false;
    const end = d => { if (fin) return; fin = true; URL.revokeObjectURL(u); res(isFinite(d) ? d : 0); };
    a.preload = 'metadata';
    a.onloadedmetadata = () => end(a.duration);
    a.onerror = () => end(0);
    setTimeout(() => end(0), 8000);
    a.src = u;
  });
}
async function importFiles(files) {
  const list = [...files].filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus)$/i.test(f.name));
  if (!list.length) { toast('Geen audiobestanden gevonden'); return; }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => { });
  let ok = 0;
  for (const [i, f] of list.entries()) {
    toast(`Toevoegen ${i + 1} van ${list.length}…`, true);
    try {
      const { title, artist } = parseName(f.name);
      const song = norm({
        id: uid(), title, artist, duration: await probeDuration(f),
        fileName: f.name, mime: f.type || mimeFor(f.name), added: Date.now(),
      });
      toast(`Toevoegen ${i + 1} van ${list.length}: hoes zoeken…`, true);
      song.cover = await autoCover(song, f);
      song.coverTried = true;
      const t = db.transaction(['songs', 'audio'], 'readwrite');
      t.objectStore('audio').put(f, song.id);
      t.objectStore('songs').put(song);
      await done(t);
      state.songs.push(song); ok++;
    } catch (err) {
      console.error(err);
      toast(`Kon “${f.name}” niet opslaan (${err?.name === 'QuotaExceededError' ? 'opslag vol' : 'fout'})`);
      await new Promise(r => setTimeout(r, 1800));
    }
  }
  render(); updateStorage();
  toast(`${plural(ok, 'nummer', 'nummers')} toegevoegd`);
}
$('#addBtn').onclick = () => $('#fileInput').click();
$('#fileInput').addEventListener('change', e => { importFiles(e.target.files); e.target.value = ''; });

// Slepen & neerzetten (handig op de computer)
let dragDepth = 0;
window.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging');
  if (e.dataTransfer?.files?.length) importFiles(e.dataTransfer.files);
});

/* ---------------- Bewerken ---------------- */
const dlg = $('#editDlg'), form = $('#editForm'), F = form.elements;
let editing = null, draft = null;
function openEdit(s) {
  editing = s;
  draft = {
    cover: s.cover || '', color: s.color || '', endAction: s.endAction || '', nextDelay: s.nextDelay || 0,
    speed: s.speed || 1, trimStart: s.trimStart || 0, trimEnd: s.trimEnd || 0, pitch: s.pitch || 0,
  };
  F.title.value = s.title; F.artist.value = s.artist || ''; F.key.value = s.key || '';
  F.tempo.value = s.tempo || ''; F.notes.value = s.notes || '';
  $('#editCover').innerHTML = coverHTML({ ...s, cover: draft.cover });
  $('#delayIn').value = draft.nextDelay; $('#speedIn').value = Math.round(draft.speed * 100);
  renderDraft(); showTab('info');
  dlg.showModal();
}
function renderDraft() {
  $('#swatches').innerHTML = `<button type="button" class="sw none${draft.color ? '' : ' on'}" data-color="" title="Geen">${ico('close')}</button>` +
    Object.entries(COLORS).map(([k, [n, c]]) => `<button type="button" class="sw${draft.color === k ? ' on' : ''}" data-color="${k}" title="${n}" style="--c:${c}"></button>`).join('');
  $('#endSeg').innerHTML = Object.entries(END_LABEL).map(([k, l]) =>
    `<button type="button" class="seg-btn${draft.endAction === k ? ' active' : ''}" data-end="${k}">${k ? l : `Standaard (${state.endDefault === 'next' ? 'volgende' : 'stoppen'})`}</button>`).join('');
  $('#delayVal').textContent = `${draft.nextDelay} s`;
  $('#speedVal').textContent = `${Math.round(draft.speed * 100)}%`;
  $('#pitchVal').textContent = draft.pitch > 0 ? '+' + draft.pitch : draft.pitch < 0 ? '−' + Math.abs(draft.pitch) : '0';
  const nk = transposeKey(F.key.value, draft.pitch);
  $('#pitchKey').textContent = draft.pitch ? (nk ? `${F.key.value.trim()} → ${nk}` : pitchLabel(draft.pitch)) : 'origineel';
  setFill($('#delayIn')); setFill($('#speedIn'));
  const willNext = (draft.endAction || state.endDefault) === 'next';
  $('#delayIn').closest('label').classList.toggle('dim', !willNext);
}
function showTab(n) {
  $$('#editDlg [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === n));
  $$('#editDlg [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== n; });
  if (n === 'trim') initPreview(); else if (pv) pv.pause();
}
$$('#editDlg [data-tab]').forEach(b => b.onclick = () => showTab(b.dataset.tab));
$('#swatches').addEventListener('click', e => { const b = e.target.closest('[data-color]'); if (b) { draft.color = b.dataset.color; renderDraft(); } });
$('#endSeg').addEventListener('click', e => { const b = e.target.closest('[data-end]'); if (b) { draft.endAction = b.dataset.end; renderDraft(); } });
$('#delayIn').addEventListener('input', e => { draft.nextDelay = +e.target.value; renderDraft(); });
$('#speedIn').addEventListener('input', e => { draft.speed = +e.target.value / 100; renderDraft(); });
$('#pitchDown').onclick = () => { draft.pitch = Math.max(-6, draft.pitch - 1); renderDraft(); };
$('#pitchUp').onclick = () => { draft.pitch = Math.min(6, draft.pitch + 1); renderDraft(); };
$('#pitchReset').onclick = () => { draft.pitch = 0; renderDraft(); };

/* Inkorten: voorbeluisteren en start/einde zetten */
let pv = null, pvUrl = null, pvSeeking = false;
const pvSeek = $('#pvSeek');
async function initPreview() {
  if (pv) { renderTrim(); return; }
  const s = editing; const blob = await getAudio(s.id);
  if (!blob || editing !== s) return;
  pvUrl = URL.createObjectURL(blob);
  pv = new Audio(pvUrl);
  pv.addEventListener('loadedmetadata', () => { pvSeek.max = pv.duration; renderTrim(); });
  pv.addEventListener('timeupdate', () => {
    if (!pvSeeking) { pvSeek.value = pv.currentTime; setFill(pvSeek); }
    $('#pvCur').textContent = fmtP(pv.currentTime);
  });
  pv.addEventListener('play', () => { $('#pvPlay').innerHTML = ico('pause'); });
  pv.addEventListener('pause', () => { $('#pvPlay').innerHTML = ico('play'); });
  $('#pvPlay').innerHTML = ico('play');
  pvSeek.max = s.duration || 0; renderTrim();
}
function closePreview() {
  if (pv) { pv.pause(); pv.removeAttribute('src'); pv.load(); pv = null; }
  if (pvUrl) { URL.revokeObjectURL(pvUrl); pvUrl = null; }
}
const pvDur = () => (pv && isFinite(pv.duration) && pv.duration) || editing?.duration || 0;
function renderTrim() {
  const d = pvDur(), st = draft.trimStart, en = draft.trimEnd || d;
  $('#pvDur').textContent = fmt(d);
  const sel = $('#trimSel');
  sel.style.left = d ? (st / d * 100) + '%' : '0';
  sel.style.width = d ? ((en - st) / d * 100) + '%' : '100%';
  $('#trimInfo').innerHTML = `Start <b>${fmtP(st)}</b> · Einde <b>${fmtP(en)}</b> · Lengte <b>${fmt(en - st)}</b>`;
}
$('#pvPlay').onclick = () => { if (!pv) return; if (pv.paused) { audio.pause(); pv.play(); } else pv.pause(); };
pvSeek.addEventListener('input', () => { pvSeeking = true; $('#pvCur').textContent = fmtP(+pvSeek.value); setFill(pvSeek); });
pvSeek.addEventListener('change', () => { if (pv) pv.currentTime = +pvSeek.value; pvSeeking = false; });
$('#setStart').onclick = () => {
  if (!pv) return; const t = pv.currentTime;
  if (draft.trimEnd && t >= draft.trimEnd - 1) { toast('De start moet vóór het einde liggen'); return; }
  draft.trimStart = t < 0.05 ? 0 : t; renderTrim();
};
$('#setEnd').onclick = () => {
  if (!pv) return; const t = pv.currentTime;
  if (t <= draft.trimStart + 1) { toast('Het einde moet na de start liggen'); return; }
  draft.trimEnd = t >= pvDur() - 0.05 ? 0 : t; renderTrim();
};
$('#hearStart').onclick = () => { if (!pv) return; audio.pause(); pv.currentTime = draft.trimStart; pv.play(); };
$('#hearEnd').onclick = () => {
  if (!pv) return; audio.pause();
  const en = draft.trimEnd || pvDur();
  pv.currentTime = Math.max(draft.trimStart, en - 5); pv.play();
  const stopAt = () => { if (pv && pv.currentTime >= en) { pv.pause(); pv.currentTime = en; } else if (pv && !pv.paused) requestAnimationFrame(stopAt); };
  requestAnimationFrame(stopAt);
};
$('#clearTrim').onclick = () => { draft.trimStart = 0; draft.trimEnd = 0; renderTrim(); };

async function resizeImage(file, max = 500) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}
$('#coverInput').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f || !editing) return;
  try { draft.cover = await resizeImage(f); $('#editCover').innerHTML = coverHTML({ ...editing, cover: draft.cover }); }
  catch { toast('Deze afbeelding kan niet worden gelezen'); }
});
$('#findCover').onclick = async () => {
  if (!editing) return;
  const b = $('#findCover'); b.disabled = true; b.textContent = 'Zoeken…';
  try {
    let c = await onlineCover({ title: F.title.value, artist: F.artist.value });
    if (!c) { const emb = await embeddedCover(await getAudio(editing.id)); if (emb) c = await resizeImage(emb); }
    if (c) { draft.cover = c; $('#editCover').innerHTML = coverHTML({ ...editing, cover: c }); toast('Hoes gevonden, tik op Opslaan om te bewaren'); }
    else toast(navigator.onLine ? 'Geen hoes gevonden. Controleer titel en artiest.' : 'Geen internetverbinding');
  } catch (err) { console.warn(err); toast('Zoeken mislukt'); }
  finally { b.disabled = false; b.textContent = 'Hoes zoeken'; }
};
$('#removeCover').onclick = () => { draft.cover = ''; $('#editCover').innerHTML = coverHTML({ ...editing, cover: '' }); };
$('#deleteInDlg').onclick = async () => {
  const s = editing; if (!s) return;
  closePreview();
  if (await deleteSong(s)) { editing = null; dlg.close('deleted'); }
};
dlg.addEventListener('close', async () => {
  closePreview();
  if (dlg.returnValue !== 'save' || !editing) { editing = null; return; }
  const s = editing; editing = null;
  const nameChanged = s.title !== (F.title.value.trim() || s.title) || s.artist !== F.artist.value.trim();
  s.title = F.title.value.trim() || s.title;
  s.artist = F.artist.value.trim(); s.key = F.key.value.trim();
  s.tempo = F.tempo.value.replace(/[^\d.,]/g, '').trim(); s.notes = F.notes.value.trim();
  const pitchChanged = (s.pitch || 0) !== draft.pitch;
  Object.assign(s, draft);
  await saveSong(s);
  if (s.id === state.currentId) { applySpeed(s); setMediaSession(s); updatePlayer(); }
  render(); renderPanel(); toast('Opgeslagen');
  if (!s.cover && nameChanged) onlineCover(s).then(async c => { if (c && !s.cover) { s.cover = c; await saveSong(s); render(); renderPanel(); toast('Hoes gevonden'); } }).catch(() => { });
  if (pitchChanged) {
    if (!s.pitch) dropPitched(s.id).catch(() => { });
    if (s.id === state.currentId) await reloadCurrent();
    else if (s.pitch) { try { await getPitched(s, pitchToast(s)); toast('Toonsoort aangepast, klaar om te spelen'); } catch (err) { console.error(err); toast('Toonsoort aanpassen mislukt'); } }
    if (lvOpen) renderLyrics();
  }
});

/* ---------------- Instellingen & backup ---------------- */
const setDlg = $('#setDlg');
function openSettings() { refreshSettings(); $('#backupStatus').textContent = ''; setDlg.showModal(); }
function refreshSettings() {
  $$('#endDefSeg [data-endd]').forEach(b => b.classList.toggle('active', b.dataset.endd === state.endDefault));
  $$('#lyrAutoSeg [data-lauto]').forEach(b => b.classList.toggle('active', (b.dataset.lauto === '1') === LS.auto));
  $$('#lyrScrollSeg [data-lscroll]').forEach(b => b.classList.toggle('active', (b.dataset.lscroll === '1') === LS.scroll));
  const uis = localStorage.getItem('uiScale') || (matchMedia('(pointer:coarse)').matches ? '0.8' : '1');
  $$('#uiScaleSeg [data-uiscale]').forEach(b => b.classList.toggle('active', b.dataset.uiscale === uis));
  $$('#cardCoverSeg [data-ccover]').forEach(b => b.classList.toggle('active', (b.dataset.ccover === '1') === cardCovers));
}
setDlg.addEventListener('click', e => {
  if (e.target === setDlg || e.target.closest('[data-close]')) return setDlg.close();
  const b = e.target.closest('[data-endd]'); if (b) setEndDefault(b.dataset.endd);
  const la = e.target.closest('[data-lauto]'); if (la) { LS.auto = la.dataset.lauto === '1'; saveLS(); refreshSettings(); }
  const ls = e.target.closest('[data-lscroll]'); if (ls) { LS.scroll = ls.dataset.lscroll === '1'; saveLS(); refreshSettings(); }
  const us = e.target.closest('[data-uiscale]');
  if (us) {
    const v = us.dataset.uiscale; localStorage.setItem('uiScale', v); refreshSettings();
    if (matchMedia('(pointer:coarse)').matches) document.querySelector('meta[name=viewport]').setAttribute('content', `width=device-width,initial-scale=${v},minimum-scale=${v},maximum-scale=${v},user-scalable=no,viewport-fit=cover`);
    else document.documentElement.style.zoom = v;
  }
  const cc = e.target.closest('[data-ccover]'); if (cc) { cardCovers = cc.dataset.ccover === '1'; localStorage.setItem('cardCovers', cardCovers ? '1' : '0'); refreshSettings(); render(); }
});
$('#exportBtn').onclick = () => exportBackup();
$('#coverBtn').onclick = async () => { const b = $('#coverBtn'); b.disabled = true; try { await findMissingCovers(); } finally { b.disabled = false; } };
$('#importBtn').onclick = () => $('#backupInput').click();
$('#backupInput').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importBackup(f); });

/* Backup = ZIP-bestand (zonder compressie) met backup.json + alle audio */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
async function crcBlob(blob) {
  let c = 0xFFFFFFFF; const CH = 4 << 20;
  for (let o = 0; o < blob.size; o += CH) {
    const u = new Uint8Array(await blob.slice(o, o + CH).arrayBuffer());
    for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}
async function exportBackup() {
  const stEl = $('#backupStatus'), btn = $('#exportBtn');
  if (!state.songs.length) { stEl.textContent = 'Er is nog niets om te backuppen.'; return; }
  btn.disabled = true;
  try {
    const enc = new TextEncoder(), now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const meta = { app: 'orkestbanden', version: 1, exported: now.toISOString(), songs: state.songs, setlists: state.setlists };
    const files = [{ name: 'backup.json', blob: new Blob([JSON.stringify(meta)], { type: 'application/json' }) }];
    for (const s of state.songs) { const b = await getAudio(s.id); if (b) files.push({ name: 'audio/' + s.id, blob: b }); }
    const parts = [], cd = []; let offset = 0;
    for (const [i, f] of files.entries()) {
      stEl.textContent = `Backup maken… ${i + 1} van ${files.length}`;
      const crc = await crcBlob(f.blob), name = enc.encode(f.name), size = f.blob.size;
      if (offset + size > 0xFFFFFFF0) throw new Error('de backup wordt groter dan 4 GB');
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true); lh.setUint32(22, size, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(lh.buffer, name, f.blob);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, size, true); ch.setUint32(24, size, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      cd.push(ch.buffer, name);
      offset += 30 + name.length + size;
    }
    const cdSize = cd.reduce((a, p) => a + p.byteLength, 0);
    const eo = new DataView(new ArrayBuffer(22));
    eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, files.length, true); eo.setUint16(10, files.length, true);
    eo.setUint32(12, cdSize, true); eo.setUint32(16, offset, true);
    const zip = new Blob([...parts, ...cd, eo.buffer], { type: 'application/zip' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zip);
    a.download = `orkestbanden-backup-${now.toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 120000);
    stEl.textContent = `Backup gemaakt (${(zip.size / 1048576).toFixed(0)} MB). Je vindt hem in de map Downloads.`;
  } catch (err) {
    console.error(err); stEl.textContent = 'Backup maken mislukt: ' + err.message;
  } finally { btn.disabled = false; }
}
async function importBackup(file) {
  const stEl = $('#backupStatus');
  try {
    stEl.textContent = 'Backup lezen…';
    const tailLen = Math.min(file.size, 65557);
    const tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
    let eo = -1;
    for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eo = i; break; }
    if (eo < 0) throw new Error('dit is geen geldig backupbestand');
    const count = tail.getUint16(eo + 10, true), cdSize = tail.getUint32(eo + 12, true), cdOff = tail.getUint32(eo + 16, true);
    const cdv = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
    const dec = new TextDecoder(), entries = {};
    for (let i = 0, p = 0; i < count; i++) {
      if (cdv.getUint32(p, true) !== 0x02014b50) throw new Error('backupbestand is beschadigd');
      const nl = cdv.getUint16(p + 28, true), xl = cdv.getUint16(p + 30, true), cl = cdv.getUint16(p + 32, true);
      const name = dec.decode(new Uint8Array(cdv.buffer, p + 46, nl));
      entries[name] = { method: cdv.getUint16(p + 10, true), size: cdv.getUint32(p + 20, true), lo: cdv.getUint32(p + 42, true) };
      p += 46 + nl + xl + cl;
    }
    const entry = async name => {
      const en = entries[name]; if (!en) return null;
      if (en.method !== 0) throw new Error('deze backup is gecomprimeerd en kan niet worden gelezen');
      const lh = new DataView(await file.slice(en.lo, en.lo + 30).arrayBuffer());
      const start = en.lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      return file.slice(start, start + en.size);
    };
    const mj = await entry('backup.json');
    const meta = mj && JSON.parse(await mj.text());
    if (!meta || meta.app !== 'orkestbanden') throw new Error('dit is geen Orkestbanden-backup');
    let added = 0, skipped = 0;
    for (const [i, raw] of (meta.songs || []).entries()) {
      stEl.textContent = `Terugzetten… ${i + 1} van ${meta.songs.length}`;
      if (byId(raw.id)) { skipped++; continue; }
      const b = await entry('audio/' + raw.id); if (!b) continue;
      const s = norm(raw);
      const blob = new Blob([b], { type: s.mime || mimeFor(s.fileName) });
      const t = db.transaction(['songs', 'audio'], 'readwrite');
      t.objectStore('audio').put(blob, s.id); t.objectStore('songs').put(s);
      await done(t); state.songs.push(s); added++;
    }
    for (const l of meta.setlists || []) {
      const ex = slById(l.id);
      if (ex) { const extra = l.songIds.filter(id => byId(id) && !ex.songIds.includes(id)); if (extra.length) { ex.songIds.push(...extra); await saveSetlist(ex); } }
      else { l.songIds = (l.songIds || []).filter(id => byId(id)); await saveSetlist(l); state.setlists.push(l); }
    }
    stEl.textContent = `Klaar: ${plural(added, 'nummer', 'nummers')} teruggezet${skipped ? `, ${skipped} stond${skipped === 1 ? '' : 'en'} er al` : ''}.`;
    render(); updateStorage();
  } catch (err) {
    console.error(err); stEl.textContent = 'Terugzetten mislukt: ' + err.message;
  }
}

/* ================= Songteksten ================= */
/* Getimede tekst: song.lyrics = [{ t: seconden | null, text }]. Vrije tekst: song.lyricsPlain.
   Akkoorden staan tussen blokhaken in de tekst, bijv. "[Am]Hallo [G]wereld". */
const LS = {
  mode: localStorage.getItem('lyrMode') || 'autocue',
  size: +localStorage.getItem('lyrSize') || 1,
  ch: localStorage.getItem('lyrCh') !== '0',
  auto: localStorage.getItem('lyrAuto') !== '0',
  scroll: localStorage.getItem('lyrScroll') !== '0',
};
function saveLS() {
  localStorage.setItem('lyrMode', LS.mode); localStorage.setItem('lyrSize', LS.size);
  localStorage.setItem('lyrCh', LS.ch ? '1' : '0'); localStorage.setItem('lyrAuto', LS.auto ? '1' : '0');
  localStorage.setItem('lyrScroll', LS.scroll ? '1' : '0');
}
const hasLyrics = s => !!s && ((s.lyrics || []).length > 0 || !!(s.lyricsPlain || '').trim());
const timedLines = s => (s.lyricsMode !== 'plain' && (s.lyrics || []).some(l => l.t != null)) ? s.lyrics : null;
function lyricsSummary(s) {
  if (s.lyricsMode === 'plain' && (s.lyricsPlain || '').trim()) return 'Vrije tekst (zonder tijden)';
  const n = (s.lyrics || []).length; if (!n) return (s.lyricsPlain || '').trim() ? 'Vrije tekst (zonder tijden)' : 'Nog geen songtekst.';
  const t = s.lyrics.filter(l => l.t != null).length;
  return `${plural(n, 'regel', 'regels')}, ${t === n ? 'allemaal getimed' : `${t} getimed`}`;
}

/* Akkoorden boven woorden */
function chordHTML(text, showCh) {
  if (!showCh) return esc(text.replace(/\[[^\]]*\]/g, '').replace(/\s{2,}/g, ' ').trim());
  const parts = text.split(/\[([^\]]+)\]/);
  let html = esc(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const m = (parts[i + 1] || '').match(/^(\S*)([\s\S]*)$/);
    html += `<span class="cw${m[1] ? '' : ' empty'}" data-ch="${esc(transposeChord(parts[i], lvSemis))}">${esc(m[1]) || '&nbsp;'}</span>${esc(m[2])}`;
  }
  return html;
}
const hasCh = t => LS.ch && /\[[^\]]+\]/.test(t);
const lineHTML = text => (text || '').replace(/\[[^\]]*\]/g, '').trim() || hasCh(text || '') ? chordHTML(text.trim(), LS.ch) : '<span class="inst">♪</span>';
function plainHTML(text) {
  return String(text || '').split(/\r?\n/).map(line => {
    const t = line.trim();
    if (!t) return '<div class="gap"></div>';
    const h = t.match(/^#+\s*(.+)$/) || (!/\[/.test(t) && t.length <= 30 && /:$/.test(t) ? [0, t] : null);
    if (h) return `<h4>${esc(h[1])}</h4>`;
    return `<p class="ln${hasCh(t) ? ' has-ch' : ''}">${chordHTML(t, LS.ch)}</p>`;
  }).join('');
}

/* Akkoordenblad (akkoorden op een eigen regel boven de tekst) → [Am]-notatie */
const CHORD = /^\(?[A-G](?:#|b)?(?:maj|min|m|M|dim|aug|sus|add|°|ø|\+)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:\/[A-G](?:#|b)?)?\)?$/;
const isChordLine = l => { const w = l.trim().split(/\s+/); return !!l.trim() && w.some(x => CHORD.test(x)) && w.every(x => CHORD.test(x) || /^[|\-/x\d]+$/i.test(x)); };
function convertChordSheet(text) {
  const ls = String(text).replace(/\t/g, '    ').split(/\r?\n/), out = [];
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    if (!isChordLine(l)) { out.push(l); continue; }
    const chords = [...l.matchAll(/\S+/g)].filter(m => CHORD.test(m[0])).map(m => ({ pos: m.index, ch: m[0].replace(/[()]/g, '') }));
    const nx = ls[i + 1];
    if (nx !== undefined && nx.trim() && !isChordLine(nx)) {
      let s = nx.padEnd(Math.max(...chords.map(c => c.pos)), ' ');
      for (const c of [...chords].reverse()) s = s.slice(0, c.pos) + `[${c.ch}]` + s.slice(c.pos);
      out.push(s.trimEnd()); i++;
    } else out.push(chords.map(c => `[${c.ch}]`).join(' '));
  }
  return out.join('\n');
}
const LRC_TAG = /\[(\d{1,3}):(\d{1,2}(?:[.:]\d+)?)\]/g;
function parseLRC(txt) {
  const out = []; let offset = 0;
  for (const raw of String(txt).split(/\r?\n/)) {
    const om = raw.match(/^\[offset:\s*([+-]?\d+)\]/i); if (om) { offset = +om[1] / 1000; continue; }
    const tags = [...raw.matchAll(LRC_TAG)]; if (!tags.length) continue;
    const text = raw.replace(LRC_TAG, '').trim();
    for (const m of tags) out.push({ t: Math.max(0, Math.round((+m[1] * 60 + parseFloat(m[2].replace(':', '.')) - offset) * 100) / 100), text });
  }
  return out.sort((a, b) => a.t - b.t);
}
function textToLines(text) {
  if (/\[\d{1,3}:\d{1,2}(?:[.:]\d+)?\]/.test(text)) return parseLRC(text);
  return convertChordSheet(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(text => ({ t: null, text }));
}
const lrcTime = t => { const m = Math.floor(t / 60), sec = (t - m * 60).toFixed(2); return `${String(m).padStart(2, '0')}:${sec.padStart(5, '0')}`; };
const safeName = s => String(s).replace(/[\\/:*?"<>|]+/g, '').trim() || 'songtekst';
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 120000);
}

/* ---------- Meezingscherm ---------- */
const lv = $('#lyrView');
let lvSemis = 0;
let lvOpen = false, lvAuto = false, lvSongId = null, lvIdx = -2, lvUserScroll = 0;
const lyrSong = () => cur() || byId(state.selectedId);
function openLyrics(auto = false) {
  lvOpen = true; lvAuto = auto; lv.hidden = false;
  renderLyrics(); updatePlayer();
}
function closeLyrics() { lvOpen = false; lv.hidden = true; updatePlayer(); }
function renderLyrics() {
  if (!lvOpen) return;
  const s = lyrSong(), body = $('#lyrBody');
  lvSongId = s?.id || null; lvIdx = -2; lvSemis = s?.pitch || 0;
  lv.style.setProperty('--h', s ? hue(s.id) : 140);
  lv.style.setProperty('--ls', LS.size);
  $('#lyrTitle').textContent = s ? s.title : 'Songtekst';
  $('#lyrArtist').textContent = s ? (s.artist || '') : '';
  $$('#lyrModeSeg [data-lmode]').forEach(b => b.classList.toggle('active', b.dataset.lmode === LS.mode));
  $('#lyrChBtn').classList.toggle('active', LS.ch);
  const tl = s && timedLines(s);
  $('#lyrModeSeg').style.visibility = tl ? 'visible' : 'hidden';
  if (!s) { body.className = 'lyr-body'; body.innerHTML = '<div class="lyr-empty">Kies eerst een nummer.</div>'; return; }
  if (!hasLyrics(s)) {
    body.className = 'lyr-body';
    body.innerHTML = `<div class="lyr-empty"><p>Dit nummer heeft nog geen songtekst.</p><button class="btn-light" data-lyredit>Songtekst toevoegen</button></div>`;
    return;
  }
  if (tl && LS.mode === 'autocue') {
    body.className = 'lyr-body autocue';
    body.innerHTML = '<div class="pad"></div>' + tl.map((l, i) => `<p class="ln${hasCh(l.text) ? ' has-ch' : ''}" data-i="${i}">${lineHTML(l.text)}</p>`).join('') + '<div class="pad"></div>';
    body.scrollTop = 0;
  } else if (tl) {
    body.className = 'lyr-body big ' + LS.mode;
    body.innerHTML = '<div class="ln-big" id="lvCur"></div><div class="ln-next" id="lvNext"></div>';
  } else {
    body.className = 'lyr-body page';
    const text = s.lyricsMode === 'plain' && (s.lyricsPlain || '').trim() ? s.lyricsPlain
      : (s.lyrics || []).length ? s.lyrics.map(l => l.text).join('\n') : s.lyricsPlain;
    body.innerHTML = plainHTML(text);
    body.scrollTop = 0;
  }
  syncLyrics(true);
}
function syncLyrics(force) {
  if (!lvOpen) return;
  const s = lyrSong(); if (!s) return;
  if (s.id !== lvSongId) return renderLyrics();
  if (!hasLyrics(s)) return;
  const body = $('#lyrBody'), tl = timedLines(s);
  const now = s.id === state.currentId ? audio.currentTime : 0;
  if (!tl) { // vrije tekst: rustig meescrollen
    if (LS.scroll && s.id === state.currentId && !audio.paused && Date.now() - lvUserScroll > 4000) {
      const { st, en } = span(s);
      const f = Math.min(1, Math.max(0, (now - st) / ((en - st) || 1)));
      const target = f * (body.scrollHeight - body.clientHeight);
      body.scrollTop += (target - body.scrollTop) * 0.05;
    }
    return;
  }
  let i = -1;
  for (let k = 0; k < tl.length; k++) { if (tl[k].t == null) continue; if (tl[k].t <= now + 0.05) i = k; else break; }
  let ni = -1;
  for (let k = i + 1; k < tl.length; k++) if (tl[k].t != null) { ni = k; break; }
  const t0 = i >= 0 ? tl[i].t : 0, t1 = ni >= 0 ? tl[ni].t : span(s).en;
  const prog = i >= 0 ? Math.min(1, Math.max(0, (now - t0) / Math.min(Math.max(t1 - t0, 0.5), 8))) : 0;
  if (i !== lvIdx || force) {
    lvIdx = i;
    if (LS.mode === 'autocue') {
      $$('#lyrBody .ln').forEach(el => { const k = +el.dataset.i; el.classList.toggle('on', k === i); el.classList.toggle('past', k < i); });
      const el = i >= 0 ? $(`#lyrBody .ln[data-i="${i}"]`) : null;
      if (el && Date.now() - lvUserScroll > 4000) body.scrollTo({ top: el.offsetTop - body.clientHeight * 0.4 + el.offsetHeight / 2, behavior: force ? 'auto' : 'smooth' });
      else if (!el && force) body.scrollTop = 0;
    } else {
      const c = $('#lvCur'), n = $('#lvNext');
      const curL = i >= 0 ? tl[i] : null, nextL = tl[i + 1] || null;
      c.innerHTML = curL ? lineHTML(curL.text) : '<span class="inst">♪</span>';
      c.className = 'ln-big on' + (curL && hasCh(curL.text) ? ' has-ch' : '');
      n.innerHTML = LS.mode === 'multi' && nextL ? lineHTML(nextL.text) : '';
      n.className = 'ln-next' + (nextL && hasCh(nextL.text) ? ' has-ch' : '');
    }
  }
  const curEl = LS.mode === 'autocue' ? $('#lyrBody .ln.on') : $('#lvCur');
  if (curEl) curEl.style.setProperty('--prog', (prog * 100).toFixed(1) + '%');
}
['wheel', 'touchmove'].forEach(ev => $('#lyrBody').addEventListener(ev, () => { lvUserScroll = Date.now(); }, { passive: true }));
lv.addEventListener('click', e => {
  const m = e.target.closest('[data-lmode]');
  if (m) { LS.mode = m.dataset.lmode; saveLS(); renderLyrics(); return; }
  if (e.target.closest('#lyrChBtn')) { LS.ch = !LS.ch; saveLS(); renderLyrics(); return; }
  if (e.target.closest('#lyrSmaller')) { LS.size = Math.max(0.5, Math.round((LS.size - 0.1) * 10) / 10); saveLS(); lv.style.setProperty('--ls', LS.size); lvIdx = -2; syncLyrics(true); return; }
  if (e.target.closest('#lyrBigger')) { LS.size = Math.min(1.6, Math.round((LS.size + 0.1) * 10) / 10); saveLS(); lv.style.setProperty('--ls', LS.size); lvIdx = -2; syncLyrics(true); return; }
  if (e.target.closest('#lyrEditBtn,[data-lyredit]')) { const s = lyrSong(); if (s) openLyrEditor(s); return; }
  if (e.target.closest('#lyrClose')) closeLyrics();
});
$('#lyrBtn').onclick = () => { if (lvOpen) closeLyrics(); else openLyrics(false); };

/* ---------- Editor ---------- */
const lyrDlg = $('#lyrDlg');
let ed = null, edSaveT = null, edSeeking = false, edLastIdx = -2, edLastPaused = null;
function openLyrEditor(s) {
  if (!s) return;
  ed = { id: s.id, lines: structuredClone(s.lyrics || []), plain: s.lyricsPlain || '', mode: s.lyricsMode || 'timed', undo: [], sync: 0 };
  ed.sync = firstUntimed();
  if (state.currentId !== s.id) playSong(s.id, false, { noPlay: true });
  $('#edSong').textContent = s.title + (s.artist ? ' – ' + s.artist : '');
  edLastIdx = -2; edLastPaused = null;
  renderEditor(); lyrDlg.showModal();
}
const firstUntimed = () => { const i = ed.lines.findIndex(l => l.t == null); return i < 0 ? ed.lines.length : i; };
function pushUndo() {
  ed.undo.push(JSON.stringify({ lines: ed.lines, plain: ed.plain, mode: ed.mode }));
  if (ed.undo.length > 150) ed.undo.shift();
  $('#edUndo').disabled = false;
}
function edCommit() { clearTimeout(edSaveT); edSaveT = setTimeout(edSaveNow, 400); }
async function edSaveNow() {
  clearTimeout(edSaveT);
  if (!ed) return;
  const s = byId(ed.id); if (!s) return;
  s.lyrics = ed.lines; s.lyricsPlain = ed.plain; s.lyricsMode = ed.mode;
  await saveSong(s);
}
function renderEditor() {
  $$('#lyrDlg [data-edmode]').forEach(b => b.classList.toggle('active', b.dataset.edmode === ed.mode));
  $('#edUndo').disabled = !ed.undo.length;
  const body = $('#edBody');
  if (ed.mode === 'plain') {
    $('#edFoot').hidden = true;
    body.innerHTML = `<p class="muted small ed-help">Vrije tekst wordt als één pagina getoond die je zelf scrolt, of die automatisch meescrolt. Zet akkoorden tussen blokhaken, bijv. <b>[Am]</b>. Een regel die eindigt op <b>:</b> (zoals “Refrein:”) wordt een kopje. Plak je een akkoordenblad met akkoorden boven de tekst, dan wordt dat automatisch omgezet.</p>
      ${!ed.plain && ed.lines.length ? '<button type="button" class="chip" id="edCopyTimed">Tekst overnemen van Getimed</button>' : ''}
      <textarea id="edPlain" class="ed-plain" spellcheck="false" placeholder="Plak of typ hier de tekst…">${esc(ed.plain)}</textarea>`;
    return;
  }
  if (!ed.lines.length) {
    $('#edFoot').hidden = true;
    body.innerHTML = `<div class="ed-empty">
      <p>Plak hieronder de songtekst, één zin per regel. Akkoorden mogen tussen [ ] staan, of op een eigen regel boven de tekst (zoals op akkoordensites). Een LRC-bestand heeft de tijden al.</p>
      <textarea id="edPaste" class="ed-plain" spellcheck="false" placeholder="Plak hier de tekst…"></textarea>
      <div class="ed-empty-btns"><button type="button" class="btn-green" id="edUsePaste">Tekst gebruiken</button>
        <button type="button" class="chip lg" data-edimport>Bestand openen (LRC / TXT)</button>
        ${ed.plain ? '<button type="button" class="chip lg" id="edCopyPlain">Overnemen van Vrije tekst</button>' : ''}</div></div>`;
    return;
  }
  $('#edFoot').hidden = false;
  const timed = ed.lines.filter(l => l.t != null).length;
  body.innerHTML = `<div class="ed-help"><span><b>${timed} van ${ed.lines.length}</b> regels getimed.</span>
      <span class="muted">Druk op afspelen en tik op <b>TIK</b> zodra een regel begint. Tik op een tijd om daarheen te springen.</span>
      <span class="spacer"></span><button type="button" class="chip" id="edRetime">Opnieuw timen</button><button type="button" class="chip" id="edNewText">Andere tekst</button></div>
    <div class="ed-lines">${ed.lines.map(edRowHTML).join('')}</div>`;
  edLastIdx = -2;
  updateTapBtn();
}
const edRowHTML = (l, i) => `
  <div class="ed-row${i === ed.sync ? ' next' : ''}" data-row="${i}">
    <button type="button" class="ed-t${l.t == null ? ' none' : ''}" data-seekline="${i}">${l.t != null ? fmtP(l.t) : '– : –'}</button>
    <input class="ed-txt" data-txt="${i}" value="${esc(l.text)}" placeholder="(instrumentaal)" autocomplete="off" spellcheck="false">
    <div class="ed-acts">
      <button type="button" data-nudge="-0.1" data-i="${i}" title="0,1 s eerder">−0,1</button>
      <button type="button" data-nudge="0.1" data-i="${i}" title="0,1 s later">+0,1</button>
      <button type="button" data-sethere="${i}" title="Tijd op huidige positie zetten">Nu</button>
      <button type="button" data-ins="${i}" title="Regel eronder invoegen">${ico('plus')}</button>
      <button type="button" data-del="${i}" title="Regel verwijderen">${ico('trash')}</button>
    </div>
  </div>`;
function updateRow(i) {
  const row = $(`#edBody [data-row="${i}"]`); if (!row) return;
  const l = ed.lines[i], b = row.querySelector('.ed-t');
  b.textContent = l.t != null ? fmtP(l.t) : '– : –'; b.classList.toggle('none', l.t == null);
}
function markNext(scroll = true) {
  $$('#edBody .ed-row').forEach(r => r.classList.toggle('next', +r.dataset.row === ed.sync));
  if (scroll) $(`#edBody [data-row="${ed.sync}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  updateTapBtn();
  const h = $('#edBody .ed-help b'); if (h) h.textContent = `${ed.lines.filter(l => l.t != null).length} van ${ed.lines.length}`;
}
function updateTapBtn() {
  const l = ed.lines[ed.sync], b = $('#edTap');
  b.innerHTML = l ? `TIK<small>regel ${ed.sync + 1}: ${esc((l.text || '♪').replace(/\[[^\]]*\]/g, '').slice(0, 30))}</small>` : 'Klaar<small>alle regels hebben een tijd</small>';
  b.disabled = !l;
}
function tap() {
  if (!ed || ed.mode !== 'timed' || !ed.lines.length) return;
  if (ed.sync >= ed.lines.length) { toast('Alle regels hebben al een tijd'); return; }
  pushUndo();
  const i = ed.sync;
  ed.lines[i].t = Math.round(audio.currentTime * 100) / 100;
  ed.sync = i + 1;
  updateRow(i); markNext(); edCommit();
}
function edTick() {
  if (!lyrDlg.open || !ed || ed.mode !== 'timed' || !ed.lines.length) return;
  $('#edTime').textContent = fmtP(audio.currentTime);
  const sk = $('#edSeek');
  if (isFinite(audio.duration)) sk.max = audio.duration;
  if (!edSeeking) { sk.value = audio.currentTime; setFill(sk); }
  if (edLastPaused !== audio.paused) { edLastPaused = audio.paused; $('#edPlay').innerHTML = ico(audio.paused ? 'play' : 'pause'); }
  let i = -1;
  for (let k = 0; k < ed.lines.length; k++) { const t = ed.lines[k].t; if (t == null) continue; if (t <= audio.currentTime + 0.05) i = k; else break; }
  if (i !== edLastIdx) { edLastIdx = i; $$('#edBody .ed-row').forEach(r => r.classList.toggle('on', +r.dataset.row === i)); }
}
lyrDlg.addEventListener('click', async e => {
  if (!ed) return;
  const t = e.target, s = byId(ed.id);
  const md = t.closest('[data-edmode]');
  if (md) { if (ed.mode !== md.dataset.edmode) { pushUndo(); ed.mode = md.dataset.edmode; renderEditor(); edCommit(); } return; }
  if (t.closest('#edUndo')) {
    const u = ed.undo.pop(); if (!u) return;
    Object.assign(ed, JSON.parse(u)); ed.sync = firstUntimed(); renderEditor(); edCommit(); return;
  }
  if (t.closest('[data-edimport]')) return $('#lyrFile').click();
  if (t.closest('#edExport')) return edExport();
  if (t.closest('#edClear')) {
    if (!confirm(ed.mode === 'plain' ? 'Vrije tekst wissen?' : 'Alle getimede regels wissen?')) return;
    pushUndo(); if (ed.mode === 'plain') ed.plain = ''; else { ed.lines = []; ed.sync = 0; }
    renderEditor(); edCommit(); return;
  }
  if (t.closest('#edDone')) { await edSaveNow(); lyrDlg.close(); return; }
  if (t.closest('#edUsePaste')) {
    const txt = $('#edPaste').value; if (!txt.trim()) { toast('Plak eerst de tekst'); return; }
    pushUndo(); ed.lines = textToLines(txt); ed.sync = firstUntimed(); renderEditor(); edCommit(); return;
  }
  if (t.closest('#edCopyPlain')) { pushUndo(); ed.lines = textToLines(ed.plain); ed.sync = firstUntimed(); renderEditor(); edCommit(); return; }
  if (t.closest('#edCopyTimed')) { pushUndo(); ed.plain = ed.lines.map(l => l.text).join('\n'); renderEditor(); edCommit(); return; }
  if (t.closest('#edRetime')) {
    if (!confirm('Alle tijden wissen en opnieuw beginnen met tikken?')) return;
    pushUndo(); ed.lines.forEach(l => { l.t = null; }); ed.sync = 0;
    audio.currentTime = s ? span(s).st : 0; renderEditor(); edCommit(); return;
  }
  if (t.closest('#edNewText')) {
    if (!confirm('De huidige regels vervangen door een andere tekst?')) return;
    pushUndo(); ed.lines = []; ed.sync = 0; renderEditor(); edCommit(); return;
  }
  const sl = t.closest('[data-seekline]');
  if (sl) {
    const i = +sl.dataset.seekline; let tt = ed.lines[i].t;
    if (tt == null) { for (let k = i - 1; k >= 0; k--) if (ed.lines[k].t != null) { tt = ed.lines[k].t; break; } }
    audio.currentTime = tt != null ? Math.max(0, tt - 1) : (s ? span(s).st : 0);
    ed.sync = i; markNext(false); return;
  }
  const nd = t.closest('[data-nudge]');
  if (nd) {
    const i = +nd.dataset.i, l = ed.lines[i]; pushUndo();
    l.t = Math.max(0, Math.round(((l.t ?? audio.currentTime) + +nd.dataset.nudge) * 100) / 100);
    updateRow(i); edCommit(); return;
  }
  const sh = t.closest('[data-sethere]');
  if (sh) { const i = +sh.dataset.sethere; pushUndo(); ed.lines[i].t = Math.round(audio.currentTime * 100) / 100; ed.sync = i + 1; updateRow(i); markNext(false); edCommit(); return; }
  const ins = t.closest('[data-ins]');
  if (ins) {
    const i = +ins.dataset.ins; pushUndo(); ed.lines.splice(i + 1, 0, { t: null, text: '' });
    if (ed.sync > i) ed.sync++;
    renderEditor(); $(`#edBody [data-txt="${i + 1}"]`)?.focus(); edCommit(); return;
  }
  const del = t.closest('[data-del]');
  if (del) {
    const i = +del.dataset.del; pushUndo(); ed.lines.splice(i, 1);
    if (ed.sync > i) ed.sync--; ed.sync = Math.min(ed.sync, ed.lines.length);
    renderEditor(); edCommit(); return;
  }
  if (t.closest('#edPlay')) { if (audio.paused) { $$('audio').forEach(a => a.pause()); audio.play(); } else audio.pause(); return; }
  if (t.closest('#edBack')) { audio.currentTime = Math.max(0, audio.currentTime - 3); return; }
  if (t.closest('#edTap')) tap();
});
lyrDlg.addEventListener('focusin', e => { if (e.target.matches('[data-txt],#edPlain')) pushUndo(); });
lyrDlg.addEventListener('input', e => {
  if (!ed) return;
  const tx = e.target.closest('[data-txt]');
  if (tx) { ed.lines[+tx.dataset.txt].text = tx.value; edCommit(); return; }
  if (e.target.id === 'edPlain') { ed.plain = e.target.value; edCommit(); }
});
lyrDlg.addEventListener('paste', e => {
  const ta = e.target.closest('#edPlain,#edPaste'); if (!ta) return;
  const txt = e.clipboardData?.getData('text/plain'); if (!txt) return;
  const conv = convertChordSheet(txt); if (conv === txt) return;
  e.preventDefault();
  ta.setRangeText(conv, ta.selectionStart, ta.selectionEnd, 'end');
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  toast('Akkoorden boven de tekst zijn omgezet naar [ ]-notatie');
});
$('#edSeek').addEventListener('input', () => { edSeeking = true; setFill($('#edSeek')); $('#edTime').textContent = fmtP(+$('#edSeek').value); });
$('#edSeek').addEventListener('change', () => { audio.currentTime = +$('#edSeek').value; edSeeking = false; });
$('#lyrFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f || !ed) return;
  const txt = await f.text();
  pushUndo();
  if (/\[\d{1,3}:\d{1,2}(?:[.:]\d+)?\]/.test(txt)) { ed.lines = parseLRC(txt); ed.mode = 'timed'; toast(`${plural(ed.lines.length, 'regel', 'regels')} met tijden geïmporteerd`); }
  else if (ed.mode === 'plain') { ed.plain = convertChordSheet(txt); toast('Tekst geïmporteerd'); }
  else { ed.lines = textToLines(txt); toast(`${plural(ed.lines.length, 'regel', 'regels')} geïmporteerd, nu nog timen`); }
  ed.sync = firstUntimed(); renderEditor(); edCommit();
});
function edExport() {
  const s = byId(ed.id); let txt, ext;
  if (ed.mode === 'timed' && ed.lines.some(l => l.t != null)) {
    txt = [`[ti:${s.title}]`, s.artist ? `[ar:${s.artist}]` : '', ...ed.lines.filter(l => l.t != null).map(l => `[${lrcTime(l.t)}]${l.text}`)].filter(Boolean).join('\n');
    ext = 'lrc';
  } else { txt = ed.mode === 'plain' ? ed.plain : ed.lines.map(l => l.text).join('\n'); ext = 'txt'; }
  if (!txt.trim()) { toast('Er is nog geen tekst om te exporteren'); return; }
  download(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `${safeName(s.title)}.${ext}`);
}
lyrDlg.addEventListener('close', async () => {
  await edSaveNow(); ed = null;
  renderPanel(); if (lvOpen) renderLyrics();
});

/* ---------------- Overig ---------------- */
let toastTimer;
function toast(msg, sticky = false) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
async function updateStorage() {
  if (!navigator.storage?.estimate) return;
  const { usage = 0 } = await navigator.storage.estimate();
  $('#storage').textContent = `${plural(state.songs.length, 'nummer', 'nummers')} · ${(usage / 1048576).toFixed(0)} MB gebruikt`;
}
$$('.nav button').forEach(b => b.onclick = () => {
  const v = b.dataset.nav;
  if (v === 'settings') return openSettings();
  state.view = 'home'; state.orderMode = false; render();
  if (v === 'search') { $('#q')?.scrollIntoView({ block: 'center' }); $('#q')?.focus(); }
  else $('#main').scrollTop = 0;
});
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && lyrDlg.open && ed?.mode === 'timed' && !e.target.closest('input,textarea')) { e.preventDefault(); tap(); return; }
  if (e.code === 'Space' && !e.target.closest('input,textarea,select,dialog')) { e.preventDefault(); $('#playBtn').click(); }
  if (e.key === 'Escape' && !$('dialog[open]')) { if (lvOpen) closeLyrics(); else if (state.selectedId) closeInfo(); }
});

/* Puntjes-achtergrond in de speler: levendig tijdens het spelen, rustig op pauze */
(function playerDots() {
  const cv = $('#dots'), ctx = cv.getContext('2d'), S = 9, R = 1.25;
  let w = 0, h = 0, cols = 0, rows = 0, lv = new Float32Array(0), tg = new Float32Array(0), last = 0, t = 0;
  function size() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / S); rows = Math.ceil(h / S); lv = new Float32Array(cols * rows); tg = new Float32Array(cols * rows);
  }
  new ResizeObserver(size).observe(cv); size();
  function frame(ts) {
    requestAnimationFrame(frame);
    if (ts - last < 80 || document.hidden || !cols) return;
    last = ts;
    const playing = !audio.paused;
    t += playing ? 0.012 : 0.004;                       // trage golfbeweging
    for (let i = 0; i < lv.length; i++) {               // zacht aan- en uitgloeien
      tg[i] *= playing ? 0.975 : 0.985;
      lv[i] += (tg[i] - lv[i]) * 0.08;
    }
    const n = playing ? Math.max(1, Math.round(cols * 0.03)) : (Math.random() < 0.25 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const c = Math.floor(Math.random() * cols);
      const env = playing ? 0.3 + 0.7 * Math.abs(Math.sin(c * 0.06 + t) * Math.sin(c * 0.017 - t * 0.5)) : 0.6;
      if (Math.random() > env) continue;
      const r = Math.floor(Math.random() * rows), i = r * cols + c;
      tg[i] = Math.min(1, 0.6 + Math.random() * 0.4);
      if (playing && Math.random() < 0.5) { const j = i + (Math.random() < 0.5 ? 1 : cols); if (j < lv.length) tg[j] = Math.max(tg[j], 0.4 + Math.random() * 0.3); }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (lv[r * cols + c] < 0.05) ctx.fillRect(c * S + S / 2 - R, r * S + S / 2 - R, R * 2, R * 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = lv[r * cols + c]; if (v < 0.05) continue;
      ctx.fillStyle = `rgba(255,${110 + Math.round(70 * v)},${30 + Math.round(30 * v)},${(0.18 + 0.72 * v).toFixed(2)})`;
      ctx.fillRect(c * S + S / 2 - R, r * S + S / 2 - R, R * 2, R * 2);
    }
  }
  requestAnimationFrame(frame);
})();

/* Zijbalk in-/uitklappen (wordt onthouden) */
function setSidebar(mini) {
  document.body.classList.toggle('sb-mini', mini);
  localStorage.setItem('sbMini', mini ? '1' : '0');
  $('#sbToggle').innerHTML = ico(mini ? 'right' : 'left');
  $('#sbToggle').title = mini ? 'Menu uitklappen' : 'Menu inklappen';
}
$('#sbToggle').onclick = () => setSidebar(!document.body.classList.contains('sb-mini'));

(async function init() {
  setSidebar(localStorage.getItem('sbMini') != null ? localStorage.getItem('sbMini') === '1' : innerWidth < 1100);
  $$('[data-icon]').forEach(el => { el.innerHTML = ico(el.dataset.icon); });
  vol.value = localStorage.getItem('vol') ?? 1; audio.volume = +vol.value; setFill(vol); setFill(seek);
  try {
    db = await openDB();
    state.songs = (await getAll('songs')).map(norm);
    state.setlists = await getAll('setlists');
  } catch (err) {
    console.error(err); toast('Opslag is niet beschikbaar in deze browser');
  }
  render(); updatePlayer(); updateStorage();
  if (state.songs.some(s => GENERIC_PART.test((s.artist || "").trim()))) { await fixGenericArtists().catch(() => { }); render(); updatePlayer(); }
  setTimeout(autoFillCovers, 2500);
  window.addEventListener('online', () => autoFillCovers());
  (function tick() { checkTrimEnd(); syncLyrics(); edTick(); requestAnimationFrame(tick); })();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
