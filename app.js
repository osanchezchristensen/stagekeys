'use strict';
const $ = s => document.querySelector(s);
const KEY = 'stagekeys.v1';
const uid = () => Math.random().toString(36).slice(2, 9);

const SEED = [
  ["Friday I'm in Love", 'The Cure', 'Wish', '3:34'],
  ['Santeria', 'Sublime', 'Sublime', '3:03'],
  ['Daughters', 'John Mayer', 'Heavier Things', '3:59', {
    key: 'Bm', bpm: '125', keys: 'Triplet feel (3 per beat).\nChords only: paste your lyrics in Edit.',
    chart: '[Intro]\nBm7  Em7  A7sus4  D   x2\n\n[Verse 1]\nBm7  Em7  A7sus4  D   x4\n\n[Chorus]\nBm7  E7  A7sus4  D   x4\n\n[Instrumental]\nBm7  Em7  A7sus4  D   x2\n\n[Verse 2]\nBm7  Em7  A7sus4  D   x2\n\n[Chorus]\nBm7  E7  A7sus4  D   x4\n\n[Bridge]\nD9  Gm  D\nDmaj7  Dsus2  Bm7\nEm7  D/F#  Gm11\nA7sus4  Bm7\n\n[Instrumental]\nBm7  E7  A7sus4  D\nBm7  E7  A7sus4\n\n[Interlude]\nD  Bm7  E7  A7sus4\nD  Bm7  E7  A7sus4  D\n\n[Chorus]\nBm7  E7  A7sus4  D   x4\n\n[Outro]\nBm7  E7  A7sus4  D   x2\n',
  }],
  ['Gravity', 'John Mayer', 'Continuum', '4:06'],
  ['I Never Lie', 'Zach Top', 'Cold Beer & Country Music', '3:45'],
  ['Lovesong', 'The Cure', 'Greatest Hits', '3:28'],
  ["Stacy's Mom", 'Fountains Of Wayne', 'Welcome Interstate Managers', '3:18'],
  ['Better Together', 'Jack Johnson', 'In Between Dreams', '3:28'],
  ['Drops of Jupiter (Tell Me)', 'Train', 'Drops Of Jupiter', '4:20'],
];
const mk = (t, a, al, d, extra) => Object.assign({ id: uid(), title: t, artist: a, album: al, dur: d, key: '', bpm: '', keys: '', chart: '', tr: 0, ink: [] }, extra);

