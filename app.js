// Prêmio Winner's Melhores do Ano · site
// Modo real: Firebase (Auth Google + Firestore). Sem config.js preenchido: modo demonstração.
const IG = 'https://www.instagram.com/winnersvolei/';
const POS = [
  { id: 'ponteiro', n: 'Ponteiro', d: 'Ataque pela entrada e passe firme.' },
  { id: 'oposto', n: 'Oposto', d: 'A bola decisiva vai pra ele.' },
  { id: 'central', n: 'Central', d: 'Bloqueio e bola de tempo.' },
  { id: 'levantador', n: 'Levantador', d: 'Quem levanta e pensa o jogo.' },
  { id: 'libero', n: 'Líbero', d: 'Defesa e passe de outro planeta.' },
  { id: 'tecnico', n: 'Técnico', d: 'Campeão ou pódio em 2026.' }];
const FASES = { peneira: 'Peneira', peneira2: 'Peneira 2', final: 'Final' };
const posN = id => (POS.find(p => p.id === id) || {}).n || id;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = u => (typeof u === 'string' && u.startsWith('data:image/')) ? u : '';
const ini = n => String(n || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const CORES = ['#6d8240', '#4d5c2c', '#8a7a3a', '#5b6e33', '#3f4b24', '#7a8f4a'];
const cor = id => CORES[[...String(id)].reduce((s, c) => s + c.charCodeAt(0), 0) % CORES.length];
const avatar = (a, cls = 'av', style = '') => img(a.foto)
  ? `<div class="${cls}" style="${style}background:#ddd url('${img(a.foto)}') center/cover"></div>`
  : `<div class="${cls}" style="${style}">${esc(ini(a.nome))}</div>`;

/* ---------- camada de dados ---------- */
let API;
async function firebaseAPI(cfg) {
  const V = '11.0.2', B = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, A, F] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
  const app = initializeApp(cfg), auth = A.getAuth(app), db = F.getFirestore(app);
  const { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, orderBy } = F;
  const all = async c => (await getDocs(collection(db, c))).docs.map(d => ({ id: d.id, ...d.data() }));
  return {
    demo: false,
    onAuth: cb => A.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email } : null)),
    login: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    logout: () => A.signOut(auth),
    config: async () => { const s = await getDoc(doc(db, 'config', 'premio')); return s.exists() ? s.data() : {}; },
    atletas: () => all('atletas'),
    grupos: () => all('grupos'),
    meusVotos: async uid => (await getDocs(query(collection(db, 'votos'), where('uid', '==', uid)))).docs.map(d => d.data()),
    votar: (uid, g, a) => setDoc(doc(db, 'votos', g + '_' + uid), { g, a, uid, t: serverTimestamp() }),
    minhaInscricao: async uid => { const s = await getDoc(doc(db, 'inscricoes', uid)); return s.exists() ? s.data() : null; },
    inscrever: (uid, d) => setDoc(doc(db, 'inscricoes', uid), { ...d, status: 'pendente', t: serverTimestamp() }),
    // admin
    setConfig: d => setDoc(doc(db, 'config', 'premio'), d, { merge: true }),
    inscricoes: async () => (await getDocs(query(collection(db, 'inscricoes'), orderBy('t')))).docs.map(d => ({ id: d.id, ...d.data() })),
    setStatus: (id, status, motivo) => updateDoc(doc(db, 'inscricoes', id), { status, motivo: motivo || '' }),
    salvarAtleta: a => { const { id, ...r } = a; return setDoc(doc(db, 'atletas', id), r); },
    apagarAtleta: id => deleteDoc(doc(db, 'atletas', id)),
    salvarGrupo: g => { const { id, ...r } = g; return setDoc(doc(db, 'grupos', id), r); },
    apagarGrupo: id => deleteDoc(doc(db, 'grupos', id)),
    contarVotos: async g => { const c = {}; (await getDocs(query(collection(db, 'votos'), where('g', '==', g)))).forEach(d => { const a = d.data().a; c[a] = (c[a] || 0) + 1; }); return c; }
  };
}
function demoAPI() {
  const NOMES = ['Rafael', 'Lucas', 'Diego', 'Thiago', 'Bruno', 'Mateus', 'Caio', 'Gustavo', 'Vitor', 'Felipe', 'Igor', 'Renan', 'André', 'Pedro', 'Murilo', 'Henrique'];
  const SOBR = ['Souza', 'Lima', 'Costa', 'Alves', 'Rocha', 'Nunes', 'Prado', 'Moreira', 'Teixeira', 'Barros', 'Melo', 'Cardoso'];
  const TIMES = ['Time Exemplo SP', 'Time Exemplo Curitiba', 'Time Exemplo ABC', 'Time Exemplo Osasco', 'Time Exemplo Guarulhos', 'Time Exemplo Campinas'];
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const atl = [], grp = [], votos = [], insc = {};
  POS.forEach((p, pi) => {
    for (let gi = 0; gi < 2; gi++) {
      const ids = [];
      for (let i = 0; i < 4; i++) {
        const k = gi * 4 + i, nome = NOMES[(pi * 5 + k) % 16] + ' ' + SOBR[(pi * 3 + k * 7) % 12], id = p.id + k;
        atl.push({ id, nome, pos: p.id, time: TIMES[(k + pi) % 6], ig: '@exemplo', desde: 2008 + Math.floor(rnd() * 14), conq: p.id === 'tecnico' ? 'Campeão do Torneio Exemplo 2026' : ['MVP da Copa Exemplo 2026', 'Seleção do Torneio Exemplo 2026', 'Destaque da final da Liga Exemplo 2026'][k % 3], hist: 'Começou no vôlei da escola, passou por três times amadores e hoje é peça-chave do time. Texto de exemplo.', orgulho: 'Título invicto no 1º semestre (exemplo)' });
        ids.push(id);
      }
      const site = {}, enquete = {}; ids.forEach(i => { site[i] = Math.round(rnd() * 300 + 30); enquete[i] = Math.round(rnd() * 700 + 80); });
      grp.push({ id: p.id + '-peneira-' + 'AB'[gi], pos: p.id, fase: 'peneira', nome: 'AB'[gi], atletas: ids, aberto: gi === 0, resultado: gi === 1 ? { publicado: true, site, enquete } : null });
    }
  });
  let cb = () => { }, user = null, cfg = { inscricoes: true };
  const delay = v => new Promise(r => setTimeout(() => r(v), 150));
  return {
    demo: true,
    onAuth: f => { cb = f; f(user); },
    login: async () => { user = { uid: 'demo', email: 'voce@gmail.com' }; cb(user); },
    logout: async () => { user = null; cb(null); },
    config: () => delay(cfg), atletas: () => delay(atl), grupos: () => delay(grp),
    meusVotos: uid => delay(votos.filter(v => v.uid === uid)),
    votar: async (uid, g, a) => { if (votos.some(v => v.g === g && v.uid === uid)) throw new Error('permission-denied'); votos.push({ g, a, uid }); },
    minhaInscricao: uid => delay(insc[uid] || null),
    inscrever: async (uid, d) => { insc[uid] = { ...d, status: 'pendente' }; },
    setConfig: async d => { cfg = { ...cfg, ...d }; },
    inscricoes: () => delay(Object.entries(insc).map(([id, v]) => ({ id, ...v }))),
    setStatus: async (id, status) => { insc[id].status = status; },
    salvarAtleta: async a => { const i = atl.findIndex(x => x.id === a.id); i < 0 ? atl.push(a) : atl[i] = a; },
    apagarAtleta: async id => { const i = atl.findIndex(x => x.id === id); if (i >= 0) atl.splice(i, 1); },
    salvarGrupo: async g => { const i = grp.findIndex(x => x.id === g.id); i < 0 ? grp.push(g) : grp[i] = g; },
    apagarGrupo: async id => { const i = grp.findIndex(x => x.id === id); if (i >= 0) grp.splice(i, 1); },
    contarVotos: async g => { const c = {}; votos.filter(v => v.g === g).forEach(v => c[v.a] = (c[v.a] || 0) + 1); return c; }
  };
}

