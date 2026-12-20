'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const S = { libType: 'mod', settings: {}, account: null, running: false, busy: false, pt: 'single', sel: null, worlds: [], servers: [], libPage: 0, libQuery: null, bundled: [] };

function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 't ' + kind; t.textContent = msg;
  $('#toast').appendChild(t);
  setTimeout(() => t.remove(), kind === 'bad' ? 7000 : 3800);
}
async function safe(fn, fallback) { try { return await fn(); } catch (e) { toast(e.message, 'bad'); return fallback; } }
const fmt = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'B' : String(n || 0));

// ------------------------------------------------------------ sayfalar
function go(page) {
  if (viewer) viewer.renderPaused = page !== 'play';
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === page));
  $$('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + page));
  if (page === 'library') { $('#libDesc').textContent = LIBTXT[S.libType][0]; renderInstalled(); if (S.libQuery === null) libSearch(true); }
  if (page === 'servers') renderServers();
  if (page === 'keys') renderKeys();
  if (page === 'perf') renderPerf();
  if (page === 'settings') renderSettings();
  if (page === 'play') { loadLists(); setTimeout(() => { resizeSkin(); paintHero(); }, 50); }
}
$$('#nav button').forEach(b => b.onclick = () => go(b.dataset.page));
$('#wmin').onclick = () => dz.win.min(); $('#wmax').onclick = () => dz.win.max(); $('#wclose').onclick = () => dz.win.close();

// ------------------------------------------------------------ arka plan ve kar
function applyBackground() {
  const f = S.settings.background;
  $('#bg').style.backgroundImage = f ? `linear-gradient(rgba(8,5,20,.25),rgba(8,5,20,.25)),url("file:///${f.replace(/\\/g, '/')}")` : '';
}
(function snow() {
  const c = $('#snow'), x = c.getContext('2d'); let w, h; const f = [];
  const size = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  size(); addEventListener('resize', size);
  for (let i = 0; i < 90; i++) f.push({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, s: 0.15 + Math.random() * 0.5, d: Math.random() * 6 });
  (function tick(t) {
    x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.75)';
    for (const p of f) {
      p.y += p.s * 0.0016; if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
      x.beginPath(); x.arc((p.x + Math.sin(t / 1800 + p.d) * 0.01) * w, p.y * h, p.r, 0, 7); x.fill();
    }
    requestAnimationFrame(tick);
  })(0);
})();

// ------------------------------------------------------------ 3B karakter
let viewer = null;
function defaultSkin() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  const R = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R('#e0b090', 0, 0, 32, 16); R('#4a2c1a', 8, 0, 16, 8); R('#4a2c1a', 0, 8, 32, 3);
  R('#fff', 10, 12, 2, 2); R('#fff', 20, 12, 2, 2); R('#3a2a8a', 11, 12, 1, 2); R('#3a2a8a', 21, 12, 1, 2);
  R('#7c5cff', 16, 16, 24, 16); R('#ff5ccf', 20, 20, 8, 2);
  R('#7c5cff', 40, 16, 16, 16); R('#e0b090', 44, 28, 8, 4);
  R('#2a2160', 0, 16, 16, 16); R('#7c5cff', 32, 48, 16, 16); R('#e0b090', 36, 60, 8, 4); R('#2a2160', 16, 48, 16, 16);
  return c;
}
function initViewer() {
  try {
    const canvas = $('#skin');
    viewer = new skinview3d.SkinViewer({ canvas, width: 520, height: 600, zoom: 0.46 });
    viewer.fov = 38;
    viewer.controls.enableZoom = false; viewer.controls.enablePan = false;
    viewer.animation = new skinview3d.IdleAnimation();
    viewer.animation.speed = 0.7;
    viewer.camera.position.set(-22, 12, 52);
    setSkin(null);
    followTag();
  } catch (e) { console.error(e); $('#dragHint').textContent = '3B önizleme açılamadı'; }
}
function followTag() {
  const tag = $('#tag');
  (function loop() {
    try {
      if (viewer && !viewer.renderPaused) {
        const v = viewer.camera.position.clone();
        viewer.playerObject.head.getWorldPosition(v);
        v.y += 9; v.project(viewer.camera);
        const r = $('#stage').getBoundingClientRect();
        tag.style.left = ((v.x * 0.5 + 0.5) * r.width) + 'px';
        tag.style.top = ((-v.y * 0.5 + 0.5) * r.height) + 'px';
        tag.style.transform = 'translate(-50%,-100%)';
      }
    } catch { /* etiket konumu isteğe bağlı */ }
    requestAnimationFrame(loop);
  })();
}
function setSkin(sk) {
  if (!viewer) return;
  if (sk) viewer.loadSkin(sk.dataUrl, { model: sk.model === 'slim' ? 'slim' : 'default' }).catch(() => viewer.loadSkin(defaultSkin()));
  else viewer.loadSkin(defaultSkin());
}
function resizeSkin() {
  if (!viewer) return; const r = $('#stage').getBoundingClientRect();
  if (r.width > 10 && r.height > 10) viewer.setSize(Math.round(r.width), Math.round(r.height));
}
addEventListener('resize', resizeSkin);