function load() {
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && Array.isArray(j.songs) && j.songs.length) return j; } catch (e) {}
  return { songs: SEED.map(r => mk(...r)), cur: 0, set: { fs: 26, theme: 'dark', speed: 30 } };
}
let S = load();
S.set = Object.assign({ fs: 26, theme: 'dark', speed: 30 }, S.set);
let saveT;
function save(now) {
  clearTimeout(saveT);
  const go = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage full – tap Backup to export your data'); } };
  now ? go() : (saveT = setTimeout(go, 400));
}
const song = () => S.songs[S.cur];
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- chords & transpose ---------- */
const CH = /^[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M)?\d{0,2}(?:(?:maj|sus|add|dim|aug|b|#)\d{0,2})*(?:\/[A-G][#b]?)?$/;
const FILL = /^(?:\||-|–|x\d+|\(x\d+\)|N\.?C\.?|\/|\(|\))$/i;
const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function tChord(c, n) {
  if (!n) return c;
  return c.split('/').map(p => {
    const m = /^([A-G])([#b]?)(.*)$/.exec(p);
    if (!m) return p;
    const idx = (BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + n + 120) % 12;
    return ((n < 0 || m[2] === 'b') ? FL : SH)[idx] + m[3];
  }).join('/');
}
// A chord may be wrapped in parentheses, e.g. "(Bm7)", or a group like "(Bm7 E7)".
const PAREN = /^(\(?)(.+?)(\)?)$/;
const bare = w => PAREN.exec(w)[2];
function isChordLine(l) {
  if (!l.trim()) return false;
  let n = 0;
  for (const w of l.trim().split(/\s+/)) { if (CH.test(bare(w))) n++; else if (!FILL.test(w)) return false; }
  return n > 0;
}
function tLine(l, n) {
  if (!n) return l;
  let out = '';
  l.replace(/\S+/g, (tok, s) => {
    const t = tok.replace(PAREN, (m, a, c, b) => CH.test(c) ? a + tChord(c, n) + b : m);
    if (out.length < s) out += ' '.repeat(s - out.length); else if (out.length) out += ' ';
    out += t; return tok;
  });
  return out;
}
const SECT = /^\s*(intro|verse|chorus|pre-?chorus|bridge|outro|solo|instrumental|interlude|tag|hook)\b[ \d:()\-a-z]*$/i;
function seg(ch, tx) { return `<span class="sg"><span class="ch">${ch ? esc(ch) : '&nbsp;'}</span><span class="tx">${tx ? esc(tx) : '&nbsp;'}</span></span>`; }
function renderChart(s) {
  const n = s.tr || 0, out = [];
  for (const raw of s.chart.split('\n')) {
    const l = raw.replace(/\s+$/, '');
    if (!l.trim()) { out.push('<div class="gap"></div>'); continue; }
    const sec = /^\s*\[([^\]]+)\]\s*:?\s*$/.exec(l);
    if (sec && !CH.test(sec[1].trim())) { out.push(`<div class="sec">${esc(sec[1])}</div>`); continue; }
    if (l.length < 32 && SECT.test(l) && !isChordLine(l)) { out.push(`<div class="sec">${esc(l.trim().replace(/:$/, ''))}</div>`); continue; }
    if (/\[[^\]]+\]/.test(l)) {
      const p = l.split(/\[([^\]]+)\]/);
      let h = '<div class="cp">';
      if (p[0]) h += seg('', p[0]);
      for (let i = 1; i < p.length; i += 2) { const c = p[i].trim(); h += seg(CH.test(c) ? tChord(c, n) : p[i], p[i + 1] || ''); }
      out.push(h + '</div>'); continue;
    }
    if (isChordLine(l)) { out.push(`<div class="cl">${esc(tLine(l, n))}</div>`); continue; }
    out.push(`<div class="ly">${esc(l)}</div>`);
  }
  return out.join('');
}


/* ---------- piano chord diagrams ---------- */
function chordPitches(name) {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(name);
  if (!m) return null;
  const pcOf = (l, a) => (BASE[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12) % 12;
  const root = pcOf(m[1], m[2]), s = m[3], bass = m[4] ? pcOf(m[4], m[5]) : null;
  const min = /^(min|m(?!aj))/.test(s), dim = /^(dim|°)/.test(s), aug = /^(aug|\+)/.test(s), maj = /maj|M(?=\d)/.test(s);
  let third = (min || dim) ? 3 : 4, fifth = dim ? 6 : aug ? 8 : 7;
  if (/sus2/.test(s)) third = 2; else if (/sus/.test(s)) third = 5;
  if (/b5/.test(s)) fifth = 6; if (/#5/.test(s)) fifth = 8;
  let iv = s === '5' ? [0, 7] : [0, third, fifth];
  const num = /(13|11|9|7|6)/.exec(s.replace(/b5|#5|b9|#9|add\d+|sus\d?/g, ''));
  const sev = maj ? 11 : 10;
  if (num) {
    if (num[1] === '6') iv.push(9);
    else if (num[1] === '7') iv.push(dim && !/b5/.test(s) ? 9 : sev);
    else if (num[1] === '9') iv.push(sev, 14);
    else if (num[1] === '11') iv.push(sev, 14, 17);
    else if (num[1] === '13') iv.push(sev, 14, 21);
  }
  if (/add9/.test(s)) iv.push(14); if (/add11/.test(s)) iv.push(17);
  if (/b9/.test(s)) iv.push(13); if (/#9/.test(s)) iv.push(15);
  let ps = iv.map(i => root + i);
  if (bass !== null) { ps = ps.map(p => { while (p < bass) p += 12; return p; }); ps.push(bass); }
  ps = [...new Set(ps)].sort((a, b) => a - b);
  if (ps[0] >= 12) ps = ps.map(p => p - 12);
  ps = [...new Set(ps.map(p => p >= 24 ? p - 12 : p))].sort((a, b) => a - b);
  const r = ps.find(p => p % 12 === root);
  return { ps, r: bass !== null ? null : r };
}
const WHITE_IDX = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 }, BLACK_AT = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };
function pianoSvg(c) {
  let s = '<svg viewBox="0 0 140 54" class="pk">';
  for (let i = 0; i < 14; i++) s += `<rect x="${i * 10}" y="0" width="10" height="54" class="wk"/>`;
  for (let o = 0; o < 2; o++) for (const k of [1, 2, 4, 5, 6]) s += `<rect x="${(o * 7 + k) * 10 - 3.4}" y="0" width="6.8" height="32" class="bk"/>`;
  for (const p of c.ps) {
    const o = Math.floor(p / 12), pc = p % 12;
    const white = pc in WHITE_IDX, x = white ? (o * 7 + WHITE_IDX[pc]) * 10 + 5 : (o * 7 + BLACK_AT[pc]) * 10, y = white ? 45 : 24;
    s += `<circle cx="${x}" cy="${y}" r="3.6" class="dt${p === c.r ? ' r' : ''}"/>`;
  }
  return s + '</svg>';
}
function songChords(s) {
  const seen = new Set(), out = [], n = s.tr || 0;
  const add = c => { c = tChord(c, n); if (!seen.has(c)) { seen.add(c); out.push(c); } };
  for (const l of s.chart.split('\n')) {
    if (/\[[^\]]+\]/.test(l)) l.replace(/\[([^\]]+)\]/g, (m, c) => { c = c.trim(); if (CH.test(c)) add(c); return m; });
    else if (isChordLine(l)) l.trim().split(/\s+/).map(bare).forEach(w => CH.test(w) && add(w));
  }
  return out;
}
function renderChordBar() {
  const bar = $('#chordbar'), list = S.set.chords === false ? [] : songChords(song());
  $('#chBtn').classList.toggle('on', S.set.chords !== false);
  bar.style.display = list.length ? 'flex' : 'none';
  bar.style.setProperty('--cw', (S.set.cw || 124) + 'px');
  bar.innerHTML = list.map(c => { const p = chordPitches(c); return p ? `<div class="cc"><b>${esc(c)}</b>${pianoSvg(p)}</div>` : ''; }).join('');
}

/* ---------- UI render ---------- */
let mode = 'perform';
function renderList() {
  $('#list').innerHTML = S.songs.map((s, i) => `<li data-i="${i}" class="${i === S.cur ? 'cur' : ''}"><span class="n">${i + 1}</span><div><div class="t">${esc(s.title)}</div><div class="a">${esc(s.artist)}${s.dur ? ' · ' + esc(s.dur) : ''}</div></div><span class="dot ${s.chart.trim() ? 'has' : ''}"></span></li>`).join('');
}
function renderSong() {
  const s = song();
  $('#tTitle').textContent = s.title || 'Untitled';
  const bits = [s.artist];
  if (s.key) bits.push('Key ' + (CH.test(s.key.trim()) ? tChord(s.key.trim(), s.tr || 0) : s.key));
  if (s.bpm) bits.push(s.bpm + ' BPM');
  $('#tSub').textContent = bits.filter(Boolean).join(' · ');
  $('#keysbox').textContent = s.keys || '';
  $('#chart').innerHTML = s.chart.trim() ? renderChart(s) : '<div id="empty">No chart yet.<br>Tap <b>Edit</b> and paste in your chords + lyrics and keyboard notes.</div>';
  $('#trLbl').textContent = 'Key ' + (s.tr > 0 ? '+' : '') + (s.tr || '±0');
  document.documentElement.style.setProperty('--fs', fsOf(s) + 'px');
  document.documentElement.dataset.theme = S.set.theme;
  $('#spd').value = S.set.speed;
  renderList(); renderChordBar();
  requestAnimationFrame(sizeInk);
}
function fillEditor() {
  const s = song();
  $('#eTitle').value = s.title; $('#eArtist').value = s.artist; $('#eAlbum').value = s.album; $('#eDur').value = s.dur;
  $('#eKey').value = s.key; $('#eBpm').value = s.bpm; $('#eKeys').value = s.keys; $('#eChart').value = s.chart;
}
function setMode(m) {
  mode = m;
  $('#mPerform').classList.toggle('on', m === 'perform'); $('#mEdit').classList.toggle('on', m === 'edit');
  $('#view').style.display = m === 'perform' ? '' : 'none';
  $('#tools').style.display = m === 'perform' ? '' : 'none';
  $('#editor').style.display = m === 'edit' ? 'block' : 'none';
  if (m === 'edit') { stopScroll(); setInk(false); fillEditor(); } else { renderSong(); wake(); remindBackup(); }
}
function select(i) {
  S.cur = Math.max(0, Math.min(S.songs.length - 1, i)); save();
  stopScroll(); if (mode === 'edit') fillEditor(); renderSong();
  $('#view').scrollTop = 0;
  if (innerWidth <= 820) $('#side').classList.add('hide');
}

/* ---------- events ---------- */
$('#list').addEventListener('click', e => { const li = e.target.closest('li'); if (li) select(+li.dataset.i); });
$('#menuBtn').onclick = () => $('#side').classList.toggle('hide');
$('#prevBtn').onclick = () => select(S.cur - 1);
$('#nextBtn').onclick = () => select(S.cur + 1);
$('#mPerform').onclick = () => setMode('perform');
$('#mEdit').onclick = () => setMode('edit');
$('#doneEdit').onclick = () => setMode('perform');
// Each song keeps its own font size (song.fs). Songs never resized use the default, S.set.fs.
const fsOf = s => s.fs || S.set.fs;
const fontSize = d => { const s = song(); s.fs = Math.max(12, Math.min(72, fsOf(s) + d)); save(); renderSong(); };
$('#fsUp').onclick = () => fontSize(2); $('#fsDn').onclick = () => fontSize(-2);
$('#trUp').onclick = () => { const s = song(); s.tr = ((s.tr || 0) + 1 + 12) % 12; if (s.tr > 6) s.tr -= 12; changed(s.id + ':tr'); renderSong(); };
$('#trDn').onclick = () => { const s = song(); s.tr = ((s.tr || 0) - 1 + 12) % 12; if (s.tr > 6) s.tr -= 12; changed(s.id + ':tr'); renderSong(); };
$('#chBtn').onclick = () => { S.set.chords = S.set.chords === false; save(); renderChordBar(); };
// Chord diagram width in px (default 124). The bar's height changes, so re-fit the ink layer too.
const chordSize = d => { S.set.cw = Math.max(84, Math.min(244, (S.set.cw || 124) + d)); save(); renderChordBar(); requestAnimationFrame(sizeInk); };
$('#cwUp').onclick = () => chordSize(20); $('#cwDn').onclick = () => chordSize(-20);
$('#themeBtn').onclick = () => { S.set.theme = S.set.theme === 'dark' ? 'light' : 'dark'; save(); renderSong(); };
$('#spd').oninput = e => { S.set.speed = +e.target.value; save(); };

$('#eChart').addEventListener('input', e => {
  const t = e.target; if (/\[\/?(ch|tab)\]/.test(t.value)) { const p = t.selectionStart; t.value = t.value.replace(/\[\/?(ch|tab)\]/g, ''); t.selectionStart = t.selectionEnd = Math.min(p, t.value.length); }
});
[['eTitle', 'title'], ['eArtist', 'artist'], ['eAlbum', 'album'], ['eDur', 'dur'], ['eKey', 'key'], ['eBpm', 'bpm'], ['eKeys', 'keys'], ['eChart', 'chart']]
  .forEach(([id, k]) => $('#' + id).addEventListener('input', e => { song()[k] = e.target.value; changed(song().id + ':edit'); renderList(); }));
$('#tmpl').onclick = () => {
  const ta = $('#eChart');
  if (ta.value.trim() && !confirm('Replace the current chart with the example?')) return;
  ta.value = '[Intro]\nG   D   Em   C\n\n[Verse 1]\nG           D\nSample words go on this line\nEm          C\nWith the chords sitting above\n\n[Chorus]\n[G]Or write them [D]inline like [Em]this, between [C]brackets\n';
  song().chart = ta.value; changed(song().id + ':edit'); renderList();
};
$('#addSong').onclick = () => { S.songs.push(mk('New song', '', '', '')); S.cur = S.songs.length - 1; changed(); save(true); setMode('edit'); renderList(); renderSong(); fillEditor(); $('#eTitle').focus(); $('#eTitle').select(); };
$('#delSong').onclick = () => { if (S.songs.length < 2) return toast('Keep at least one song'); if (!confirm('Delete "' + song().title + '"? Its notes and pencil marks go too.')) return; S.songs.splice(S.cur, 1); S.cur = Math.min(S.cur, S.songs.length - 1); changed(); save(true); fillEditor(); renderSong(); };
const move = d => { const j = S.cur + d; if (j < 0 || j >= S.songs.length) return; [S.songs[S.cur], S.songs[j]] = [S.songs[j], S.songs[S.cur]]; S.cur = j; changed('order'); save(true); renderList(); };
$('#mvUp').onclick = () => move(-1); $('#mvDn').onclick = () => move(1);

$('#exportBtn').onclick = () => {
  backedUp();
  const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b);
  a.download = 'stagekeys-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
$('#importBtn').onclick = () => $('#importFile').click();

/* ---------- backup reminder ---------- */
// S.bk = { at: last backup time, n: changes since then, first: time of the first change since then,
//          snooze: no reminder before this time }. A change is counted once per song and kind
// (chart/notes edit, pencil, transpose) per app session, so a long edit counts as one.
const DAY = 864e5, counted = new Set();
const bk = () => (S.bk = Object.assign({ at: 0, n: 0, first: 0, snooze: 0 }, S.bk));
function changed(key) {
  if (key) { if (counted.has(key)) return save(); counted.add(key); }
  const b = bk(); b.n++; if (!b.first) b.first = Date.now(); save(); bkDot();
}
function bkDot() { $('#exportBtn').classList.toggle('due', bk().n > 0); }
// Shown on opening the app, on leaving Edit, and on putting the Pencil down; never while auto-scrolling.
function remindBackup() {
  const b = bk(), now = Date.now();
  if (!b.n || playing || now < b.snooze || (b.n < 5 && now - b.first < 7 * DAY)) return;
  const since = b.at ? 'since your last backup (' + new Date(b.at).toLocaleDateString() + ')' : 'and no backup yet';
  $('#bkMsg').textContent = `${b.n} change${b.n > 1 ? 's' : ''} ${since}. iPad browsers can clear saved data, so save a backup file.`;
  $('#bkBanner').hidden = false;
}
function backedUp() {
  Object.assign(bk(), { at: Date.now(), n: 0, first: 0, snooze: 0 }); counted.clear();
  $('#bkBanner').hidden = true; bkDot(); save(true);
}
$('#bkNow').onclick = () => $('#exportBtn').click();
$('#bkLater').onclick = () => { bk().snooze = Date.now() + DAY; save(); $('#bkBanner').hidden = true; };
$('#importFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const j = JSON.parse(await f.text()); if (!j.songs || !j.songs.length) throw 0; if (!confirm('Replace everything in this app with the backup?')) return; S = j; S.set = Object.assign({ fs: 26, theme: 'dark', speed: 30 }, S.set); S.cur = 0; backedUp(); renderSong(); toast('Restored'); }
  catch (x) { toast('That file is not a StageKeys backup'); }
  e.target.value = '';
};

/* ---------- auto-scroll + page-turner keys ---------- */
let playing = false, pos = 0, last = 0, lastSet = 0;
function frame(t) {
  if (!playing) return;
  const v = $('#view'), dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (Math.abs(v.scrollTop - lastSet) > 2) pos = v.scrollTop;
  pos += S.set.speed * dt; v.scrollTop = pos; lastSet = v.scrollTop;
  if (v.scrollTop + v.clientHeight >= v.scrollHeight - 2) return stopScroll();
  requestAnimationFrame(frame);
}
function startScroll() { playing = true; const v = $('#view'); pos = lastSet = v.scrollTop; last = performance.now(); $('#playBtn').classList.add('on'); $('#playBtn').textContent = '❚❚ Pause'; requestAnimationFrame(frame); }
function stopScroll() { playing = false; $('#playBtn').classList.remove('on'); $('#playBtn').textContent = '▶ Scroll'; }
$('#playBtn').onclick = () => playing ? stopScroll() : startScroll();
addEventListener('keydown', e => {
  if (mode !== 'perform' || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const v = $('#view'), h = v.clientHeight * 0.85;
  if (['PageDown', 'ArrowRight', 'ArrowDown', ' '].includes(e.key)) { v.scrollBy({ top: h, behavior: 'smooth' }); e.preventDefault(); }
  else if (['PageUp', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { v.scrollBy({ top: -h, behavior: 'smooth' }); e.preventDefault(); }
});

/* ---------- screen wake lock ---------- */
let wl = null;
async function wake() { try { if (navigator.wakeLock && mode === 'perform') wl = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

/* ---------- Apple Pencil ink layer ---------- */
const ink = $('#ink'), ctx = ink.getContext('2d'), view = $('#view');
let tool = { on: false, c: '#ff3b30', w: 2.6, a: 1, e: false, penOnly: true }, curStroke = null, scrolling = null, raf = 0;
function sizeInk() {
  const p = $('#page'), W = p.clientWidth, H = p.offsetHeight, d = devicePixelRatio || 1;
  if (ink.clientWidth === W && ink.clientHeight === H && ink.width === Math.round(W * d)) return redraw();
  ink.style.width = W + 'px'; ink.style.height = H + 'px'; ink.width = Math.round(W * d); ink.height = Math.round(H * d);
  redraw();
}
/* Saved marks are anchored to the chart line they were drawn on, so they follow the text
   when font size, transpose or screen width change. A saved point is [line, x, y]:
   line = index of the chart line (-1 = keys box), x = distance from the chart's left edge,
   y = distance below that line's top, both in units of the font size.
   s.f is the font size the stroke was drawn at (scales the pen width). */
function layout() {
  const kb = $('#keysbox'), ch = $('#chart'), A = [];
  if (kb.offsetHeight) A.push([-1, kb.offsetTop]);
  for (let i = 0; i < ch.children.length; i++) A.push([i, ch.children[i].offsetTop]);
  return { A, top: new Map(A), fs: fsOf(song()), left: ch.offsetLeft };
}
const r3 = v => Math.round(v * 1000) / 1000;
function toAnchor(x, y, L) {
  let a = L.A[0];
  for (const b of L.A) { if (b[1] <= y) a = b; else break; }
  return [a[0], r3((x - L.left) / L.fs), r3((y - a[1]) / L.fs)];
}
function fromAnchor(q, L) {
  let t = L.top.get(q[0]);
  if (t === undefined) t = q[0] < 0 ? L.A[0][1] : L.A[L.A.length - 1][1]; // keys box removed / chart got shorter
  return [L.left + q[1] * L.fs, t + q[2] * L.fs];
}
// Marks from before v3 were saved as [x as a fraction of page width, y in px]; convert them once.
function migrateInk(s, L) {
  if (!(s.ink || []).some(st => st.p[0].length === 2)) return;
  const W = ink.clientWidth;
  s.ink.forEach(st => { if (st.p[0].length === 2) { st.p = st.p.map(([x, y]) => toAnchor(x * W, y, L)); st.f = L.fs; } });
  save();
}
function drawStroke(st, L) {
  const live = st === curStroke, p = live ? st.p : st.p.map(q => fromAnchor(q, L));
  ctx.globalCompositeOperation = st.e ? 'destination-out' : 'source-over';
  ctx.globalAlpha = st.e ? 1 : st.a; ctx.strokeStyle = st.c; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = live ? st.w : st.w * L.fs / (st.f || L.fs);
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
  ctx.stroke();
}
function redraw() {
  const d = devicePixelRatio || 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ink.width, ink.height); ctx.setTransform(d, 0, 0, d, 0, 0);
  if (!view.offsetParent || !ink.clientWidth) return; // hidden (Edit mode): no layout to anchor to
  const L = layout(); if (!L.A.length) return;
  migrateInk(song(), L);
  (song().ink || []).forEach(st => drawStroke(st, L)); if (curStroke) drawStroke(curStroke, L);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
const sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; redraw(); }); };
new ResizeObserver(sizeInk).observe($('#page'));
const pt = e => { const r = ink.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; // page px while drawing; anchored on pen-up
ink.addEventListener('pointerdown', e => {
  if (!tool.on) return;
  ink.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch' && tool.penOnly) { stopScroll(); scrolling = { y: e.clientY, t: view.scrollTop }; return; }
  e.preventDefault(); stopScroll();
  curStroke = { c: tool.c, w: tool.e ? 22 : tool.w, a: tool.a, e: tool.e, p: [pt(e)] }; sched();
});
ink.addEventListener('pointermove', e => {
  if (scrolling) { view.scrollTop = scrolling.t - (e.clientY - scrolling.y); return; }
  if (!curStroke) return;
  (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => curStroke.p.push(pt(ev))); sched();
});
const endStroke = () => {
  if (scrolling) { scrolling = null; return; }
  if (!curStroke) return;
  if (curStroke.p.length === 1) curStroke.p.push(curStroke.p[0]);
  const st = curStroke, L = layout(); curStroke = null;
  st.p = st.p.map(([x, y]) => toAnchor(x, y, L)); st.f = L.fs;
  (song().ink = song().ink || []).push(st); changed(song().id + ':ink'); sched();
};
ink.addEventListener('pointerup', endStroke); ink.addEventListener('pointercancel', endStroke);
ink.addEventListener('contextmenu', e => e.preventDefault());

function setInk(on) {
  tool.on = on; $('#penBtn').classList.toggle('on', on); $('#inkTools').classList.toggle('show', on); view.classList.toggle('inking', on);
}
$('#penBtn').onclick = () => { setInk(!tool.on); if (!tool.on) remindBackup(); };
document.querySelectorAll('.dotc').forEach(b => b.onclick = () => {
  tool.c = b.dataset.c; tool.e = false; tool.a = b.dataset.hl ? 0.35 : 1; tool.w = b.dataset.hl ? 20 : 2.6;
  document.querySelectorAll('.dotc').forEach(x => x.classList.toggle('sel', x === b)); $('#eraser').classList.remove('on');
});
document.querySelector('.dotc').classList.add('sel');
$('#eraser').onclick = () => { tool.e = !tool.e; $('#eraser').classList.toggle('on', tool.e); if (tool.e) document.querySelectorAll('.dotc').forEach(x => x.classList.remove('sel')); };
$('#undo').onclick = () => { (song().ink || []).pop(); changed(song().id + ':ink'); redraw(); };
$('#clearInk').onclick = () => { if ((song().ink || []).length && confirm('Erase all pencil marks on this song?')) { song().ink = []; changed(song().id + ':ink'); redraw(); } };
$('#penOnly').onclick = () => { tool.penOnly = !tool.penOnly; $('#penOnly').classList.toggle('on', tool.penOnly); toast(tool.penOnly ? 'Only the Pencil draws; fingers scroll' : 'Fingers draw too'); };

/* ---------- print / PDF (paper backup) ---------- */
// Page 1: the setlist. Then one page per song that has a chart or keys notes, transposed as set.
// Pencil marks are not printed.
function buildPrint() {
  const key = s => !s.key ? '' : CH.test(s.key.trim()) ? tChord(s.key.trim(), s.tr || 0) : s.key;
  const secs = d => { const m = /^(\d+):(\d\d)$/.exec((d || '').trim()); return m ? +m[1] * 60 + +m[2] : 0; };
  const total = S.songs.reduce((t, s) => t + secs(s.dur), 0);
  const rows = S.songs.map((s, i) => `<tr><td class="n">${i + 1}</td><td><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></td><td>${esc(key(s))}</td><td class="r">${esc(s.bpm)}</td><td class="r">${esc(s.dur)}</td></tr>`).join('');
  const meta = s => [s.artist, s.key && 'Key ' + key(s) + (s.tr ? ` (transposed ${s.tr > 0 ? '+' : ''}${s.tr})` : ''), s.bpm && s.bpm + ' BPM', s.dur].filter(Boolean).map(esc).join(' · ');
  const pages = S.songs.map((s, i) => (s.chart.trim() || s.keys.trim()) ? `<section class="psong"><h2>${i + 1}. ${esc(s.title)}</h2><div class="pmeta">${meta(s)}</div>${s.keys.trim() ? `<div class="pkeys">${esc(s.keys)}</div>` : ''}<div class="chart">${s.chart.trim() ? renderChart(s) : ''}</div></section>` : '').join('');
  $('#print').innerHTML = `<h1>Setlist</h1><div class="pdate">${new Date().toLocaleDateString()} · ${S.songs.length} songs${total ? ' · ' + Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0') + ' total' : ''}</div>` +
    `<table><thead><tr><th class="n">#</th><th>Song</th><th>Key</th><th class="r">BPM</th><th class="r">Length</th></tr></thead><tbody>${rows}</tbody></table>` + pages;
}
addEventListener('beforeprint', buildPrint); // also covers Ctrl/Cmd+P
$('#printBtn').onclick = () => { stopScroll(); buildPrint(); print(); };

/* ---------- boot ---------- */
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
if (innerWidth <= 820) $('#side').classList.add('hide');
renderSong(); wake(); bkDot(); remindBackup();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