/* ---------- estado ---------- */
const S = { user: null, atletas: [], grupos: [], votos: {}, cfg: {}, tabA: 'ponteiro', tabV: 'ponteiro', tabR: 'ponteiro', insc: null };
const isAdmin = () => S.user && (API.demo || (window.ADMINS || []).includes(S.user.email));
const atleta = id => S.atletas.find(a => a.id === id) || { id, nome: '(removido)' };
const notas = g => {
  const r = g.resultado || {}, site = r.site || {}, enq = r.enquete || {};
  const ts = g.atletas.reduce((s, i) => s + (+site[i] || 0), 0), te = g.atletas.reduce((s, i) => s + (+enq[i] || 0), 0);
  return g.atletas.map(i => { const ps = ts ? (+site[i] || 0) / ts * 100 : 0, pe = te ? (+enq[i] || 0) / te * 100 : 0; return { id: i, ps, pe, n: (ps + pe) / 2, tot: (+site[i] || 0) + (+enq[i] || 0) }; })
    .sort((x, y) => (y.n - x.n) || (y.pe - x.pe) || (y.tot - x.tot));
};
const ordemG = (a, b) => (['peneira', 'peneira2', 'final'].indexOf(a.fase) - ['peneira', 'peneira2', 'final'].indexOf(b.fase)) || a.nome.localeCompare(b.nome);
const toast = (el, t) => { el.textContent = t; };