function headOf(skin) {
  if (!skin) return '';
  const img = new Image();
  return new Promise(res => { img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 8, 8, 8, 8, 0, 0, 32, 32); g.drawImage(img, 40, 8, 8, 8, 0, 0, 32, 32); res(c.toDataURL()); }; img.onerror = () => res(''); img.src = skin.dataUrl; });
}

async function refreshAccount() {
  const st = await dz.state(); S.settings = st.settings; S.account = st.account; S.running = st.running; S.bundled = st.bundled;
  $('#footV').textContent = `v${st.version} · Fabric ${S.settings.gameVersion}`; $('#verChipV').textContent = S.settings.gameVersion; $('#heroVerBig').textContent = S.settings.gameVersion;
  const a = S.account;
  $('#accName').textContent = a ? a.name : 'Giriş yap'; $('#tagName').textContent = a ? a.name : 'Misafir';
  const bd = $('#accBadge'); bd.textContent = a ? (a.offline ? 'Çevrimdışı' : 'Premium') : ''; bd.className = a && a.offline ? 'off' : '';
  $('#heroHi').textContent = a ? 'Hoş geldin, ' + a.name : 'Hoş geldin';
  $('#heroVer').textContent = 'Minecraft ' + S.settings.gameVersion;
  applyBackground(); paintHero();
  if (a) {
    const sk = await safe(() => dz.skin(), null); setSkin(sk);
    const head = (await headOf(sk || { dataUrl: defaultSkin().toDataURL() })) || PX; $('#accHead').src = head;
  } else { setSkin(null); $('#accHead').src = PX; }
}