/* ---------- rotas ---------- */
const VIEWS = [['inicio', 'Início'], ['atletas', 'Atletas'], ['votar', 'Votar'], ['ranking', 'Resultados'], ['inscricao', 'Inscrição'], ['regulamento', 'Regulamento'], ['duvidas', 'Dúvidas']];
function drawNav() {
  const v = VIEWS.concat(isAdmin() ? [['admin', 'Painel']] : []);
  const html = v.map(([k, t]) => `<a href="#${k}" data-v="${k}">${t}</a>`).join('');
  $('nav').innerHTML = html; $('menu').innerHTML = html;
  $('menu').querySelectorAll('a').forEach(a => a.onclick = () => toggleMenu(false));
  route();
}
function toggleMenu(open) { $('menu').hidden = !open; $('burger').setAttribute('aria-expanded', String(open)); }
function route() {
  const h = (location.hash || '#inicio').slice(1);
  const ok = VIEWS.some(x => x[0] === h) || h === 'admin';
  const v = h.startsWith('r-') ? 'regulamento' : ok ? h : 'inicio';
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  document.querySelectorAll('#nav a,#menu a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  const cur = $('nav').querySelector('a.on'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (v === 'admin') drawAdmin();
}
addEventListener('hashchange', () => {
  route();
  const t = location.hash.startsWith('#r-') ? document.querySelector(location.hash) : null;
  if (t) t.scrollIntoView({ behavior: 'smooth' }); else scrollTo({ top: 0 });
});

function tabs(el, cur, fn) {
  el.innerHTML = POS.map(p => `<button type="button" class="${p.id === cur ? 'on' : ''}" data-p="${p.id}">${p.n}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => fn(b.dataset.p));
}
const loginHTML = (msg) => S.user
  ? `<div><b>Você entrou</b><div class="hint">${esc(S.user.email)} · ${msg}</div></div><button class="btn sec" data-out>Sair</button>`
  : `<div><b>Entre com sua conta Google</b><div class="hint">Só pra garantir 1 voto e 1 inscrição por pessoa. Nada é publicado.</div></div><button class="btn pri" data-in>Entrar com Google</button>`;
function bindLogin(el) {
  const i = el.querySelector('[data-in]'), o = el.querySelector('[data-out]');
  if (i) i.onclick = async () => { try { await API.login(); } catch (e) { el.querySelector('.hint').textContent = 'Não deu pra entrar. Se você abriu pelo Instagram, abra o site no navegador (Chrome ou Safari).'; } };
  if (o) o.onclick = () => API.logout();
}
const sub = (a, g) => [a.time, g ? FASES[g.fase] + ' · Grupo ' + g.nome : ''].filter(Boolean).join(' · ');
const gOf = id => S.grupos.filter(g => g.atletas.includes(id)).sort(ordemG).pop();

/* ---------- atletas ---------- */
function drawA() {
  tabs($('tabsA'), S.tabA, p => { S.tabA = p; drawA(); });
  const L = S.atletas.filter(a => a.pos === S.tabA).sort((a, b) => a.nome.localeCompare(b.nome));
  $('athGrid').innerHTML = L.length ? L.map(a => `<button class="ath" data-id="${esc(a.id)}">${avatar(a)}<span class="nm"><b>${esc(a.nome)}</b><small>${esc(sub(a, gOf(a.id)))}</small></span></button>`).join('')
    : `<div class="empty" style="grid-column:1/-1"><b>Os participantes saem depois das inscrições.</b>Enquanto isso, <a href="#inscricao">inscreva um atleta</a>.</div>`;
  $('athGrid').querySelectorAll('.ath').forEach(b => b.onclick = () => openA(b.dataset.id));
}
function openA(id) {
  const a = atleta(id), d = $('dlg'), g = gOf(id);
  d.innerHTML = `<div class="mh">${avatar(a)}<div class="t"><small>Melhor ${posN(a.pos)}</small><h3>${esc(a.nome)}</h3><small>${esc(sub(a, g))}</small></div></div>
  <div class="mb"><dl><dt>Joga desde</dt><dd>${esc(a.desde)}</dd><dt>História</dt><dd>${esc(a.hist)}</dd><dt>Conquista que classificou</dt><dd>${esc(a.conq)}</dd>${a.orgulho ? `<dt>Conquista de 2026 de que mais se orgulha</dt><dd>${esc(a.orgulho)}</dd>` : ''}${a.curio ? `<dt>Curiosidade</dt><dd>${esc(a.curio)}</dd>` : ''}<dt>Instagram</dt><dd>${esc(a.ig)}</dd>${a.cred ? `<dt>Foto</dt><dd>${esc(a.cred)}</dd>` : ''}</dl>
  ${g && g.aberto ? `<a class="btn pri" href="#votar" id="dVote">Votar no grupo ${esc(g.nome)}</a>` : ''}<button class="btn sec" id="dClose">Fechar</button></div>`;
  d.showModal(); $('dClose').onclick = () => d.close();
  if ($('dVote')) $('dVote').onclick = () => { d.close(); S.tabV = a.pos; drawV(); };
}

/* ---------- votar ---------- */
const picks = {};
function drawV() {
  $('loginBox').innerHTML = loginHTML('1 voto por grupo'); bindLogin($('loginBox'));
  tabs($('tabsV'), S.tabV, p => { S.tabV = p; drawV(); });
  const G = S.grupos.filter(g => g.pos === S.tabV && g.aberto).sort(ordemG);
  if (!G.length) { $('voteArea').innerHTML = `<div class="empty"><b>Nenhum grupo de ${posN(S.tabV)} com votação aberta agora.</b>As datas da votação saem no @winnersvolei. Fique de olho nos stories.</div>`; return; }
  $('voteArea').innerHTML = G.map(g => {
    const mv = S.votos[g.id], head = `<div class="ghead"><h3>${FASES[g.fase]} · Grupo ${esc(g.nome)}</h3><span>${mv ? 'Voto registrado' : 'Escolha 1 · Melhor ' + posN(g.pos)}</span></div>`;
    if (mv) return `<div class="group">${head}<div class="voted"><p style="margin:0">Você votou em <b>${esc(atleta(mv).nome)}</b>. Agora vote também na enquete dos stories: ela vale os outros 50%.</p><div class="ctas"><a class="btn pri" href="${IG}">Votar no Instagram</a><button class="btn sec" data-share>Copiar link do site</button></div></div></div>`;
    return `<div class="group">${head}<div class="opts">${g.atletas.map(id => { const a = atleta(id), on = picks[g.id] === id; return `<button class="opt ${on ? 'sel' : ''}" data-g="${esc(g.id)}" data-id="${esc(id)}" aria-pressed="${on}">${avatar(a)}<span class="nm"><b>${esc(a.nome)}</b><small>${esc(a.time)}</small></span></button>`; }).join('')}</div>
    <div class="ctas"><button class="btn pri" data-conf="${esc(g.id)}" ${S.user && picks[g.id] ? '' : 'disabled'}>Confirmar voto</button></div><p class="hint" data-msg="${esc(g.id)}">${S.user ? 'Toque na foto pra escolher. Depois de confirmar, não dá pra trocar.' : 'Toque na foto pra escolher e entre com Google pra confirmar.'}</p></div>`;
  }).join('');
  $('voteArea').querySelectorAll('.opt').forEach(b => b.onclick = () => { picks[b.dataset.g] = b.dataset.id; drawV(); });
  $('voteArea').querySelectorAll('[data-conf]').forEach(b => b.onclick = async () => {
    const g = b.dataset.conf, a = picks[g], m = $('voteArea').querySelector(`[data-msg="${CSS.escape(g)}"]`);
    if (!a || !S.user) return;
    b.disabled = true; toast(m, 'Registrando...');
    try { await API.votar(S.user.uid, g, a); S.votos[g] = a; drawV(); }
    catch (e) { b.disabled = false; toast(m, String(e.message || e).includes('permission') ? 'Esse voto não pôde ser registrado: você já votou nesse grupo ou a votação fechou.' : 'Falhou a conexão. Tente de novo.'); }
  });
  $('voteArea').querySelectorAll('[data-share]').forEach(b => b.onclick = async () => {
    try { await navigator.clipboard.writeText(location.href.split('#')[0] + '#votar'); b.textContent = 'Link copiado!'; } catch (e) { b.textContent = 'Não deu pra copiar'; }
  });
}
function inAppWarn() {
  const ua = navigator.userAgent || '', iab = /Instagram|FBAN|FBAV|FB_IAB/i.test(ua);
  if (!iab) return;
  const android = /Android/i.test(ua), url = location.href.replace(/^https?:\/\//, '');
  $('iab').innerHTML = `<div class="box" style="border-color:var(--g)"><b style="text-transform:uppercase">Abra no navegador pra votar</b><p class="hint">O Google não deixa fazer login dentro do Instagram. ${android ? 'Toque no botão abaixo:' : 'Toque nos três pontinhos (•••) no canto de cima e escolha "Abrir no navegador".'}</p>${android ? `<a class="btn pri" href="intent://${esc(url)}#Intent;scheme=https;package=com.android.chrome;end">Abrir no Chrome</a>` : ''}</div>`;
}

/* ---------- resultados ---------- */
const pct = v => v.toFixed(1).replace('.', ',') + '%';
function drawR() {
  tabs($('tabsR'), S.tabR, p => { S.tabR = p; drawR(); });
  const G = S.grupos.filter(g => g.pos === S.tabR && g.resultado && g.resultado.publicado).sort(ordemG);
  $('rankArea').innerHTML = G.length ? G.map(g => `<div class="group"><div class="ghead"><h3>${FASES[g.fase]} · Grupo ${esc(g.nome)}</h3><span>${g.fase === 'final' ? 'Vencedor' : 'O 1º vai pra final'}</span></div><div class="rk">${notas(g).map((r, i) => { const a = atleta(r.id); return `<div class="rr ${i ? '' : 'first'}"><span class="pl">${i + 1}º</span><div class="who"><b>${esc(a.nome)}</b><small>${esc(a.time)} · Enquete ${pct(r.pe)} · Site ${pct(r.ps)}</small><div class="bar"><i style="width:${r.n.toFixed(1)}%"></i></div></div><span class="n">${pct(r.n)}</span></div>`; }).join('')}</div></div>`).join('')
    : `<div class="empty"><b>Ainda não há resultado de ${posN(S.tabR)}.</b>Os resultados aparecem aqui ao fim de cada votação.</div>`;
}
function drawStatus() {
  $('statusTxt').innerHTML = '<b></b>' + (S.cfg.inscricoes ? 'Inscrições abertas · gratuitas' : S.grupos.some(g => g.aberto) ? 'Votação aberta · vote aqui e no Instagram' : 'Inscrições em breve · voto 100% popular');
}

/* ---------- inscrição ---------- */
async function compress(file, max, q) {
  const url = typeof file === 'string' ? file : URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    let w = im.naturalWidth, h = im.naturalHeight, out = '';
    for (let k = 0; k < 4; k++) {
      const s = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', q);
      if (out.length < 280000) break; max *= .8; q -= .08;
    }
    return out;
  } finally { if (typeof file !== 'string') URL.revokeObjectURL(url); }
}
const idade = v => { const d = new Date(v + 'T12:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
async function drawI() {
  $('inscLogin').innerHTML = loginHTML('1 inscrição por conta'); bindLogin($('inscLogin'));
  const f = $('fInsc'), st = $('inscStatus');
  if (!S.cfg.inscricoes) { st.innerHTML = `<div class="card" style="margin-top:12px"><b>As inscrições estão fechadas.</b><p class="hint">A data de abertura sai em breve no site e no @winnersvolei.</p>${isAdmin() ? '<p class="hint"><b>Você é o organizador:</b> pra abrir, vá em <a href="#admin">Painel</a> › Configuração › Abrir inscrições.</p>' : ''}</div>`; f.hidden = true; return; }
  if (S.user && S.insc === null) { try { S.insc = (await API.minhaInscricao(S.user.uid)) || false; } catch (e) { S.insc = false; } }
  if (S.user && S.insc) {
    const L = { pendente: 'Recebida, em análise pela organização.', aprovado: 'Aprovada! Você está no Prêmio.', recusado: 'Não aprovada.' };
    st.innerHTML = `<div class="card" style="margin-top:12px"><b>Inscrição de ${esc(S.insc.nome)} · ${posN(S.insc.pos)}</b><p>${L[S.insc.status] || ''}${S.insc.motivo ? ' Motivo: ' + esc(S.insc.motivo) : ''}</p><p class="hint">Dúvidas: direct do @winnersvolei.</p></div>`;
    f.hidden = true; return;
  }
  st.innerHTML = ''; f.hidden = false;
}
function bindForm() {
  const f = $('fInsc');
  $('selPos').innerHTML = '<option value="">Escolha</option>' + POS.map(p => `<option value="${p.id}">${p.n}</option>`).join('');
  f.hist.oninput = () => $('cnt').textContent = f.hist.value.length + '/250';
  $('nasc').onchange = () => { const m = $('nasc').value && idade($('nasc').value) < 18; $('autWrap').hidden = !m; $('aut').required = !!m; };
  f.onsubmit = async e => {
    e.preventDefault(); const msg = $('fMsg'), btn = $('fBtn');
    if (!S.user) { toast(msg, 'Entre com sua conta Google (botão acima) pra enviar.'); $('inscLogin').scrollIntoView({ behavior: 'smooth' }); return; }
    if (!/^\d{4}$/.test(f.desde.value)) { toast(msg, 'Em "Desde quando joga", coloque o ano com 4 números.'); return; }
    btn.disabled = true; toast(msg, 'Preparando as imagens...');
    try {
      const d = {}; ['quem', 'nome', 'ig', 'pos', 'time', 'nasc', 'cat', 'zap', 'conq', 'camp', 'provaLink', 'cred', 'desde', 'hist', 'orgulho', 'curio'].forEach(k => d[k] = f[k].value.trim());
      d.email = S.user.email;
      d.foto = await compress(f.foto.files[0], 900, .82);
      d.prova = await compress(f.prova.files[0], 1300, .75);
      d.aut = f.aut.files[0] ? await compress(f.aut.files[0], 1300, .75) : '';
      toast(msg, 'Enviando...');
      await API.inscrever(S.user.uid, d);
      S.insc = { ...d, status: 'pendente' }; f.reset(); drawI(); toast(msg, '');
      $('inscStatus').scrollIntoView({ behavior: 'smooth' });
    } catch (err) { toast(msg, String(err.message || err).includes('permission') ? 'Não foi possível enviar: as inscrições podem estar fechadas ou esta conta já tem uma inscrição.' : 'Falhou o envio. Confira a conexão e tente de novo.'); }
    btn.disabled = false;
  };
}

/* ---------- painel do organizador ---------- */
const A = { tab: 'insc', pos: 'ponteiro', lista: null };
async function drawAdmin() {
  const el = $('admArea');
  if (!isAdmin()) { el.innerHTML = `<div class="card login" id="admLogin"></div>`; $('admLogin').innerHTML = loginHTML('Esta conta não é administradora.'); bindLogin($('admLogin')); return; }
  el.innerHTML = `<div class="tabs"><button data-t="insc" class="${A.tab === 'insc' ? 'on' : ''}">Inscrições</button><button data-t="grupos" class="${A.tab === 'grupos' ? 'on' : ''}">Grupos e votação</button><button data-t="cfg" class="${A.tab === 'cfg' ? 'on' : ''}">Configuração</button></div><div class="tabs" id="admPos"></div><div id="admBody"><p class="hint">Carregando...</p></div>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { A.tab = b.dataset.t; drawAdmin(); });
  if (A.tab !== 'cfg') tabs($('admPos'), A.pos, p => { A.pos = p; drawAdmin(); });
  try { await ({ insc: admInsc, grupos: admGrupos, cfg: admCfg })[A.tab]($('admBody')); }
  catch (e) { $('admBody').innerHTML = `<p class="hint">Erro: ${esc(e.message || e)}</p>`; }
}
async function admCfg(el) {
  el.innerHTML = `<div class="card"><h3>Inscrições</h3><p>Agora estão <b>${S.cfg.inscricoes ? 'ABERTAS' : 'FECHADAS'}</b>.</p><button class="btn pri" id="tgI">${S.cfg.inscricoes ? 'Fechar inscrições' : 'Abrir inscrições'}</button></div>`;
  $('tgI').onclick = async () => { await API.setConfig({ inscricoes: !S.cfg.inscricoes }); S.cfg.inscricoes = !S.cfg.inscricoes; drawAdmin(); drawI(); drawStatus(); };
}
async function admInsc(el) {
  if (!A.lista) A.lista = await API.inscricoes();
  const L = A.lista.filter(i => i.pos === A.pos), ap = L.filter(i => i.status === 'aprovado').length;
  el.innerHTML = `<p><b>${ap}/16 aprovados</b> em ${posN(A.pos)} · ${L.length} inscrições, na ordem de envio. <button class="btn sec" id="recarr" style="min-height:36px;padding:0 14px">Recarregar</button></p>` + (L.length ? L.map((i, n) => `<div class="card" style="margin-top:10px"><div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start">
    ${img(i.foto) ? `<img src="${img(i.foto)}" alt="" style="width:90px;height:110px;object-fit:cover;border-radius:10px">` : ''}
    <div style="flex:1 1 260px"><b>${n + 1}. ${esc(i.nome)}</b> · ${esc(i.ig)} · ${esc(i.time)}<br><small>${esc(i.conq)} · ${esc(i.camp)} · ${esc(i.cat)} · nasc. ${esc(i.nasc)}${i.nasc && idade(i.nasc) < 18 ? ' · <b>MENOR</b>' : ''}</small><br><small>${esc(i.quem)} · ${esc(i.email)} · WhatsApp ${esc(i.zap)}</small>${i.provaLink && /^https:\/\//.test(i.provaLink) ? `<br><small><a href="${esc(i.provaLink)}" target="_blank" rel="noopener">link da prova</a></small>` : ''}
    <br><span class="badge">${esc(i.status)}${i.motivo ? ': ' + esc(i.motivo) : ''}</span></div>
    <div class="ctas" style="margin:0;justify-content:flex-start"><button class="btn sec" data-ver="${esc(i.id)}">Ver prova</button>${i.status !== 'aprovado' ? `<button class="btn pri" data-ap="${esc(i.id)}" ${ap >= 16 ? 'disabled' : ''}>Aprovar</button>` : ''}${i.status !== 'recusado' ? `<button class="btn sec" data-rc="${esc(i.id)}">Recusar</button>` : ''}</div></div></div>`).join('') : '<p class="hint">Nenhuma inscrição nesta posição.</p>');
  $('recarr').onclick = () => { A.lista = null; drawAdmin(); };
  el.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { const i = A.lista.find(x => x.id === b.dataset.ver), d = $('dlg'); d.innerHTML = `<div class="mb">${['prova', 'aut', 'foto'].filter(k => img(i[k])).map(k => `<b>${{ prova: 'Comprovação', aut: 'Autorização do responsável', foto: 'Foto' }[k]}</b><img src="${img(i[k])}" alt="" style="width:100%;border-radius:10px">`).join('')}<button class="btn sec" id="dClose">Fechar</button></div>`; d.showModal(); $('dClose').onclick = () => d.close(); });
  el.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => {
    const i = A.lista.find(x => x.id === b.dataset.ap); b.disabled = true;
    await API.salvarAtleta({ id: i.id, nome: i.nome, ig: i.ig, pos: i.pos, time: i.time, desde: i.desde, hist: i.hist, conq: i.conq + ' · ' + i.camp, orgulho: i.orgulho, curio: i.curio, cred: i.cred, foto: img(i.foto) ? await compress(i.foto, 380, .78) : '' });
    await API.setStatus(i.id, 'aprovado'); i.status = 'aprovado'; S.atletas = await API.atletas(); drawA(); drawAdmin();
  });
  el.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => {
    const i = A.lista.find(x => x.id === b.dataset.rc), d = $('dlg');
    d.innerHTML = `<div class="mb"><label>Motivo da recusa (o atleta vê)<input id="mot" maxlength="200"></label><button class="btn pri" id="okR">Recusar inscrição</button><button class="btn sec" id="dClose">Cancelar</button></div>`; d.showModal();
    $('dClose').onclick = () => d.close();
    $('okR').onclick = async () => { const m = $('mot').value.trim(); await API.setStatus(i.id, 'recusado', m); if (i.status === 'aprovado') await API.apagarAtleta(i.id); i.status = 'recusado'; i.motivo = m; d.close(); S.atletas = await API.atletas(); drawA(); drawAdmin(); };
  });
}
function sortear(ids) {
  const byTime = {}; ids.forEach(id => { const t = (atleta(id).time || '').toLowerCase(); (byTime[t] = byTime[t] || []).push(id); });
  Object.values(byTime).forEach(l => l.sort(() => Math.random() - .5));
  const order = Object.values(byTime).sort((a, b) => b.length - a.length).flat();
  const k = Math.ceil(ids.length / 4), gs = Array.from({ length: k }, () => []);
  const cap = i => Math.floor(ids.length / k) + (i < ids.length % k ? 1 : 0);
  let gi = 0; order.forEach(id => { let t = 0; while (gs[gi].length >= cap(gi) && t++ < k) gi = (gi + 1) % k; gs[gi].push(id); gi = (gi + 1) % k; });
  return gs;
}
async function admGrupos(el) {
  const G = S.grupos.filter(g => g.pos === A.pos).sort(ordemG), ap = S.atletas.filter(a => a.pos === A.pos);
  const emGrupo = new Set(G.filter(g => g.fase === 'peneira').flatMap(g => g.atletas));
  const livres = ap.filter(a => !emGrupo.has(a.id));
  const pen = G.filter(g => g.fase !== 'final'), venc = pen.filter(g => g.resultado && g.resultado.publicado).map(g => notas(g)[0].id);
  el.innerHTML = `<div class="card"><p><b>${ap.length} aprovados</b> em ${posN(A.pos)}. ${livres.length} sem grupo na peneira.</p><div class="ctas" style="justify-content:flex-start">
    ${!G.length && ap.length > 4 ? `<button class="btn pri" id="sortP">Sortear grupos da peneira</button>` : ''}
    ${!G.length && ap.length >= 2 && ap.length <= 4 ? `<button class="btn pri" id="dirF">Criar final direta (${ap.length} atletas)</button>` : ''}
    ${pen.length && venc.length === pen.length && !G.some(g => g.fase === 'final') ? `<button class="btn pri" id="mkF">Criar final com os ${venc.length} vencedores</button>` : ''}
    </div><p class="hint">Grave a tela ao sortear pra postar nos stories, como diz o regulamento. Se a peneira deixar mais de 4 vencedores, crie a peneira 2 apagando a final e sorteando de novo com os vencedores.</p></div>` +
    G.map(g => {
      const r = g.resultado || {};
      return `<div class="card group"><h3>${FASES[g.fase]} · Grupo ${esc(g.nome)}<span>${g.aberto ? 'VOTAÇÃO ABERTA' : 'fechada'}${r.publicado ? ' · resultado publicado' : ''}</span></h3>
      <table style="width:100%;border-collapse:collapse;margin-top:8px"><tr><th style="text-align:left">Atleta</th><th>Votos site</th><th>Votos enquete</th></tr>${g.atletas.map(id => `<tr><td>${esc(atleta(id).nome)}</td><td style="text-align:center">${esc((r.site || {})[id] ?? '-')}</td><td style="text-align:center"><input data-enq="${esc(g.id)}" data-a="${esc(id)}" inputmode="numeric" value="${esc((r.enquete || {})[id] ?? '')}" style="width:100px;min-height:40px"></td></tr>`).join('')}</table>
      <div class="ctas" style="justify-content:flex-start"><button class="btn ${g.aberto ? 'sec' : 'pri'}" data-tog="${esc(g.id)}">${g.aberto ? 'Fechar votação' : 'Abrir votação'}</button><button class="btn sec" data-cnt="${esc(g.id)}">Contar votos do site</button><button class="btn pri" data-pub="${esc(g.id)}">Salvar enquete e publicar resultado</button><button class="btn sec" data-del="${esc(g.id)}">Apagar grupo</button></div><p class="hint" data-gm="${esc(g.id)}">Na enquete, digite o número de votos de cada atleta (no Instagram: Ver quem votou).</p></div>`;
    }).join('');
  const gm = id => el.querySelector(`[data-gm="${CSS.escape(id)}"]`);
  const save = async g => { await API.salvarGrupo(g); S.grupos = await API.grupos(); drawV(); drawR(); drawA(); drawAdmin(); };
  const mk = (fase, lists) => Promise.all(lists.map((l, i) => API.salvarGrupo({ id: `${A.pos}-${fase}-${'ABCDEFGH'[i]}`, pos: A.pos, fase, nome: 'ABCDEFGH'[i], atletas: l, aberto: false, resultado: null })));
  if ($('sortP')) $('sortP').onclick = async () => { await mk('peneira', sortear(ap.map(a => a.id))); S.grupos = await API.grupos(); drawAdmin(); drawA(); };
  if ($('dirF')) $('dirF').onclick = async () => { await mk('final', [ap.map(a => a.id)]); S.grupos = await API.grupos(); drawAdmin(); drawA(); };
  if ($('mkF')) $('mkF').onclick = async () => { await mk('final', [venc]); S.grupos = await API.grupos(); drawAdmin(); drawA(); };
  el.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const g = { ...S.grupos.find(x => x.id === b.dataset.tog) }; g.aberto = !g.aberto; save(g); });
  el.querySelectorAll('[data-cnt]').forEach(b => b.onclick = async () => { const g = { ...S.grupos.find(x => x.id === b.dataset.cnt) }; const c = await API.contarVotos(g.id); g.resultado = { ...(g.resultado || {}), site: Object.fromEntries(g.atletas.map(a => [a, c[a] || 0])), publicado: (g.resultado || {}).publicado || false }; await save(g); });
  el.querySelectorAll('[data-pub]').forEach(b => b.onclick = async () => {
    const g = { ...S.grupos.find(x => x.id === b.dataset.pub) }, enq = {};
    let ok = true; el.querySelectorAll(`[data-enq="${CSS.escape(g.id)}"]`).forEach(i => { const v = i.value.trim(); if (!/^\d+$/.test(v)) ok = false; enq[i.dataset.a] = +v; });
    if (!ok) { toast(gm(g.id), 'Preencha os votos da enquete de todos, só com números.'); return; }
    if (g.aberto) { toast(gm(g.id), 'Feche a votação antes de publicar.'); return; }
    const c = await API.contarVotos(g.id);
    g.resultado = { site: Object.fromEntries(g.atletas.map(a => [a, c[a] || 0])), enquete: enq, publicado: true };
    await save(g);
  });
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const d = $('dlg'); d.innerHTML = `<div class="mb"><b>Apagar este grupo?</b><p class="hint">Os votos já dados continuam guardados, mas o grupo some do site.</p><button class="btn pri" id="okD">Apagar</button><button class="btn sec" id="dClose">Cancelar</button></div>`; d.showModal();
    $('dClose').onclick = () => d.close(); $('okD').onclick = async () => { await API.apagarGrupo(b.dataset.del); S.grupos = await API.grupos(); d.close(); drawAdmin(); drawV(); drawR(); drawA(); };
  });
}

/* ---------- início ---------- */
(async () => {
  const ICON = '<svg class="ic" viewBox="0 0 64 64"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#e6c35c"/><stop offset="1" stop-color="#b8902f"/></linearGradient></defs><path fill="url(#gg)" stroke="#8a6a14" stroke-width="1.5" stroke-linejoin="round" d="M32 4l8 17 18 2-13 12 4 18-17-9-17 9 4-18L6 23l18-2z"/><rect x="18" y="54" width="28" height="7" rx="2" fill="#81974F"/></svg>';
  $('heroCtas').innerHTML = `<a class="btn pri" href="#votar">Votar</a><a class="btn sec" href="#inscricao">Inscrever atleta</a>`;
  $('posGrid').innerHTML = POS.map(p => `<div class="tro">${ICON}<div class="nm"><small>Melhor</small><b>${p.n}</b></div></div>`).join('');
  const TL = [['Em breve', 'Inscrições abertas no site'], ['Depois das inscrições', 'Lista dos participantes e sorteio dos grupos'], ['1ª fase', 'Peneira: votação nos grupos de 4'], ['Final', 'Os 4 melhores de cada posição'], ['Revelação', 'Um troféu por dia, às 18h, no @winnersvolei']];
  $('timeline').innerHTML = TL.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join('');
  drawNav(); bindForm(); inAppWarn();
  $('burger').onclick = () => toggleMenu($('menu').hidden);
  $('ftApoio').onclick = () => setTimeout(() => $('apoio').scrollIntoView(), 60);
  try { API = window.FB_CONFIG ? await firebaseAPI(window.FB_CONFIG) : demoAPI(); }
  catch (e) { API = demoAPI(); }
  if (API.demo) $('demoBar').hidden = false;
  try { [S.cfg, S.atletas, S.grupos] = await Promise.all([API.config(), API.atletas(), API.grupos()]); } catch (e) { console.error(e); }
  drawA(); drawV(); drawR(); drawI(); drawStatus();
  API.onAuth(async u => {
    S.user = u; S.votos = {}; S.insc = null; A.lista = null;
    if (u) { try { (await API.meusVotos(u.uid)).forEach(v => S.votos[v.g] = v.a); } catch (e) { } }
    drawNav(); drawV(); drawI(); drawStatus();
  });
})();