// ------------------------------------------------------------ giriş penceresi
function modal(html) { $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
function login() {
  modal(`<h3>Giriş yap</h3>
    <p class="note">Microsoft hesabı satın alınmış Minecraft ister ve şifreli (online) sunucularda geçerlidir. Çevrimdışı hesap sadece isim ister; tek kişilik, LAN ve çevrimdışı (offline-mode) sunucular içindir.</p>
    <div class="modalrow" style="justify-content:stretch;flex-direction:column"><button id="lgMs">Microsoft ile giriş</button></div>
    <label style="margin-top:14px">Çevrimdışı isim<input id="lgName" maxlength="16" placeholder="Oyuncu adı (3-16 karakter)"></label>
    <div class="modalrow"><button class="ghost" id="lgCancel">İptal</button><button id="lgOff">Çevrimdışı gir</button></div>`);
  $('#lgCancel').onclick = closeModal;
  $('#lgMs').onclick = () => { closeModal(); msLogin(); };
  $('#lgOff').onclick = async () => {
    const a = await safe(() => dz.auth.offline($('#lgName').value), null);
    if (a) { closeModal(); toast('Çevrimdışı giriş: ' + a.name, 'good'); refreshAccount(); }
  };
  $('#lgName').onkeydown = e => { if (e.key === 'Enter') $('#lgOff').click(); };
  setTimeout(() => $('#lgName').focus(), 50);
}
async function msLogin() {
  if (!S.settings.clientId) { toast('Microsoft girişi için Ayarlar sayfasına Azure Client ID gir. Çevrimdışı giriş için gerekmez.', 'bad'); go('settings'); return; }
  const r = await safe(() => dz.auth.start(), null); if (!r) return;
  modal(`<h3>Microsoft ile giriş</h3><p>Açılan sayfada bu kodu gir:</p><div class="code">${esc(r.code)}</div><p class="note">Sayfa açılmadıysa: ${esc(r.url)}</p><div class="modalrow"><button class="ghost" id="lgCancel">İptal</button></div>`);
  $('#lgCancel').onclick = () => { dz.auth.cancel(); closeModal(); };
  try { await dz.auth.wait(); closeModal(); toast('Giriş yapıldı', 'good'); await refreshAccount(); }
  catch (e) { closeModal(); if (!/iptal/i.test(e.message)) toast(e.message, 'bad'); }
}
async function accClick() {
  if (S.account) { if (confirm('Hesaptan çıkış yapılsın mı?')) { await dz.auth.logout(); await refreshAccount(); } } else login();
}
$('#acc').onclick = accClick;
$('#heroFolder').onclick = () => dz.openFolder('game');
$('#heroConsole').onclick = () => $('#console').classList.toggle('hidden');
$('#conClose').onclick = () => $('#console').classList.add('hidden');
$('#conClear').onclick = () => { $('#conOut').textContent = ''; };

// ------------------------------------------------------------ oyna kartı
async function loadLists() {
  S.worlds = await safe(() => dz.worlds(), []); S.servers = await safe(() => dz.servers.list(), []);
  renderPlayCard();
}
const hue = str => { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const thumb = k => { const h = hue(k); return `background:linear-gradient(135deg,hsl(${h} 45% 24%),hsl(${(h + 50) % 360} 55% 12%)),repeating-linear-gradient(90deg,rgba(255,255,255,.04) 0 14px,transparent 14px 28px)`; };
const ago = ms => { if (!ms) return ''; const d = Math.floor((Date.now() - ms) / 864e5); return d < 1 ? 'bugün' : d + ' gün önce'; };
function renderPlayCard() {
  const recent = [...S.servers].sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
  const cards = [];
  for (const s of recent.slice(0, 2)) cards.push({ kind: 'Sunucu', icon: '🌐', title: s.name, sub: s.address + (s.lastPlayed ? ' · ' + ago(s.lastPlayed) : ''), key: s.address, play: { server: s.address } });
  for (const w of S.worlds.slice(0, 2)) cards.push({ kind: 'Dünya', icon: '⛏', title: w.name, sub: 'Tek kişilik · ' + ago(w.modified), key: w.name, play: { world: w.name } });
  const fill = [
    { kind: 'Sunucu', icon: '+', title: 'Sunucu ekle', sub: 'Şifreni kaydet, otomatik gir', act: () => { go('servers'); editServer(); } },
    { kind: 'Kütüphane', icon: '▦', title: 'Mod, shader, kaynak paketi', sub: 'Modrinth ve CurseForge', act: () => go('library') },
    { kind: 'Performans', icon: '⚡', title: 'FPS ayarları', sub: 'Hazır ayarlar, ekran kartı', act: () => go('perf') },
    { kind: 'Skin', icon: '👤', title: 'Skinini değiştir', sub: 'Ad ya da PNG ile', act: () => skinDialog() },
  ];
  for (const f of fill) { if (cards.length >= 4) break; cards.push({ ...f, action: true }); }
  S.jb = cards.slice(0, 4);
  $('#jb').innerHTML = S.jb.map((c, i) => `<div class="jc ${c.action ? 'act' : ''}" data-i="${i}" style="animation-delay:${i * 50}ms"><div class="th" style="${thumb(c.key || c.title)}">${c.action ? c.icon : ''}<span class="bd">${c.action ? '' : c.icon + ' '}${esc(c.kind)}</span></div><div class="tx"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></div></div>`).join('');
  $$('.jc').forEach(el => el.onclick = () => { const c = S.jb[+el.dataset.i]; if (c.act) c.act(); else if (!S.running) play(c.play); });
  $('#heroPlay').textContent = S.running ? 'DURDUR' : S.busy ? 'HAZIRLANIYOR…' : 'OYNA';
  $('#heroState').textContent = S.running ? 'Oyun çalışıyor' : S.busy ? 'Hazırlanıyor' : 'Oynamaya hazır';
}
$('#heroPlay').onclick = () => { closePm(); if (S.running) dz.stop(); else if (!S.busy) play({}); };
function closePm() { $('#pm').classList.add('hidden'); }
$('#heroMenu').onclick = e => {
  e.stopPropagation();
  const pm = $('#pm'); if (!pm.classList.contains('hidden')) { closePm(); return; }
  const row = (ic, t, sub, attr) => `<div class="it" ${attr}><span>${ic}</span><div><b>${esc(t)}</b><small>${esc(sub)}</small></div></div>`;
  pm.innerHTML = (S.worlds.length ? '<div class="g">Tek kişilik</div>' + S.worlds.map(w => row('⛏', w.name, 'Dünyayı aç', `data-w="${esc(w.name)}"`)).join('') : '')
    + (S.servers.length ? '<div class="g">Sunucular</div>' + S.servers.map(x => row('🌐', x.name, x.address, `data-s="${esc(x.address)}"`)).join('') : '')
    || '<div class="g">Henüz dünya veya sunucu yok</div>';
  pm.classList.remove('hidden');
};
$('#pm').onclick = e => { const it = e.target.closest('.it'); if (!it) return; closePm(); if (!S.running) play(it.dataset.w ? { world: it.dataset.w } : { server: it.dataset.s }); };
document.addEventListener('click', e => { if (!e.target.closest('#pm')) closePm(); });

// kahraman kartı arka planı: resim seçilmişse o, yoksa üretilen piksel manzara
function paintHero() {
  const c = $('#heroArt'), r = c.getBoundingClientRect(); if (r.width < 10) return;
  const f = S.settings.background;
  if (f) { c.style.display = 'none'; $('#herocard').style.background = `center/cover url("file:///${f.replace(/\\/g, '/')}")`; return; }
  if (startPhoto(c)) return;
  c.style.display = ''; $('#herocard').style.background = '#120d22';
  const W = Math.ceil(r.width / 6), H = Math.ceil(r.height / 6); c.width = W; c.height = H;
  const g = c.getContext('2d'); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1a1236'); sky.addColorStop(.6, '#2a1650'); sky.addColorStop(1, '#0d0818');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${.25 + rnd() * .5})`; g.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H * .6), 1, 1); }
  for (let layer = 0; layer < 3; layer++) {
    const base = H * (.55 + layer * .13), amp = 10 + layer * 8, col = ['#1d1240', '#150d30', '#0b0718'][layer];
    for (let x = 0; x < W; x += 4) {
      const hgt = base - Math.abs(Math.sin(x * .05 + layer * 2) * amp + Math.sin(x * .13 + layer) * amp * .5) - (rnd() > .85 ? 4 : 0);
      g.fillStyle = col; g.fillRect(x, Math.floor(hgt), 4, H);
      if (rnd() > .9) { g.fillStyle = ['#ff5ccf', '#9b6bff', '#6bd0ff'][layer]; g.globalAlpha = .75; g.fillRect(x + 1, Math.floor(hgt) + 3 + Math.floor(rnd() * 8), 2, 2); g.globalAlpha = 1; }
    }
  }
}
addEventListener('resize', () => setTimeout(paintHero, 50));

async function play(quick) {
  if (!S.account) { toast('Önce giriş yapmalısın.', 'bad'); login(); return; }
  S.busy = true; renderPlayCard(); showOverlay('Hazırlanıyor', 0, 'Başlıyor');
  try { await dz.play(quick); } catch (e) { toast(e.message, 'bad'); hideOverlay(); }
  S.busy = false; renderPlayCard();
}
function showOverlay(t, p, text) { $('#overlay').classList.remove('hidden'); $('#ovTitle').textContent = t; $('#ovBar').style.width = Math.round(p * 100) + '%'; $('#ovText').textContent = text || ''; }
function hideOverlay() { $('#overlay').classList.add('hidden'); }
$('#ovHide').onclick = hideOverlay;

const STAGES = { auth: 'Hesap', version: 'Sürüm', client: 'Minecraft', libs: 'Kütüphaneler', assets: 'Dosyalar', java: 'Java', mods: 'Modlar', run: 'Başlatma' };
dz.onProgress(p => { const frac = p.total ? p.done / p.total : 0; showOverlay(STAGES[p.stage] || 'Hazırlanıyor', Math.min(1, frac), `${p.text || ''}${p.total > 1 ? ` (${p.done}/${p.total})` : ''}`); });
dz.onStarted(() => { hideOverlay(); S.running = true; renderPlayCard(); toast('Oyun açıldı', 'good'); });
dz.onExit(e => { S.running = false; renderPlayCard(); toast(e.stopped ? 'Oyun durduruldu' : e.code === 0 ? 'Oyun kapandı' : `Oyun hata ile kapandı (kod ${e.code}). Konsolu aç.`, e.code && !e.stopped ? 'bad' : ''); if (e.code && !e.stopped) $('#console').classList.remove('hidden'); });
dz.onLog(l => { const o = $('#conOut'); o.textContent += l + '\n'; if (o.textContent.length > 60000) o.textContent = o.textContent.slice(-40000); o.scrollTop = o.scrollHeight; });
dz.onWarn(w => w.forEach(x => toast(x, 'bad')));

// ------------------------------------------------------------ kütüphane
const LIBTXT = {
  mod: ['Modrinth ve CurseForge\'dan Fabric uyumlu modlar. Gerekli bağımlılıklar kendiliğinden kurulur.', 'Mod ara (boş bırakırsan popüler olanlar)', 'Kurulu modlar', '.jar ekle'],
  resourcepack: ['Kaynak paketleri (texture pack). Kurunca oyunda kendiliğinden açık olur.', 'Kaynak paketi ara', 'Kurulu kaynak paketleri', '.zip ekle'],
  shader: ['Shader paketleri. Kurunca Iris ve Sodium kendiliğinden açılır, paket seçili gelir. Güçlü ekran kartı ister.', 'Shader ara', 'Kurulu shader paketleri', '.zip ekle'],
};
function setLibType(t) {
  S.libType = t; S.libQuery = null;
  $$('.libtabs button').forEach(b => b.classList.toggle('on', b.dataset.lt === t));
  const x = LIBTXT[t]; $('#libDesc').textContent = x[0]; $('#libQ').placeholder = x[1]; $('#libInstTitle').textContent = x[2]; $('#libAdd').textContent = x[3]; $('#libQ').value = '';
  $('#libRes').innerHTML = ''; renderInstalled(); libSearch(true);
}
$$('.libtabs button').forEach(b => b.onclick = () => setLibType(b.dataset.lt));
async function libSearch(reset) {
  if (reset) { S.libPage = 0; $('#libRes').innerHTML = ''; }
  S.libQuery = $('#libQ').value.trim();
  $('#libNote').textContent = 'Aranıyor…';
  const r = await safe(() => dz.lib.search({ source: $('#libSrc').value, query: S.libQuery, offset: S.libPage * 20, type: S.libType }), null);
  if (!r) { $('#libNote').textContent = ''; return; }
  $('#libNote').textContent = r.notes.join(' · ');
  const box = $('#libRes');
  box.insertAdjacentHTML('beforeend', r.results.map((m, i) => `<div class="mod" style="animation-delay:${i * 25}ms"><img src="${esc(m.icon)}" alt="" onerror="this.removeAttribute('src')"><div class="mi"><b>${esc(m.name)}<span class="src ${m.source}">${m.source === 'modrinth' ? 'Modrinth' : 'CurseForge'}</span></b><small>${esc(m.author)} · ${fmt(m.downloads)} indirme</small><p>${esc(m.summary)}</p></div><button class="mini ${m.installed ? 'ghost' : ''}" data-s="${m.source}" data-i="${esc(m.id)}">${m.installed ? 'Kurulu' : 'Kur'}</button></div>`).join(''));
  if (!r.results.length && S.libPage === 0) box.innerHTML = '<div class="empty">Sonuç yok.</div>';
  $('#libMore').classList.toggle('hidden', r.results.length < 15);
}
$('#libRes').addEventListener('click', async e => {
  const b = e.target.closest('button[data-i]'); if (!b || b.classList.contains('ghost')) return;
  b.textContent = 'Kuruluyor…'; b.disabled = true;
  const r = await safe(() => dz.lib.install({ source: b.dataset.s, id: b.dataset.i, type: S.libType }), null);
  if (r) { b.textContent = 'Kurulu'; b.classList.add('ghost'); toast(r.installed.length ? 'Kuruldu: ' + r.installed.join(', ') : 'Zaten kurulu', 'good'); (r.warnings || []).forEach(w => toast(w, 'bad')); renderInstalled(); }
  else { b.textContent = 'Kur'; }
  b.disabled = false;
});
$('#libGo').onclick = () => libSearch(true); $('#libQ').onkeydown = e => { if (e.key === 'Enter') libSearch(true); };
$('#libMore').onclick = () => { S.libPage++; libSearch(false); };
$('#libDir').onclick = () => dz.openFolder(S.libType === 'mod' ? 'mods' : S.libType === 'resourcepack' ? 'resourcepacks' : 'shaderpacks');
$('#libAdd').onclick = async () => { const n = await safe(() => dz.pickModJar(S.libType), 0); if (n) { toast(n + ' dosya eklendi', 'good'); renderInstalled(); } };
async function renderInstalled() {
  const l = await safe(() => dz.lib.list(S.libType), []);
  $('#libInst').innerHTML = l.length ? l.map(m => `<div class="inst ${m.enabled ? '' : 'off'}"><div class="sw ${m.enabled ? 'on' : ''}" data-f="${esc(m.file)}" data-e="${m.enabled ? 1 : 0}"></div><span class="nm" title="${esc(m.file)}">${esc(m.title)}</span><span class="src ${m.source}">${m.source === 'denezo' ? 'Denezo' : m.source === 'local' ? 'Yerel' : esc(m.source)}</span><button class="x" data-rm="${esc(m.file)}">✕</button></div>`).join('') : `<div class="empty">${S.libType === 'mod' ? 'Henüz kurulu mod yok. İlk oyunda gerekenler kurulur.' : 'Henüz kurulu paket yok.'}</div>`;
}
$('#libInst').addEventListener('click', async e => {
  const sw = e.target.closest('.sw'); const rm = e.target.closest('[data-rm]');
  if (sw) { await safe(() => dz.lib.toggle({ file: sw.dataset.f, enabled: sw.dataset.e !== '1', type: S.libType })); renderInstalled(); }
  if (rm && confirm('Bu dosya silinsin mi?')) { await safe(() => dz.lib.remove({ file: rm.dataset.rm, type: S.libType })); renderInstalled(); }
});

// ------------------------------------------------------------ sunucular
async function renderServers() {
  S.servers = await safe(() => dz.servers.list(), []);
  $('#srvList').innerHTML = S.servers.length ? S.servers.map(s => `<div class="srv"><div class="ic srv item" style="width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:linear-gradient(135deg,#3a5bd9,#5b2fd0)">🌐</div><div class="mi"><b>${esc(s.name)}</b><small>${esc(s.address)}</small><small>${s.hasPassword ? '<span class="badge">şifre kayıtlı</span>' : ''}${s.autoLogin ? '<span class="badge">otomatik giriş</span>' : ''}${s.autoRejoin ? '<span class="badge">yeniden bağlan</span>' : ''}</small></div><button class="mini" data-play="${esc(s.address)}">Gir</button><button class="mini ghost" data-edit="${s.id}">Düzenle</button><button class="x" data-del="${s.id}">✕</button></div>`).join('') : '<div class="empty">Henüz sunucu eklemedin.</div>';
  const s = S.settings; $('#arOn').checked = !!s.autoRejoin; $('#arDelay').value = s.rejoinDelay; $('#arMax').value = s.rejoinMax;
}
$('#srvList').addEventListener('click', async e => {
  const p = e.target.closest('[data-play]'), ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
  if (p) play({ server: p.dataset.play });
  if (ed) editServer(S.servers.find(x => x.id === ed.dataset.edit));
  if (del && confirm('Sunucu ve kayıtlı şifresi silinsin mi?')) { await safe(() => dz.servers.remove(del.dataset.del)); renderServers(); }
});
$('#srvAdd').onclick = () => editServer();
$('#arOn').onchange = () => dz.setSettings({ autoRejoin: $('#arOn').checked });
$('#arDelay').onchange = () => dz.setSettings({ rejoinDelay: +$('#arDelay').value });
$('#arMax').onchange = () => dz.setSettings({ rejoinMax: +$('#arMax').value });
function editServer(s) {
  s = s || { name: '', address: '', cmd: '/login', autoLogin: true, autoRejoin: true, hasPassword: false };
  modal(`<h3>${s.id ? 'Sunucuyu düzenle' : 'Sunucu ekle'}</h3>
    <label>Ad<input id="esName" value="${esc(s.name)}" placeholder="Vanilla Türkiye"></label>
    <label>Adres<input id="esAddr" value="${esc(s.address)}" placeholder="oyna.sunucum.com"></label>
    <label>Giriş komutu<input id="esCmd" value="${esc(s.cmd)}"></label>
    <label>Şifre ${s.hasPassword ? '<small>(kayıtlı, değiştirmek için yaz)</small>' : ''}<input id="esPw" type="password" placeholder="${s.hasPassword ? '••••••••' : 'boş bırakılabilir'}"></label>
    <label class="chk"><input type="checkbox" id="esAuto" ${s.autoLogin ? 'checked' : ''}> Girince şifreyi otomatik gönder</label>
    <label class="chk"><input type="checkbox" id="esRe" ${s.autoRejoin ? 'checked' : ''}> Düşersem otomatik yeniden bağlan</label>
    <p class="note">Şifre Windows hesabına bağlı olarak şifrelenir. Sunucuya girişte komutla gönderilir; sunucu yöneticisi şifreni görmez ama komutu görebilir, bu yüzden başka yerde kullandığın şifreyi kaydetme.</p>
    <div class="modalrow">${s.hasPassword ? '<button class="ghost" id="esShow">Şifreyi göster</button><button class="ghost" id="esClr">Şifreyi sil</button>' : ''}<button class="ghost" id="esCancel">İptal</button><button id="esSave">Kaydet</button></div>`);
  $('#esCancel').onclick = closeModal;
  if (s.hasPassword) { $('#esShow').onclick = async () => { const p = await safe(() => dz.servers.reveal(s.id), ''); toast('Şifre: ' + p); }; $('#esClr').onclick = async () => { await safe(() => dz.servers.save({ ...s, clearPassword: true })); closeModal(); renderServers(); loadLists(); }; }
  $('#esSave').onclick = async () => {
    const r = await safe(() => dz.servers.save({ id: s.id, name: $('#esName').value, address: $('#esAddr').value, cmd: $('#esCmd').value, password: $('#esPw').value, autoLogin: $('#esAuto').checked, autoRejoin: $('#esRe').checked }), null);
    if (r) { closeModal(); toast('Kaydedildi', 'good'); renderServers(); loadLists(); }
  };
}

// ------------------------------------------------------------ tuş atamaları
let capturing = null;
async function renderKeys() {
  const keys = await safe(() => dz.keys.get(), []); let grp = '';
  $('#keysList').innerHTML = keys.map(k => { const h = k.group !== grp ? `<div class="grp">${esc(k.group)}</div>` : ''; grp = k.group; return `${h}<div class="keyrow"><span>${esc(k.label)}</span><button data-id="${esc(k.id)}" class="${k.custom ? 'custom' : ''}">${esc(k.pretty)}</button></div>`; }).join('');
}
$('#keysList').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  if (capturing) capturing.btn.classList.remove('wait');
  capturing = { id: b.dataset.id, btn: b }; b.classList.add('wait'); b.textContent = 'Bir tuşa bas…';
});
async function finishCapture(key) {
  const c = capturing; capturing = null;
  if (!key) { renderKeys(); return; }
  await safe(() => dz.keys.set({ [c.id]: key })); renderKeys();
}
addEventListener('keydown', async e => {
  if (!capturing) return; e.preventDefault(); e.stopPropagation();
  if (e.code === 'Escape') return finishCapture(null);
  if (e.code === 'Delete') return finishCapture('key.keyboard.unknown');
  const k = await safe(() => dz.keys.code({ code: e.code }), null);
  if (!k) { toast('Bu tuş desteklenmiyor', 'bad'); return; }
  finishCapture(k);
}, true);
addEventListener('mousedown', async e => {
  if (!capturing || e.target.closest('button[data-id]')) return; e.preventDefault();
  const k = e.button > 0 ? await safe(() => dz.keys.code({ button: e.button }), null) : null;
  finishCapture(k);
}, true);
$('#keysReset').onclick = async () => { if (confirm('Tüm Denezo ve oyun tuşları varsayılana dönsün mü?')) { await safe(() => dz.keys.reset()); renderKeys(); } };

// ------------------------------------------------------------ ayarlar
async function renderSettings() {
  const st = await dz.state(); S.settings = st.settings; const s = st.settings;
  $('#ram').value = s.ramMb; $('#ramV').textContent = (s.ramMb / 1024).toFixed(1) + ' GB';
  $('#javaP').value = s.javaPath || ''; $('#closeL').checked = !!s.closeOnLaunch;
  $('#clientId').value = s.clientId || ''; $('#cfKey').value = s.curseforgeKey || '';
  $('#bundledOn').checked = !!s.bundled;
  $('#bundledNote').textContent = st.bundled.length ? '(' + st.bundled.join(', ') + ')' : '(pakette DenezoEsp jar yok, "Kütüphane > .jar ekle" ile ekle)';
  $('#secNote').textContent = st.account && st.account.protected === false ? 'Uyarı: Bu bilgisayarda şifreleme kullanılamıyor; oturum bilgisi yalnızca kodlanarak saklanıyor.' : '';
  const cat = await safe(() => dz.lib.catalog(), []);
  $('#modToggles').innerHTML = cat.filter(m => !m.required && !m.perf).map(m => `<label class="chk"><input type="checkbox" data-m="${m.id}" ${s.mods[m.id] ? 'checked' : ''}> ${esc(m.name)} <small>${esc(m.desc)}</small></label>`).join('') + '<label class="chk"><input type="checkbox" checked disabled> Fabric API <small>gerekli</small></label>';
}
const setv = (k, v) => dz.setSettings({ [k]: v });
$('#ram').oninput = () => { $('#ramV').textContent = ($('#ram').value / 1024).toFixed(1) + ' GB'; };
$('#ram').onchange = () => setv('ramMb', +$('#ram').value);
$('#javaP').onchange = () => setv('javaPath', $('#javaP').value.trim());
$('#javaPick').onclick = async () => { const p = await safe(() => dz.pickJava(), null); if (p) $('#javaP').value = p; };
$('#closeL').onchange = () => setv('closeOnLaunch', $('#closeL').checked);
$('#clientId').onchange = () => setv('clientId', $('#clientId').value.trim());
$('#cfKey').onchange = () => setv('curseforgeKey', $('#cfKey').value.trim());
$('#bundledOn').onchange = () => setv('bundled', $('#bundledOn').checked);
$('#modToggles').addEventListener('change', e => { const m = e.target.dataset.m; if (m) dz.setSettings({ mods: { [m]: e.target.checked } }); });
$('#bgPick').onclick = async () => { const f = await safe(() => dz.pickImage(), null); if (f) { S.settings.background = f; applyBackground(); } };
$('#bgClear').onclick = async () => { await dz.setSettings({ background: '' }); S.settings.background = ''; applyBackground(); };
$('#openMods').onclick = () => dz.openFolder('mods'); $('#openLogs').onclick = () => dz.openFolder('logs');

// ------------------------------------------------------------ performans
const PRESET_NOTE = { standard: 'Standart: oyun ayarlarına dokunulmaz.', balanced: 'Dengeli: G1 ayarı, 12 çizim mesafesi, FPS modları (Sodium, Lithium, FerriteCore, ModernFix).', max: 'Maksimum: tüm FPS modları, 8 çizim mesafesi, sınırsız FPS, düşük detay.' };
async function renderPerf() {
  const st = await dz.state(); S.settings = st.settings; const s = st.settings;
  $('#presetNote').textContent = PRESET_NOTE[s.perfPreset] || '';
  $$('[data-preset]').forEach(b => b.classList.toggle('ghost', b.dataset.preset !== s.perfPreset));
  $('#jvmProfile').value = s.jvmProfile; $('#tuneOn').checked = !!s.tuneOptions;
  $('#rd').value = s.renderDistance; $('#rdV').textContent = s.renderDistance;
  $('#sd').value = s.simDistance; $('#sdV').textContent = s.simDistance;
  $('#mf').value = s.maxFps; $('#mfV').textContent = s.maxFps >= 260 ? 'Sınırsız' : s.maxFps;
  $('#vsync').checked = !!s.vsync; $('#lowD').checked = !!s.lowDetail; $('#hiPri').checked = !!s.highPriority;
  $('#gpuPref').value = String(s.gpuPref || 0); $('#autoFix').checked = !!s.autoFixMods;
  const cat = await safe(() => dz.lib.catalog(), []);
  $('#perfMods').innerHTML = ['sodium', 'lithium'].map(id => cat.find(m => m.id === id)).concat(cat.filter(m => m.perf)).filter(Boolean)
    .map(m => `<label class="chk"><input type="checkbox" data-pm="${m.id}" ${s.mods[m.id] ? 'checked' : ''}> ${esc(m.name)} <small>${esc(m.desc)}</small></label>`).join('');
  const g = await safe(() => dz.perf.gpus(), []);
  $('#gpuList').textContent = g.length ? 'Algılanan: ' + g.join(' • ') : 'Ekran kartı algılanamadı (yalnızca Windows\'ta çalışır). Seçim Windows Grafik ayarlarına yazılır.';
}
$$('[data-preset]').forEach(b => b.onclick = async () => { await safe(() => dz.perf.preset(b.dataset.preset)); toast('Hazır ayar uygulandı'); renderPerf(); });
$('#jvmProfile').onchange = () => setv('jvmProfile', $('#jvmProfile').value);
$('#tuneOn').onchange = () => setv('tuneOptions', $('#tuneOn').checked);
$('#rd').oninput = () => { $('#rdV').textContent = $('#rd').value; }; $('#rd').onchange = () => setv('renderDistance', +$('#rd').value);
$('#sd').oninput = () => { $('#sdV').textContent = $('#sd').value; }; $('#sd').onchange = () => setv('simDistance', +$('#sd').value);
$('#mf').oninput = () => { $('#mfV').textContent = $('#mf').value >= 260 ? 'Sınırsız' : $('#mf').value; }; $('#mf').onchange = () => setv('maxFps', +$('#mf').value);
$('#vsync').onchange = () => setv('vsync', $('#vsync').checked);
$('#lowD').onchange = () => setv('lowDetail', $('#lowD').checked);
$('#hiPri').onchange = () => setv('highPriority', $('#hiPri').checked);
$('#gpuPref').onchange = () => setv('gpuPref', +$('#gpuPref').value);
$('#autoFix').onchange = () => setv('autoFixMods', $('#autoFix').checked);
$('#perfMods').addEventListener('change', e => { const m = e.target.dataset.pm; if (m) dz.setSettings({ mods: { [m]: e.target.checked } }); });
$('#doctorRun').onclick = async () => {
  $('#doctorOut').textContent = 'Kontrol ediliyor...';
  const r = await safe(() => dz.perf.doctor(true), null);
  if (!r) { $('#doctorOut').textContent = ''; return; }
  $('#doctorOut').innerHTML = `${r.scanned} mod tarandı, ${r.fixed} sorun düzeltildi.` + (r.issues.length ? '<ul>' + r.issues.map(i => `<li>${i.fixed ? '✔' : '⚠'} <b>${esc(i.mod)}</b>: ${esc(i.text)}</li>`).join('') + '</ul>' : ' Sorun yok.');
};

// ------------------------------------------------------------ başlangıç
initViewer();
$('#heroMods').onclick = () => go('library');
$('#heroSkin').onclick = () => skinDialog();
function skinDialog() {
  if (!S.account) { login(); return; }
  const off = S.account.offline;
  const s = S.settings;
  modal(`<h3>Skin</h3>
    <div class="skinprev"><img id="skHead" src="${$('#accHead').src}" alt=""><div><b>${esc(S.account.name)}</b><br><small class="note">${off ? 'Çevrimdışı hesap: skin burada kendi ekranında görünür. Çevrimdışı sunucuda başkalarının gördüğü skin sunucuya bağlıdır.' : 'Skin Microsoft hesabından gelir (skin değiştirmek için minecraft.net).'}</small></div></div>
    ${off ? `<label>Başka bir Minecraft adının skinini kullan<input id="skName" maxlength="16" value="${esc(s.skinName || '')}" placeholder="${esc(S.account.name)}"></label>
    <div class="modalrow wrap"><button id="skFind">Adı bul</button><button class="ghost" id="skFile">PNG dosyası seç</button><button class="ghost" id="skDef">Varsayılan</button></div>
    <label style="margin-top:10px">Kol modeli (PNG için)<select id="skModel"><option value="default">Klasik (Steve)</option><option value="slim">İnce (Alex)</option></select></label>
    <p class="note">PNG: 64x64 (veya eski 64x32). Skin dosyası bu bilgisayarda kalır.</p>` : ''}
    <div class="modalrow"><button id="skClose">Kapat</button></div>`);
  $('#skClose').onclick = closeModal;
  if (!off) return;
  $('#skModel').value = s.skinModel || 'default';
  const done = async msg => { await refreshAccount(); if (msg) toast(msg, 'good'); closeModal(); };
  $('#skFind').onclick = async () => { const n = $('#skName').value.trim() || S.account.name; if (await safe(() => dz.skinByName(n), null)) done('Skin bulundu: ' + n); };
  $('#skFile').onclick = async () => { if (await safe(() => dz.pickSkin(), false)) done('Skin yüklendi'); };
  $('#skDef').onclick = async () => { await safe(() => dz.skinReset()); done('Varsayılan skin'); };
  $('#skModel').onchange = async () => { await safe(() => dz.skinModel($('#skModel').value)); await refreshAccount(); };
}

refreshAccount().then(() => { loadLists(); resizeSkin(); });

// Denezo resmi: tüm resim sabit, sadece saç şeritleri dalgalanır
let photo = null, photoRaf = 0;
function startPhoto(c) {
  const H = window.TITLE_HAIR; if (!H) return false;
  c.style.imageRendering = 'auto'; c.style.display = '';
  $('#herocard').style.background = '#b9a8dc';
  if (!photo) {
    photo = { girl: new Image(), hair: new Image(), ok: 0, mx: 0.5, my: 0.5 };
    photo.girl.onload = photo.hair.onload = () => { photo.ok++; };
    photo.girl.src = 'assets/title_girl.jpg'; photo.hair.src = 'assets/title_hair.png';
    $('#herocard').addEventListener('mousemove', e => { const r = $('#herocard').getBoundingClientRect(); photo.mx = (e.clientX - r.left) / r.width; photo.my = (e.clientY - r.top) / r.height; });
  }
  const r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  cancelAnimationFrame(photoRaf);
  const g = c.getContext('2d');
  const frame = t => {
    photoRaf = requestAnimationFrame(frame);
    if (photo.ok < 2 || $('#page-play').classList.contains('on') === false) return;
    const sec = t / 1000, cw = c.width, ch = c.height;
    const sc = Math.max(cw / H.w, ch / H.h) * 1.02;
    const fx = cw - H.w * sc - photo.mx * 8 * dpr, fy = (ch - H.h * sc) / 2 - (photo.my - .5) * 6 * dpr;
    g.imageSmoothingQuality = 'high';
    g.drawImage(photo.girl, fx, fy, H.w * sc, H.h * sc);
    for (const [seg, row, x0, x1] of H.s) {
      const ty = row * H.strip, wgt = Math.max(.04, Math.min(1, (ty - 120) / 520)), amp = (seg === 0 ? 22 : 9) * wgt;
      const dx = Math.sin(sec * 1.7 + ty * .0052 + x0 * .0016) * amp + Math.sin(sec * .8 + ty * .003) * amp * .45;
      g.drawImage(photo.hair, x0, ty, x1 - x0, H.strip + 1, fx + (x0 + dx) * sc, fy + ty * sc, (x1 - x0) * sc, (H.strip + 1) * sc);
    }
  };
  photoRaf = requestAnimationFrame(frame);
  return true;
}
