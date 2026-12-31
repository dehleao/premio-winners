// Prêmio Winner's Melhores do Ano · site
// Modo real: Firebase (Auth Google + Firestore). Sem config.js preenchido: modo demonstração.
const IG = 'https://www.instagram.com/winnersvolei/';
// 3 categorias: Masculino (5 posições), Feminino (5) e Técnico (único, aberto a técnicos de times masculinos e femininos).
// Os ids do masculino e do técnico são os antigos (dados já gravados); o feminino usa o prefixo f-.
const CATS = [{ id: 'm', n: 'Masculino' }, { id: 'f', n: 'Feminino' }, { id: 't', n: 'Técnico' }];
const POS = [
  { id: 'ponteiro', cat: 'm', n: 'Ponteiro', l: 'Ponteiro masculino' },
  { id: 'oposto', cat: 'm', n: 'Oposto', l: 'Oposto masculino' },
  { id: 'central', cat: 'm', n: 'Central', l: 'Central masculino' },
  { id: 'levantador', cat: 'm', n: 'Levantador', l: 'Levantador masculino' },
  { id: 'libero', cat: 'm', n: 'Líbero', l: 'Líbero masculino' },
  { id: 'f-ponteira', cat: 'f', n: 'Ponteira', l: 'Ponteira feminina' },
  { id: 'f-oposta', cat: 'f', n: 'Oposta', l: 'Oposta feminina' },
  { id: 'f-central', cat: 'f', n: 'Central', l: 'Central feminina' },
  { id: 'f-levantadora', cat: 'f', n: 'Levantadora', l: 'Levantadora feminina' },
  { id: 'f-libero', cat: 'f', n: 'Líbero', l: 'Líbero feminina' },
  { id: 'tecnico', cat: 't', n: 'Técnico', l: 'Técnico' }];
const FASES = { fase1: '1ª fase', quartas: '2ª fase', final: 'Final', peneira: 'Peneira' };
const ORD = ['fase1', 'peneira', 'quartas', 'final'];
const posN = id => (POS.find(p => p.id === id) || {}).l || id;
const posCat = id => (POS.find(p => p.id === id) || {}).cat;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = u => (typeof u === 'string' && (u.startsWith('data:image/') || /^dados\/fotos\/[\w-]+\.(jpg|png)$/.test(u))) ? u : '';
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
  const { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, orderBy, writeBatch } = F;
  const all = async c => (await getDocs(collection(db, c))).docs.map(d => ({ id: d.id, ...d.data() }));
  return {
    demo: false,
    onAuth: cb => A.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email } : null)),
    login: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    logout: () => A.signOut(auth),
    config: async () => { const s = await getDoc(doc(db, 'config', 'premio')); return s.exists() ? s.data() : {}; },
    atletas: () => all('atletas'),
    // cópia estática (dados/*.json + fotos em arquivo, no GitHub Pages): o público não gasta a cota do Firebase
    atletasPub: async () => { try { const r = await fetch('dados/atletas.json', { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch (e) { } return all('atletas'); },
    gruposPub: async () => { try { const r = await fetch('dados/grupos.json', { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch (e) { } return cache('grupos', () => all('grupos')); },
    timesPubEst: async () => { try { const r = await fetch('dados/times.json', { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch (e) { } return null; },
    grupos: () => all('grupos'),
    meusVotos: async uid => (await getDocs(query(collection(db, 'votos'), where('uid', '==', uid)))).docs.map(d => d.data()),
    votar: (uid, g, a) => setDoc(doc(db, 'votos', g + '_' + uid), { g, a, uid, t: serverTimestamp() }),
    minhasInscricoes: async uid => (await getDocs(query(collection(db, 'inscricoes'), where('uid', '==', uid)))).docs.map(d => ({ id: d.id, ...d.data() })),
    meuTime: async uid => { const s = await getDoc(doc(db, 'times', uid)); return s.exists() ? { id: s.id, ...s.data() } : null; },
    nomeUsado: async k => { try { return (await getDoc(doc(db, 'nomesTimes', k))).exists(); } catch (e) { return false; } },
    cadastrarTime: (uid, d) => { const b = writeBatch(db); b.set(doc(db, 'nomesTimes', d.key), { uid, t: serverTimestamp() }); b.set(doc(db, 'times', uid), { ...d, uid, status: 'pendente', t: serverTimestamp() }); return b.commit(); },
    times: async () => (await getDocs(query(collection(db, 'times'), orderBy('t')))).docs.map(d => ({ id: d.id, ...d.data() })),
    setTime: (id, d) => updateDoc(doc(db, 'times', id), d),
    setLogo: (uid, logo) => updateDoc(doc(db, 'times', uid), { logo }),
    // troca única da foto: a indicação e, se já aprovada, o card público do atleta, juntos
    editarInsc: (id, d) => updateDoc(doc(db, 'inscricoes', id), { ...d, status: 'pendente', motivo: '', editado: true, te: serverTimestamp() }),
    trocarFoto: (id, foto, fotoSite) => { const b = writeBatch(db); b.update(doc(db, 'inscricoes', id), { foto, fotoTrocada: true }); if (fotoSite) b.update(doc(db, 'atletas', id), { foto: fotoSite, fotoTrocada: true }); return b.commit(); },
    // vitrine pública dos times aprovados (só nome, @ e logo; dados do responsável ficam em times/)
    timesPub: async () => (await getDocs(query(collection(db, 'config'), where('tipo', '==', 'time')))).docs.map(d => d.data()),
    pubTime: (uid, d) => setDoc(doc(db, 'config', 'time_' + uid), { tipo: 'time', ...d }),
    despubTime: uid => deleteDoc(doc(db, 'config', 'time_' + uid)),
    liberarNome: k => deleteDoc(doc(db, 'nomesTimes', k)),
    vagaUsada: async vid => { try { return (await getDoc(doc(db, 'vagas', vid))).exists(); } catch (e) { return false; } },
    // inscrição + vaga do time na posição, juntas: se uma falhar, nenhuma é gravada
    inscrever: (chave, d) => { const b = writeBatch(db); b.set(doc(db, 'vagas', d.vaga), { pos: d.pos, uid: d.uid, t: serverTimestamp() }); b.set(doc(db, 'inscricoes', chave), { ...d, status: 'pendente', t: serverTimestamp() }); return b.commit(); },
    liberarVaga: vid => deleteDoc(doc(db, 'vagas', vid)),

    // admin
    setConfig: d => setDoc(doc(db, 'config', 'premio'), d, { merge: true }),
    inscricoes: async () => (await getDocs(query(collection(db, 'inscricoes'), orderBy('t')))).docs.map(d => ({ id: d.id, ...d.data() })),
    setInsc: (id, d) => updateDoc(doc(db, 'inscricoes', id), d),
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
  const NOMES_F = ['Ana', 'Bruna', 'Carla', 'Daniela', 'Fernanda', 'Gabriela', 'Juliana', 'Larissa', 'Mariana', 'Natália', 'Paula', 'Renata', 'Sabrina', 'Tatiane', 'Vanessa', 'Yasmin'];
  const TIMES = ['Time Exemplo SP', 'Time Exemplo Curitiba', 'Time Exemplo ABC', 'Time Exemplo Osasco', 'Time Exemplo Guarulhos', 'Time Exemplo Campinas'];
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const atl = [], grp = [], votos = [], insc = {};
  POS.forEach((p, pi) => {
    for (let gi = 0; gi < 2; gi++) {
      const ids = [];
      for (let i = 0; i < 4; i++) {
        const k = gi * 4 + i, nome = (p.cat === 'f' ? NOMES_F : NOMES)[(pi * 5 + k) % 16] + ' ' + SOBR[(pi * 3 + k * 7) % 12], id = p.id + k;
        atl.push({ id, nome, pos: p.id, time: TIMES[(k + pi) % 6], timeCid: TIMES[(k + pi) % 6].replace('Time Exemplo ', '').replace('SP', 'São Paulo').replace('ABC', 'Santo André'), ig: '@exemplo', desde: 2008 + Math.floor(rnd() * 14), conq: p.id === 'tecnico' ? 'Técnico do Time Exemplo em 2026' : ['MVP da Copa Exemplo 2026', 'Seleção do Torneio Exemplo 2026', 'Destaque da final da Liga Exemplo 2026'][k % 3], hist: 'Começou no vôlei da escola, passou por três times amadores e hoje é peça-chave do time. Texto de exemplo.', orgulho: 'Título invicto no 1º semestre (exemplo)' });
        ids.push(id);
      }
      const enquete = {}; ids.forEach(i => { enquete[i] = Math.round(rnd() * 700 + 80); });
      grp.push({ id: p.id + '-fase1-' + 'AB'[gi], pos: p.id, fase: 'fase1', nome: 'AB'[gi], atletas: ids, aberto: false, resultado: { publicado: true, enquete } });
    }
    const fins = grp.filter(g => g.pos === p.id).flatMap(g => Object.entries(g.resultado.enquete).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]));
    grp.push({ id: p.id + '-final-A', pos: p.id, fase: 'final', nome: '', atletas: fins, aberto: true, resultado: null });
  });
  let cb = () => { }, user = null, cfg = { inscricoes: true }; const tms = { outro: { nome: 'Tigres Vôlei', key: 'tigres-volei', ig: '@tigres', cidade: 'São Paulo', respNome: 'Rafa', respFunc: 'Dono', respZap: '11 90000-0000', respIg: '@rafa', email: 'rafa@gmail.com', uid: 'outro', status: 'aprovado' } };
  const pub = { outro: { uid: 'outro', nome: 'Tigres Vôlei', ig: '@tigres', logo: '' } };
  const delay = v => new Promise(r => setTimeout(() => r(v), 150));
  return {
    demo: true,
    onAuth: f => { cb = f; f(user); },
    login: async () => { user = { uid: 'demo', email: 'voce@gmail.com' }; cb(user); },
    logout: async () => { user = null; cb(null); },
    config: () => delay(cfg), atletas: () => delay(atl), grupos: () => delay(grp),
    meusVotos: uid => delay(votos.filter(v => v.uid === uid)),
    votar: async (uid, g, a) => { if (votos.some(v => v.g === g && v.uid === uid)) throw new Error('permission-denied'); votos.push({ g, a, uid }); },
    minhasInscricoes: uid => delay(Object.entries(insc).filter(([, v]) => v.uid === uid).map(([id, v]) => ({ id, ...v }))),
    meuTime: uid => delay(tms[uid] ? { id: uid, ...tms[uid] } : null),
    nomeUsado: async k => delay(Object.values(tms).some(t => t.key === k && t.status !== 'recusado')),
    cadastrarTime: async (uid, d) => { tms[uid] = { ...d, uid, status: 'pendente' }; },
    times: () => delay(Object.entries(tms).map(([id, v]) => ({ id, ...v }))),
    setTime: async (id, d) => { Object.assign(tms[id], d); },
    setLogo: async (uid, logo) => { tms[uid].logo = logo; },
    editarInsc: async (id, d) => { if (!cfg.inscricoes || insc[id].status === 'recusado') throw new Error('permission-denied'); Object.assign(insc[id], d, { status: 'pendente', motivo: '', editado: true, te: new Date() }); },
    trocarFoto: async (id, foto, fotoSite) => { if (insc[id].fotoTrocada) throw new Error('permission-denied'); Object.assign(insc[id], { foto, fotoTrocada: true }); const x = atl.find(a => a.id === id); if (x && fotoSite) Object.assign(x, { foto: fotoSite, fotoTrocada: true }); },
    timesPub: () => delay(Object.values(pub)), pubTime: async (uid, d) => { pub[uid] = d; }, despubTime: async uid => { delete pub[uid]; },
    liberarNome: async () => { },
    vagaUsada: async vid => delay(Object.values(insc).some(v => v.vaga === vid && v.status !== 'recusado')),
    inscrever: async (chave, d) => { if (insc[chave]) throw new Error('permission-denied'); insc[chave] = { ...d, status: 'pendente', t: new Date() }; },
    liberarVaga: async () => { },

    setConfig: async d => { cfg = { ...cfg, ...d }; },
    inscricoes: () => delay(Object.entries(insc).map(([id, v]) => ({ id, ...v }))),
    setInsc: async (id, d) => { Object.assign(insc[id], d); },
    setStatus: async (id, status) => { insc[id].status = status; },
    salvarAtleta: async a => { const i = atl.findIndex(x => x.id === a.id); i < 0 ? atl.push(a) : atl[i] = a; },
    apagarAtleta: async id => { const i = atl.findIndex(x => x.id === id); if (i >= 0) atl.splice(i, 1); },
    salvarGrupo: async g => { const i = grp.findIndex(x => x.id === g.id); i < 0 ? grp.push(g) : grp[i] = g; },
    apagarGrupo: async id => { const i = grp.findIndex(x => x.id === id); if (i >= 0) grp.splice(i, 1); },
    contarVotos: async g => { const c = {}; votos.filter(v => v.g === g).forEach(v => c[v.a] = (c[v.a] || 0) + 1); return c; }
  };
}

/* ---------- estado ---------- */
const S = { timesPub: [], time: undefined, user: null, atletas: [], grupos: [], votos: {}, cfg: {}, tabA: 'ponteiro', tabV: 'ponteiro', tabR: 'ponteiro', insc: null };
const isAdmin = () => S.user && (API.demo || (window.ADMINS || []).includes(S.user.email));
const atleta = id => S.atletas.find(a => a.id === id) || { id, nome: '(removido)' };
const notas = g => {
  const r = g.resultado || {}, site = r.site || {}, enq = r.enquete || {};
  const ts = g.atletas.reduce((s, i) => s + (+site[i] || 0), 0), te = g.atletas.reduce((s, i) => s + (+enq[i] || 0), 0);
  const dz = r.desempate || {}, fin = g.fase === 'final';
  return g.atletas.map(i => { const ps = ts ? (+site[i] || 0) / ts * 100 : 0, pe = te ? (+enq[i] || 0) / te * 100 : 0; return { id: i, ps, pe, n: fin ? (ps + pe) / 2 : pe, dz: +dz[i] || 0, tot: (+site[i] || 0) + (+enq[i] || 0) }; })
    .sort((x, y) => (Math.round(y.n * 10) - Math.round(x.n * 10)) || (y.dz - x.dz) || (y.tot - x.tot));
};
const ordemG = (a, b) => (ORD.indexOf(a.fase) - ORD.indexOf(b.fase)) || String(a.nome).localeCompare(String(b.nome));
const toast = (el, t) => { el.textContent = t; };

/* ---------- rotas ---------- */
const VIEWS = [['inicio', 'Início'], ['atletas', 'Atletas'], ['votar', 'Votar'], ['ranking', 'Resultados'], ['inscricao', 'Inscrição'], ['regulamento', 'Regulamento'], ['duvidas', 'Dúvidas']];
function drawNav() {
  const v = VIEWS.concat(isAdmin() ? [['admin', 'Painel']] : []);
  const html = v.map(([k, t]) => `<a href="#${k}" data-v="${k}">${t}</a>`).join('');
  $('nav').innerHTML = html + '<i class="ind" id="navInd" aria-hidden="true"></i>'; $('menu').innerHTML = html;
  $('menu').querySelectorAll('a').forEach(a => a.onclick = () => toggleMenu(false));
  drawConta();
  route();
}
// botão de conta no topo: "Entrar" leva ao login; logado mostra a inicial e leva ao Painel (organizador) ou à área do time
function drawConta() {
  const b = $('conta'); if (!b) return;
  b.hidden = !API; if (!API) return;
  if (!S.user) { b.className = 'conta'; b.innerHTML = 'Entrar'; b.onclick = () => abrirEntrar(); return; }
  const adm = isAdmin(); b.className = 'conta in'; b.innerHTML = `<span class="av">${esc((S.user.email || '?')[0].toUpperCase())}</span>${adm ? 'Painel' : 'Meu time'}`;
  b.onclick = () => { location.hash = adm ? '#admin' : '#inscricao'; };
}
function abrirEntrar() {
  const d = $('dlg');
  d.innerHTML = `<div class="mb" style="width:min(420px,92vw)"><h3 style="margin:0 0 8px">Entrar</h3><p class="hint" style="margin:0 0 12px">Use a sua conta Google.</p>
    <button class="btn pri" id="eTime" style="width:100%;margin-bottom:8px">Sou responsável por um time</button>
    <button class="btn sec" id="eAdm" style="width:100%;margin-bottom:8px">Sou da organização (Painel)</button>
    <p class="hint" style="margin:6px 0 10px">Pra votar, não precisa entrar agora: o site pede o login na hora do voto.</p><p class="hint" id="eMsg"></p><button class="btn sec" id="dClose">Fechar</button></div>`;
  d.showModal(); $('dClose').onclick = () => d.close();
  const ir = dest => async () => { try { await API.login(); d.close(); location.hash = dest; } catch (e) { $('eMsg').textContent = 'Não deu pra entrar. Se você abriu pelo Instagram, abra o site no navegador (Chrome ou Safari).'; } };
  $('eTime').onclick = ir('#inscricao'); $('eAdm').onclick = ir('#admin');
}
function toggleMenu(open) { $('menu').hidden = !open; $('burger').setAttribute('aria-expanded', String(open)); $('burger').setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); }
let vAtual = null;
const ordem = v => { const i = VIEWS.findIndex(x => x[0] === v); return i < 0 ? VIEWS.length : i; };
function moveInd(anim) {
  const ind = $('navInd'), cur = $('nav').querySelector('a.on'); if (!ind) return;
  if (!cur) { ind.style.opacity = 0; return; }
  if (!anim) ind.style.transition = 'none';
  ind.style.opacity = 1; ind.style.width = cur.offsetWidth - 28 + 'px'; ind.style.transform = `translateX(${cur.offsetLeft + 14}px)`;
  if (!anim) { ind.offsetWidth; ind.style.transition = ''; }
}
addEventListener('resize', () => moveInd(false));
function route() {
  // link direto pro atleta independente (stories): premio.winnersvolei.com.br/#independente
  if (location.hash === '#independente') { history.replaceState(null, '', '#inscricao'); setTimeout(() => { const c = [...document.querySelectorAll('#inscStatus .card')].find(x => x.querySelector('#btnIndep') || x.textContent.includes('Atleta independente')); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 1800); }
  const h = (location.hash || '#inicio').slice(1);
  const ok = VIEWS.some(x => x[0] === h) || h === 'admin';
  const v = h.startsWith('r-') ? 'regulamento' : ok ? h : 'inicio';
  const novo = $('v-' + v), mudou = vAtual && vAtual !== v;
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  if (mudou && !calmo.matches && novo) {
    novo.classList.remove('vin-r', 'vin-l'); novo.offsetWidth;
    novo.classList.add(ordem(v) > ordem(vAtual) ? 'vin-r' : 'vin-l');
    novo.addEventListener('animationend', () => novo.classList.remove('vin-r', 'vin-l'), { once: true });
    const bar = $('pgBar'); if (bar) { bar.classList.remove('go'); bar.offsetWidth; bar.classList.add('go'); }
  }
  vAtual = v;
  document.querySelectorAll('#nav a,#menu a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  if (v === 'inscricao' && API) { if (mudou && S.insc) S.insc = null; drawI(); }
  const cur = $('nav').querySelector('a.on'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center', behavior: mudou && !calmo.matches ? 'smooth' : 'auto' });
  moveInd(!!mudou);
  if (v === 'admin') { A.lista = null; A.times = null; drawAdmin(); }
}
// Painel sempre atualizado: recarrega as listas quando a página volta a aparecer e a cada 2 minutos nas abas de aprovação
let ultimaAtt = Date.now();
function attPainel() { if (vAtual !== 'admin' || !isAdmin() || document.hidden || document.querySelector('#dlg[open]')) return; if (!['pend', 'times', 'insc'].includes(A.tab) || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return; A.lista = null; A.times = null; ultimaAtt = Date.now(); drawAdmin(); }
// sem recarga automática periódica: cada recarga baixa todas as fotos e gastava a cota do Firebase
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultimaAtt > 300000) attPainel(); });
addEventListener('hashchange', () => {
  route();
  const t = location.hash.startsWith('#r-') ? document.querySelector(location.hash) : null;
  if (t) t.scrollIntoView({ behavior: 'smooth' }); else scrollTo({ top: 0 });
});

// abas em 2 níveis: categoria (Masculino / Feminino / Técnico) e, dentro dela, a posição
function tabs(el, cur, fn) {
  let c = el.previousElementSibling;
  if (!c || !c.classList.contains('cats')) { c = document.createElement('div'); c.className = 'cats'; c.setAttribute('role', 'tablist'); el.before(c); }
  const cat = posCat(cur) || 'm', doCat = POS.filter(p => p.cat === cat);
  c.innerHTML = CATS.map(k => `<button type="button" role="tab" aria-selected="${k.id === cat}" class="${k.id === cat ? 'on' : ''}" data-c="${k.id}">${k.n}</button>`).join('');
  el.hidden = cat === 't';
  el.innerHTML = doCat.map(p => `<button type="button" class="${p.id === cur ? 'on' : ''}" data-p="${p.id}">${p.n}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => fn(b.dataset.p));
  c.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.c === cat) return; const i = Math.max(0, doCat.findIndex(p => p.id === cur)), alvo = POS.filter(p => p.cat === b.dataset.c); fn((alvo[i] || alvo[0]).id); });
}
const loginHTML = (msg) => S.user
  ? `<div><b>Você entrou</b><div class="hint">${esc(S.user.email)} · ${msg}</div></div><button class="btn sec" data-out>Sair</button>`
  : `<div><b>Entre com sua conta Google</b><div class="hint">Só pra garantir 1 voto e 1 inscrição por pessoa. Nada é publicado.</div></div><button class="btn pri" data-in>Entrar com Google</button>`;
function bindLogin(el) {
  const i = el.querySelector('[data-in]'), o = el.querySelector('[data-out]');
  if (i) i.onclick = async () => { try { await API.login(); } catch (e) { el.querySelector('.hint').textContent = 'Não deu pra entrar. Se você abriu pelo Instagram, abra o site no navegador (Chrome ou Safari).'; } };
  if (o) o.onclick = () => API.logout();
}
const sub = (a, g) => [a.time ? a.time + (a.indep ? ' (independente)' : '') : '', g ? (g.fase === 'final' ? 'Finalista' : FASES[g.fase] + ' · ' + nomeG(g)) : ''].filter(Boolean).join(' · ');
const gOf = id => S.grupos.filter(g => g.atletas.includes(id)).sort(ordemG).pop();

/* ---------- atletas ---------- */
function drawA() {
  if (typeof drawTimes === 'function' && $('timesGrid')) { drawCont(); drawTimes(); }
  tabs($('tabsA'), S.tabA, p => { S.tabA = p; drawA(); });
  const L = S.atletas.filter(a => a.pos === S.tabA).sort((a, b) => a.nome.localeCompare(b.nome));
  $('athGrid').innerHTML = L.length ? L.map(a => `<button class="ath" data-id="${esc(a.id)}">${avatar(a)}<span class="nm"><b>${esc(a.nome)}</b><small>${esc(sub(a, gOf(a.id)))}</small></span></button>`).join('')
    : `<div class="empty" style="grid-column:1/-1"><b>Os participantes saem depois das inscrições.</b>Enquanto isso, <a href="#inscricao">inscreva um atleta</a>.</div>`;
  $('athGrid').querySelectorAll('.ath').forEach(b => b.onclick = () => openA(b.dataset.id));
}
function openA(id) {
  const a = atleta(id), d = $('dlg'), g = gOf(id);
  d.innerHTML = `<div class="mh">${avatar(a)}<div class="t"><small>Melhor ${posN(a.pos)}</small><h3>${esc(a.nome)}</h3><small>${esc(sub(a, g))}</small></div></div>
  <div class="mb"><dl><dt>Time</dt><dd>${esc(a.time)}</dd>${a.desde ? `<dt>Joga desde</dt><dd>${esc(a.desde)}</dd>` : ''}${a.hist ? `<dt>História</dt><dd>${esc(a.hist)}</dd>` : ''}<dt>Conquista que classificou</dt><dd>${esc(a.conq)}</dd>${a.orgulho ? `<dt>Conquista de 2026 de que mais se orgulha</dt><dd>${esc(a.orgulho)}</dd>` : ''}${a.curio ? `<dt>Curiosidade</dt><dd>${esc(a.curio)}</dd>` : ''}<dt>Instagram</dt><dd>${esc(a.ig)}</dd>${a.cred ? `<dt>Foto</dt><dd>${esc(a.cred)}</dd>` : ''}</dl>
  ${g && g.aberto && g.fase === 'final' ? `<a class="btn pri" href="#votar" id="dVote">Votar na final</a>` : ''}<button class="btn sec" id="dClose">Fechar</button></div>`;
  d.showModal(); $('dClose').onclick = () => d.close();
  if ($('dVote')) $('dVote').onclick = () => { d.close(); S.tabV = a.pos; drawV(); };
}

/* ---------- votar ---------- */
const picks = {};
function drawV() {
  $('loginBox').innerHTML = loginHTML('1 voto por grupo'); bindLogin($('loginBox'));
  tabs($('tabsV'), S.tabV, p => { S.tabV = p; drawV(); });
  const G = S.grupos.filter(g => g.pos === S.tabV && g.aberto && g.fase === 'final').sort(ordemG);
  if (!G.length) { $('voteArea').innerHTML = `<div class="empty"><b>A votação no site abre na final de ${posN(S.tabV)}.</b>Na 1ª fase e nas quartas, o voto é pela enquete nos stories do @winnersvolei.<div class="ctas"><a class="btn pri" href="${IG}">Votar no Instagram</a></div></div>`; return; }
  $('voteArea').innerHTML = G.map(g => {
    const mv = S.votos[g.id], head = `<div class="ghead"><h3>Final · Melhor ${posN(g.pos)}</h3><span>${mv ? 'Voto registrado' : 'Escolha 1'}</span></div>`;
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
  const semNum = g => Array.isArray(g.resultado.classificados);
  const listaCls = g => { const c = g.resultado.classificados, az = l => [...l].sort((x, y) => atleta(x).nome.localeCompare(atleta(y).nome, 'pt')); return [...az(c), ...az(g.atletas.filter(i => !c.includes(i)))].map(i => { const a = atleta(i), ok = c.includes(i); return `<div class="rr ${ok ? 'first' : ''}"><span class="pl">${ok ? '✓' : ''}</span><div class="who"><b>${esc(a.nome)}</b><small>${esc(a.time)}</small></div><span class="n" style="font-size:12px">${ok ? 'Classificado' : ''}</span></div>`; }).join(''); };
  $('rankArea').innerHTML = G.length ? G.map(g => semNum(g) ? `<div class="group"><div class="ghead"><h3>${FASES[g.fase]} · ${esc(nomeG(g))}</h3><span>${g.fase === 'quartas' ? 'Vencedor do duelo avança' : 'Os 2 primeiros passam'}</span></div><div class="rk">${listaCls(g)}</div></div>` : `<div class="group"><div class="ghead"><h3>${FASES[g.fase]}${g.fase === 'final' ? '' : ' · ' + esc(nomeG(g))}</h3><span>${g.fase === 'final' ? '1º = vencedor' : g.fase === 'quartas' ? 'Vencedor do duelo avança' : 'Os 2 primeiros passam'}</span></div><div class="rk">${notas(g).map((r, i) => { const a = atleta(r.id); return `<div class="rr ${i < passam(g) ? 'first' : ''}"><span class="pl">${i + 1}º</span><div class="who"><b>${esc(a.nome)}</b><small>${esc(a.time)}${g.fase === 'final' ? ` · Enquete ${pct(r.pe)} · Site ${pct(r.ps)}` : ' · Enquete'}</small><div class="bar"><i style="width:${r.n.toFixed(1)}%"></i></div></div><span class="n">${pct(r.n)}</span></div>`; }).join('')}</div></div>`).join('')
    : `<div class="empty"><b>Ainda não há resultado de ${posN(S.tabR)}.</b>Os resultados aparecem aqui ao fim de cada votação.</div>`;
}
function drawCont() {
  document.querySelectorAll('[data-pc]').forEach(el => {
    const id = el.dataset.pc, n = S.atletas.filter(x => x.pos === id).length;
    const nt = nTimes(id), ni = nIndep(id), ab = indepAbertas().includes(id);
    el.innerHTML = id === 'tecnico' ? `${n} · sem limite` : `${Math.min(nt, 20)}/20 dos times${ab || ni ? ` · ${ni}/${VAGAS_INDEP} independentes` : ''}${nt >= 20 && (!ab || ni >= VAGAS_INDEP) ? ' · votação a partir de 28/12' : ''}<span class="bar"><i style="width:${Math.min(nt, 20) * 5}%"></i></span>`;
  });
}
function drawTimes() {
  const M = new Map();
  S.atletas.forEach(x => { if (!x.time) return; const k = timeKey(x.time); const t = M.get(k) || { nome: x.time, ig: x.timeIg || '', logo: img(x.timeLogo), pos: [] }; if (!t.ig && x.timeIg) t.ig = x.timeIg; if (!t.logo && img(x.timeLogo)) t.logo = x.timeLogo; t.pos.push(x.pos); M.set(k, t); });
  (S.timesPub || []).forEach(p => { if (!p.nome) return; const k = timeKey(p.nome), t = M.get(k); if (t) { if (img(p.logo)) t.logo = p.logo; if (p.ig) t.ig = p.ig; } else M.set(k, { nome: p.nome, ig: p.ig || '', logo: img(p.logo), pos: [] }); });
  const L = [...M.values()].sort((a, b) => b.pos.length - a.pos.length || a.nome.localeCompare(b.nome, 'pt'));
  $('timesSec').hidden = !L.length;
  const ini = n => n.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(w => w.length > 2 || /\d/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || n.slice(0, 2).toUpperCase();
  $('timesN').textContent = L.length ? `${L.length} time${L.length > 1 ? 's' : ''} confirmado${L.length > 1 ? 's' : ''}.` : '';
  const logoEl = (t, rep) => { const ig = t.ig.replace(/^@/, ''); const tag = ig ? 'a' : 'div'; return `<${tag} class="tlogo${rep ? ' rep' : ''}"${ig ? ` href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener"` : ''}${rep ? ' tabindex="-1"' : ''}>${t.logo ? `<img class="tav" src="${t.logo}" alt="${rep ? '' : 'Logo ' + esc(t.nome)}" loading="lazy">` : `<span class="tav">${esc(ini(t.nome))}</span>`}<b>${esc(t.nome)}</b></${tag}>`; };
  const half = []; if (L.length) while (half.length < Math.max(Math.ceil(Math.max(innerWidth, screen.width || 0, 1280) / 110) + 2, L.length)) half.push(...L);
  $('timesMq').innerHTML = L.length ? `<div class="mtrack" style="animation-duration:${Math.max(20, half.length * 3)}s">${half.map((t, i) => logoEl(t, i >= L.length)).join('')}<div aria-hidden="true" style="display:contents">${half.map(t => logoEl(t, true)).join('')}</div></div>` : '';
  $('timesGrid').innerHTML = L.map(t => { const ig = t.ig.replace(/^@/, ''); const tag = ig ? 'a' : 'div'; return `<${tag} class="tcard"${ig ? ` href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener"` : ''}>${t.logo ? `<img class="tav" src="${t.logo}" alt="Logo ${esc(t.nome)}" loading="lazy">` : `<span class="tav">${esc(ini(t.nome))}</span>`}<span class="tinfo"><b>${esc(t.nome)}</b>${ig ? `<small>@${esc(ig)}</small>` : ''}<small class="tpos">${t.pos.length ? `${t.pos.length} atleta${t.pos.length > 1 ? 's' : ''} · ${POS.filter(p => t.pos.includes(p.id)).map(p => p.l).join(', ')}` : 'Time confirmado · atletas em breve'}</small></span></${tag}>`; }).join('');
}
// fases pelo relógio, pra mostrar onde votar mesmo se o banco de dados não responder
const JANELAS = [['fase1', '2026-12-28T15:00:00Z', '2026-12-30T15:00:00Z'], ['quartas', '2027-01-02T15:00:00Z', '2027-01-04T15:00:00Z']];
const faseAtual = () => { const G = S.grupos.filter(g => g.atletas && g.atletas.length), f = ORD.slice().reverse().find(f => G.some(g => g.fase === f)); if (f) return f; const n = Date.now(), j = JANELAS.find(([, a, b]) => n >= Date.parse(a) && n < Date.parse(b)); return j ? j[0] : undefined; };
function drawStatus() {
  const f = faseAtual();
  $('statusTxt').innerHTML = '<b></b>' + (f ? `<a href="#inicio" data-vn style="color:inherit">${f === 'final' ? 'Final aberta · vote aqui e no Instagram' : f === 'fase1' ? '🔴 1ª fase aberta até 30/12 12h · vote nos stories do @winnersvolei' : f === 'quartas' && Date.now() < Date.parse('2027-01-02T15:00:00Z') ? '🏆 112 classificados · 2ª fase de 02/01 12h a 04/01 12h nos stories do @winnersvolei' : FASES[f] + ' aberta · vote nos stories do @winnersvolei'} · ver participantes ↓</a>` : S.cfg.inscricoes ? 'Inscrições abertas até 25/12 · grátis · todos os times do Brasil' : 'Inscrições em breve · voto 100% popular');
  const a = $('statusTxt').querySelector('[data-vn]'); if (a) a.onclick = e => { e.preventDefault(); if (vAtual !== 'inicio') location.hash = '#inicio'; setTimeout(() => $('votaAgora').scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); };
  const h = $('heroCtas'); if (h && f && f !== 'final') { h.innerHTML = `<a class="btn pri" href="#inicio" data-vn2>Ver participantes e votar</a><a class="btn sec" href="https://www.instagram.com/winnersvolei/" target="_blank" rel="noopener">Abrir @winnersvolei</a>`; h.querySelector('[data-vn2]').onclick = e => { e.preventDefault(); $('votaAgora').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; }
}

/* ---------- inscrição ---------- */
// mensagem de erro do envio: foto que o aparelho não abre, falta de conexão ou erro do servidor (com o código, pra suporte)
const FOTO_INV = 'Não consegui abrir essa imagem neste aparelho. Escolha outra foto (JPG ou PNG) ou tire um print dela e envie o print.';
function msgErro(err, permissao) {
  const t = String((err && (err.code || err.message)) || err);
  if (t.includes('foto-invalida')) return FOTO_INV;
  if (t.includes('permission')) return permissao;
  if (t.includes('resource-exhausted')) return 'O site está com muito acesso agora. Tente de novo em alguns minutos.';
  return 'Falhou o envio. Confira a conexão e tente de novo. (código: ' + t.slice(0, 60) + ')';
}
async function compress(file, max, q, lim = 280000) {
  const url = typeof file === 'string' ? file : URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('foto-invalida')); i.src = url; });
    let w = im.naturalWidth, h = im.naturalHeight, out = '';
    for (let k = 0; k < 4; k++) {
      const s = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(h * s);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', q);
      if (out.length < lim) break; max *= .8; q -= .08;
    }
    return out;
  } finally { if (typeof file !== 'string') URL.revokeObjectURL(url); }
}
const idade = v => { const d = new Date(v + 'T12:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
const FUNC = ['Dono do time', 'ADM do time', 'Técnico', 'Capitão'];
// avisa quando a foto é pequena (fica sem nitidez na arte pra postar)
function checarFoto(inp, hint) {
  const base = hint.textContent;
  inp.addEventListener('change', () => {
    hint.textContent = base; hint.style.color = '';
    const f = inp.files[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { if (Math.min(im.naturalWidth, im.naturalHeight) < 900) { hint.textContent = 'Essa foto é pequena e pode ficar sem nitidez na arte do atleta. Se tiver, envie a foto original, em tamanho maior (não use print).'; hint.style.color = '#b26a00'; } URL.revokeObjectURL(u); };
    im.src = u;
  });
}
/* ---------- votação aberta: participantes e onde votar, no topo da página inicial ---------- */
const VN_TXT = { fase1: 'A 1ª fase está no ar até <b>30/12 às 12h</b> (horário de Brasília). A votação é nas enquetes dos stories do @winnersvolei, uma por grupo. Os 2 mais votados de cada grupo passam.', quartas: 'Passaram de fase 112 atletas. Na 2ª fase é 1 contra 1: a votação dos duelos abre em <b>02/01 às 12h</b> e fecha em <b>04/01 às 12h</b> (horário de Brasília), 48 horas, nas enquetes dos stories do @winnersvolei. Os 4 vencedores com mais votos em cada posição vão pra final.', final: 'A final está no ar: vote aqui no site e também na enquete dos stories do @winnersvolei.' };
function drawVotaAgora() {
  const sec = $('votaAgora'); if (!sec) return;
  const G = S.grupos.filter(g => g.atletas && g.atletas.length), fase = faseAtual();
  if (!fase) { sec.hidden = true; return; }
  if (!G.length) { sec.hidden = false; $('vnTit').textContent = `${FASES[fase]}: vote no Instagram`; $('vnTxt').innerHTML = VN_TXT[fase] || ''; $('tabsH').innerHTML = ''; $('vnGrid').innerHTML = '<p class="hint" style="margin-top:12px">Os participantes e os grupos estão nos stories e nos posts do @winnersvolei.</p>'; return; }
  sec.hidden = false;
  const antes = fase === 'quartas' && Date.now() < Date.parse('2027-01-02T15:00:00Z');
  sec.querySelector('.btn.ig').textContent = antes ? 'Seguir o @winnersvolei pra votar em 02/01 12h' : 'Votar no Instagram @winnersvolei';
  sec.querySelector('.ctas + .hint').textContent = antes ? 'As enquetes dos duelos abrem em 02/01 às 12h nos stories do @winnersvolei e fecham em 04/01 às 12h (Brasília). Siga o perfil pra não perder.' : 'No perfil, toque na foto do @winnersvolei pra abrir os stories. Cada grupo tem a sua enquete.';
  sec.querySelector('.aovivo').innerHTML = antes ? '<span></span> Próxima votação: 02/01 às 12h' : '<span></span> Votação aberta';
  $('vnTit').textContent = fase === 'final' ? 'Final: vote nos finalistas' : fase === 'quartas' ? (antes ? '2ª fase: confira os duelos' : '2ª fase: vote nos duelos') : `${FASES[fase]}: vote nos participantes`;
  $('vnTxt').innerHTML = VN_TXT[fase] || 'A votação é nas enquetes dos stories do @winnersvolei.';
  if (!S.tabH || !POS.some(p => p.id === S.tabH)) S.tabH = (POS.find(p => G.some(g => g.fase === fase && g.pos === p.id)) || POS[0]).id;
  tabs($('tabsH'), S.tabH, p => { S.tabH = p; drawVotaAgora(); });
  const L = G.filter(g => g.fase === fase && g.pos === S.tabH).sort(ordemG);
  const card = id => { const a = atleta(id), f = img(a.foto); return `<button class="vp" data-id="${esc(id)}">${f ? `<img src="${f}" alt="" loading="lazy">` : `<span class="vi">${esc((a.nome || '?').slice(0, 1))}</span>`}<b>${esc(a.nome)}</b><small>${esc(a.time || '')}</small></button>`; };
  const link = fase === 'final' ? '<a href="#votar">Votar no site →</a>' : antes ? '<span style="font-size:12px;color:var(--mut)">Votação 02/01 12h → 04/01 12h</span>' : '<a href="https://www.instagram.com/winnersvolei/" target="_blank" rel="noopener">Votar na enquete →</a>';
  $('vnGrid').innerHTML = L.length ? L.map(g => `<div class="vgrp"><h4><span>${esc(nomeG(g))}</span>${link}</h4>${g.fase === 'quartas' ? `<div class="vg duelo">${card(g.atletas[0])}<span class="vx">X</span>${card(g.atletas[1])}</div>` : `<div class="vg">${g.atletas.map(card).join('')}</div>`}</div>`).join('')
    : '<p class="hint" style="margin-top:12px">Essa posição ainda não tem grupos nessa fase.</p>';
  $('vnGrid').querySelectorAll('.vp').forEach(b => b.onclick = () => openA(b.dataset.id));
}
/* ---------- vagas independentes ---------- */
const VAGAS_INDEP = 4;
const indepAbertas = () => (S.cfg.indepAbertas || []).filter(p => p !== 'tecnico' && POS.some(x => x.id === p));
const nTimes = pos => S.atletas.filter(a => a.pos === pos && !a.indep).length, nIndep = pos => S.atletas.filter(a => a.pos === pos && a.indep).length;
const ehWinners = v => /winner/.test(semAcento(v).replace(/[^a-z]/g, ''));
function cardIndep(pos, logado) {
  const lista = pos.map(p => `${esc(posN(p))} (${Math.max(0, VAGAS_INDEP - nIndep(p))} de ${VAGAS_INDEP} livres)`).join(', ');
  return `<div class="card" style="margin-top:12px"><span class="badge">Atleta independente</span><p style="margin:8px 0 0"><b>É atleta e o seu time não está inscrito no prêmio?</b></p><p class="hint">Se o seu time não está inscrito no prêmio, você mesmo pode pedir uma vaga independente. Em cada posição, as ${VAGAS_INDEP} vagas independentes abrem depois que as 20 vagas dos times forem preenchidas, por ordem de chegada. Não vale para atletas do Winner's nem de times inscritos.</p>`
    + (pos.length ? `<p><b>Abertas agora:</b> ${lista}.</p>${logado ? '<button class="btn sec" id="btnIndep">Pedir vaga independente</button>' : '<p class="hint">Entre com a sua conta Google (botão acima) pra pedir.</p>'}` : '<p class="hint"><b>Nenhuma posição aberta para independentes ainda.</b></p>') + '</div>';
}
function bindIndepBtn(st, pos) {
  const b = st.querySelector('#btnIndep'); if (!b) return;
  b.onclick = () => {
    $('selPosI').innerHTML = '<option value="">Escolha</option>' + pos.map(p => `<option value="${p}"${nIndep(p) >= VAGAS_INDEP ? ' disabled' : ''}>${posN(p)}${nIndep(p) >= VAGAS_INDEP ? ' (vagas preenchidas)' : ''}</option>`).join('');
    $('fTime').hidden = true; $('fIndep').hidden = false; $('fIndep').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}
function drawIndepStatus(st, mi, pos) {
  const L = { pendente: 'em análise (até 24h)', aprovado: 'aprovado', recusado: 'não aprovado' };
  const ativo = mi.find(i => i.status !== 'recusado');
  st.innerHTML = mi.map(i => `<div class="card" style="margin-top:12px"><span class="badge">Vaga independente</span><p style="margin:8px 0 0"><b>${esc(i.nome)}</b> · ${esc(posN(i.pos))} · ${esc(i.time)}</p><p>Pedido ${L[i.status] || i.status}${i.motivo ? '. Motivo: ' + esc(i.motivo) : ''}.</p>`
    + `<div class="ctas" style="margin:0;justify-content:flex-start">${i.status === 'aprovado' ? `<button class="btn pri" data-arte-i="${esc(i.id)}">Baixar arte pra postar</button>` : ''}${i.status !== 'recusado' && (S.cfg.inscricoes || pos.includes(i.pos)) ? `<button class="btn sec" data-ed="${esc(i.id)}">Editar pedido</button>` : ''}</div></div>`).join('')
    + (ativo ? '' : cardIndep(pos, true));
  st.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const i = mi.find(x => x.id === b.dataset.ed); if (i) editarIndicacao(i); });
  st.querySelectorAll('[data-arte-i]').forEach(b => b.onclick = () => { const i = mi.find(x => x.id === b.dataset.arteI); if (i) abrirArte('atleta', dadosArteAtleta(i, { nome: i.time })); });
  if (!ativo) bindIndepBtn(st, pos);
}
function bindIndep() {
  const f = $('fIndep'); checarFoto(f.foto, $('fotoHintI'));
  $('nascI').onchange = () => { const m = $('nascI').checked; $('autWrapI').hidden = !m; $('autI').required = m; };
  f.onsubmit = async e => {
    e.preventDefault(); const msg = $('fMsgI'), btn = $('fBtnI');
    if (!S.user) { toast(msg, 'Entre com sua conta Google (botão acima) pra enviar.'); return; }
    const d = {}; ['nome', 'ig', 'zap', 'time', 'pos', 'conq', 'camp'].forEach(k => d[k] = f[k].value.trim());
    if (ehWinners(d.time)) { toast(msg, "Atletas do Winner's não podem pedir vaga independente: só entram indicados pelo próprio time."); return; }
    const inscrito = S.timesPub.find(t => timeSolto(t.nome) && timeSolto(t.nome) === timeSolto(d.time));
    if (inscrito) { toast(msg, `O ${inscrito.nome} está inscrito no prêmio. Peça ao responsável do seu time pra te indicar.`); return; }
    if (nIndep(d.pos) >= VAGAS_INDEP) { toast(msg, `As vagas independentes de ${posN(d.pos)} já foram preenchidas.`); return; }
    btn.disabled = true; toast(msg, 'Preparando as imagens...');
    try {
      Object.assign(d, { indep: true, menor: f.menor.checked, email: S.user.email, uid: S.user.uid, respNome: d.nome, respFunc: 'Atleta independente', respZap: d.zap, timeKey: timeKey(d.time), vaga: 'indep__' + S.user.uid, decl: 'Declaração de veracidade (independente) aceita em ' + new Date().toLocaleString('pt-BR') });
      delete d.zap;
      if (await API.vagaUsada(d.vaga)) { toast(msg, 'Esta conta já fez um pedido de vaga independente.'); btn.disabled = false; return; }
      d.foto = await compress(f.foto.files[0], 1440, .86, 390000);
      d.aut = f.aut.files[0] ? await compress(f.aut.files[0], 1300, .75) : '';
      toast(msg, 'Enviando...'); const chave = idAleatorio();
      await API.inscrever(chave, d);
      S.insc = [...(S.insc || []), { ...d, id: chave, status: 'pendente' }]; f.reset(); $('autWrapI').hidden = true; f.hidden = true; toast(msg, ''); drawI();
      aviso('Pedido enviado!', `O seu pedido de vaga independente em <b>${esc(posN(d.pos))}</b> passa agora pela aprovação da organização, em até 24 horas. Você acompanha aqui na aba Inscrição e recebe o aviso no WhatsApp.`);
    } catch (err) { console.error(err); toast(msg, 'Não deu pra enviar. A vaga pode ter fechado ou esta conta já fez um pedido. Dúvidas: botão Fale conosco. (código: ' + (err && (err.code || err.message)) + ')'); }
    btn.disabled = false;
  };
}
async function drawI() {
  $('inscLogin').innerHTML = S.user ? loginHTML('Conta do responsável pelo time') : `<div><b>Área do time: entre aqui</b><div class="hint">O responsável pelo time entra com a conta Google pra cadastrar o time, indicar e editar os atletas e baixar as artes.</div></div><button class="btn pri" data-in>Entrar com Google</button>`; bindLogin($('inscLogin'));
  const f = $('fInsc'), ft = $('fTime'), st = $('inscStatus');
  f.hidden = ft.hidden = $('fIndep').hidden = true;
  const fechado = !S.cfg.inscricoes, indepPos = indepAbertas();
  const cardFechado = `<div class="card" style="margin-top:12px"><b>As inscrições dos times estão fechadas.</b><p class="hint">Acompanhe o prêmio no site e no @winnersvolei.</p>${isAdmin() ? '<p class="hint"><b>Você é o organizador:</b> pra abrir, vá em <a href="#admin">Painel</a> › Configuração › Abrir inscrições.</p>' : ''}</div>`;
  if (fechado && !S.user) { st.innerHTML = cardFechado + cardIndep(indepPos, false); return; }
  if (!S.user) { st.innerHTML = `<div class="card" style="margin-top:12px"><b>Como funciona</b><ol class="steps"><li>O dono, ADM ou técnico do time entra com a conta Google e cadastra o time.</li><li>A organização confere e aprova o cadastro.</li><li>Com o time aprovado, o responsável indica os atletas: no máximo 1 por posição.</li></ol><p class="hint">É atleta e o seu time <b>não</b> está inscrito no prêmio? Veja abaixo como pedir a vaga independente.</p></div>` + cardIndep(indepPos, false); return; }
  if (S.time === undefined || (S.time && S.time.status === 'pendente')) { try { S.time = await API.meuTime(S.user.uid); } catch (e) { S.time = S.time || null; } }
  const T = S.time;
  if (!T) {
    if (S.insc === null) { try { S.insc = await API.minhasInscricoes(S.user.uid); } catch (e) { S.insc = []; } }
    const mi = (S.insc || []).filter(i => i.indep);
    if (mi.length) { drawIndepStatus(st, mi, indepPos); return; }
    if (fechado) { st.innerHTML = cardFechado + cardIndep(indepPos, true); bindIndepBtn(st, indepPos); return; }
  }
  if (!T) { st.innerHTML = cardIndep(indepPos, true) + `<div class="card" style="margin-top:12px"><b>Responsável por um time? Passo 1 de 2: cadastre o seu time</b><p class="hint">Cada time tem um único responsável, e cada conta Google cadastra um time só. <b>Atleta independente não cadastra time:</b> use o botão "Pedir vaga independente" acima.</p><p class="hint"><b>Importante:</b> primeiro a organização precisa aprovar o cadastro do time, o que leva até 24 horas. Só depois da aprovação você consegue indicar os atletas aqui.</p></div>`; ft.hidden = false; bindIndepBtn(st, indepPos); return; }
  const TL = { pendente: 'Cadastro recebido e em análise. A organização libera o time em até 24 horas. Assim que for aprovado, volte aqui pra indicar os atletas.', aprovado: 'Time aprovado. Indique abaixo os atletas, no máximo 1 por posição.', recusado: 'Cadastro não aprovado.' };
  if (S.insc === null && T.status === 'aprovado') { try { S.insc = await API.minhasInscricoes(S.user.uid); } catch (e) { S.insc = []; } }
  const L = { pendente: 'em análise (até 24h)', aprovado: 'aprovada', recusado: 'não aprovada' };
  const usadas = (S.insc || []).filter(i => i.status !== 'recusado');
  st.innerHTML = `<div class="card" style="margin-top:12px"><b>${esc(T.nome)}</b> · ${esc(T.ig)}<p>${TL[T.status] || ''}${T.motivo ? ' Motivo: ' + esc(T.motivo) : ''}</p>${T.status === 'aprovado' ? '<button class="btn pri arte-btn" data-arte-t="1">Baixar arte do time pra postar</button>' : ''}${T.status === 'aprovado' ? `<div class="posok">${POS.map(p => { const i = usadas.find(x => x.pos === p.id); return `<div class="${i ? 'on' : ''}"><small>${p.l}</small><b>${i ? esc(i.nome) + ' · ' + L[i.status] : 'vaga livre'}</b>${!i && S.cfg.inscricoes ? `<button class="tfoto tarte" data-ind="${p.id}">Indicar atleta nesta vaga →</button>` : ''}${i ? (S.cfg.inscricoes ? `<button class="tfoto tarte" data-ed="${esc(i.id)}">Editar indicação</button>` : '<span class="hint" style="display:block;margin-top:4px">Edição encerrada</span>') : ''}${i && i.status === 'aprovado' ? `<button class="tfoto tarte" data-arte-i="${esc(i.id)}">Baixar arte pra postar</button>` : ''}</div>`; }).join('')}</div>` : ''}<p class="hint">Responsável: ${esc(T.respNome)} (${esc(T.respFunc)}). Dúvidas: botão Fale conosco.</p>${T.status !== 'recusado' ? '<button class="btn sec" data-edt="1" style="min-height:38px">Editar dados do time</button>' : ''}</div>`;
  if (T.status !== 'recusado') logoBox(st, T);
  st.querySelectorAll('[data-edt]').forEach(b => b.onclick = () => editarTime(T));
  // atalho: o card da vaga livre leva ao formulário (mais abaixo) já com a posição escolhida
  st.querySelectorAll('[data-ind]').forEach(b => b.onclick = () => { const f = $('fInsc'), sel = $('selPos'); if (!f || f.hidden) return; sel.value = b.dataset.ind; f.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => f.nome.focus({ preventScroll: true }), 500); });
  st.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const i = (S.insc || []).find(x => x.id === b.dataset.ed); if (i) editarIndicacao(i); });
  st.querySelectorAll('[data-arte-t]').forEach(b => b.onclick = () => abrirArte('time', dadosArteTime(T)));
  st.querySelectorAll('[data-arte-i]').forEach(b => b.onclick = () => { const i = (S.insc || []).find(x => x.id === b.dataset.arteI); if (i) abrirArte('atleta', dadosArteAtleta(i, T)); });
  st.querySelectorAll('[data-tf]').forEach(inp => inp.onchange = () => {
    const i = usadas.find(x => x.id === inp.dataset.tf), file = inp.files[0]; if (!i || !file) return;
    const d = $('dlg'), url = URL.createObjectURL(file);
    d.innerHTML = `<div class="mb"><h3 style="margin:0 0 8px">Trocar a foto de ${esc(i.nome)}?</h3><img src="${url}" alt="" style="width:100%;max-height:340px;object-fit:contain;border-radius:10px;background:#f3f3f3"><p><b>Atenção:</b> a foto só pode ser trocada <b>uma vez</b>. Depois de confirmar, não dá pra trocar de novo.</p><p class="hint" id="tfMsg"></p><button class="btn pri" id="tfOk">Confirmar troca</button> <button class="btn sec" id="dClose">Cancelar</button></div>`;
    d.showModal(); d.onclose = () => { URL.revokeObjectURL(url); inp.value = ''; };
    $('dClose').onclick = () => d.close();
    $('tfOk').onclick = async () => {
      $('tfOk').disabled = true; $('tfMsg').textContent = 'Enviando...';
      try {
        const foto = await compress(file, 1440, .86, 390000), site = i.status === 'aprovado' ? await compress(foto, 380, .78) : '';
        await API.trocarFoto(i.id, foto, site); i.foto = foto; i.fotoTrocada = true;
        if (site) { try { S.atletas = await fresco('atletas', API.atletas); drawA(); } catch (e) { } }
        d.close(); drawI(); aviso('Foto trocada ✅', i.status === 'aprovado' ? 'A foto nova já aparece no site.' : 'A foto nova vai junto com a indicação pra aprovação.');
      } catch (e) { console.error(e); $('tfMsg').textContent = 'Não deu pra trocar a foto. Se ela já foi trocada uma vez, não dá pra trocar de novo. Dúvidas: botão Fale conosco.'; $('tfOk').disabled = false; }
    };
  });
  if (T.status !== 'aprovado' || fechado) return;
  [...$('selPos').options].forEach(o => { if (o.value) { o.disabled = usadas.some(i => i.pos === o.value); o.textContent = posN(o.value) + (o.disabled ? ' (já indicado)' : ''); } });
  f.hidden = usadas.length >= POS.length;
}
// logo do time: o responsável envia (ou troca) aqui, e o time aprovado aparece com ela na faixa de times participantes
function logoBox(st, T) {
  const tem = img(T.logo), p = S.timesPub.find(x => x.uid === S.user.uid);
  if (tem && T.status === 'aprovado' && (!p || !p.logo)) publicar({ ...T, id: S.user.uid });
  const box = document.createElement('div'); box.className = 'card'; box.style.marginTop = '12px';
  box.innerHTML = `<div style="display:flex;gap:14px;align-items:center">${tem ? `<img src="${tem}" alt="" style="width:64px;height:64px;border-radius:50%;object-fit:contain;background:#fff;flex:none;box-shadow:inset 0 0 0 2px rgba(226,185,78,.6)">` : ''}<div><b>${tem ? 'Logo do time' : 'Falta a logo do time'}</b><p class="hint" style="margin:4px 0 0">${tem ? 'É ela que aparece na faixa de times participantes. Pode trocar quando quiser.' : 'Envie a logo pra ela aparecer na faixa de times participantes, na página inicial. Pode ser print do perfil do time.'}</p></div></div><label class="btn ${tem ? 'sec' : 'pri'}" style="margin-top:10px;cursor:pointer">${tem ? 'Trocar logo' : 'Enviar logo'}<input type="file" accept="image/*" hidden></label><p class="hint" data-lmsg></p>`;
  st.append(box);
  box.querySelector('input').onchange = async e => {
    const file = e.target.files[0], m = box.querySelector('[data-lmsg]'); if (!file) return;
    m.textContent = 'Enviando...';
    try {
      const d = await compress(file, 240, .85); await API.setLogo(S.user.uid, d); T.logo = d;
      if (T.status === 'aprovado') await publicar({ ...T, id: S.user.uid });
      drawI();
    } catch (err) { console.error(err); m.textContent = 'Não deu pra salvar a logo agora. Mande a logo pelo botão Fale conosco que a gente coloca.'; }
  };
}
/* ---------- arte pra postar (gerada no navegador) ---------- */
const dadosArteTime = t => ({ nome: t.nome, ig: t.ig || '', logo: img(t.logo) });
const dadosArteAtleta = (i, t = {}) => { const p = POS.find(x => x.id === i.pos) || {}; return { nome: i.nome, ig: i.ig || '', cat: p.cat || 'm', posNome: p.n || '', time: i.time || t.nome || '', timeLogo: img(t.logo) || img(i.timeLogo), foto: img(i.foto) }; };
const arqNome = s => semAcento(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'arte';
async function abrirArte(kind, d) {
  const dl = $('dlg'); let fmt = 'story', blob = null, url = '';
  dl.innerHTML = `<div class="mb arte-mb"><h3 style="margin:0 0 4px">Arte pra postar</h3><p class="hint" style="margin:0 0 10px">Poste no story ou no feed e marque o <b>@winnersvolei</b>.</p><div class="seg"><button class="on" data-fmt="story">Story</button><button data-fmt="feed">Feed</button></div><div class="arte-prev"><span class="hint" id="arteMsg">Gerando a arte...</span><img id="arteImg" alt="Prévia da arte" hidden></div><div class="ctas" style="margin:12px 0 0"><button class="btn pri" id="arteBaixar" disabled>Baixar</button><button class="btn sec" id="arteShare" disabled hidden>Compartilhar</button><button class="btn sec" id="dClose">Fechar</button></div></div>`;
  dl.showModal(); dl.onclose = () => { if (url) URL.revokeObjectURL(url); };
  $('dClose').onclick = () => dl.close();
  const nomeArq = () => `premio-winners-${arqNome(d.nome)}-${fmt}.png`;
  const gerar = async () => {
    $('arteBaixar').disabled = $('arteShare').disabled = true; $('arteImg').hidden = true; $('arteMsg').hidden = false; $('arteMsg').textContent = 'Gerando a arte...';
    try {
      const { desenharVariacao } = await import('./arte.js?v=2');
      const cv = await desenharVariacao('editorial', kind, d, fmt);
      blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
      if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
      $('arteImg').src = url; $('arteImg').hidden = false; $('arteMsg').hidden = true; $('arteBaixar').disabled = false;
      const f = new File([blob], nomeArq(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { $('arteShare').hidden = false; $('arteShare').disabled = false; }
    } catch (e) { $('arteMsg').textContent = 'Não deu pra gerar a arte. Tente de novo ou fale com a organização.'; }
  };
  dl.querySelectorAll('[data-fmt]').forEach(b => b.onclick = () => { if (b.dataset.fmt === fmt) return; fmt = b.dataset.fmt; dl.querySelectorAll('[data-fmt]').forEach(x => x.classList.toggle('on', x === b)); gerar(); });
  $('arteBaixar').onclick = () => { const a = document.createElement('a'); a.href = url; a.download = nomeArq(); document.body.appendChild(a); a.click(); a.remove(); };
  $('arteShare').onclick = async () => { try { await navigator.share({ files: [new File([blob], nomeArq(), { type: 'image/png' })], text: 'Marque o @winnersvolei 🏆' }); } catch (e) { } };
  gerar();
}
// o responsável edita a indicação enquanto as inscrições estão abertas; a edição volta pra aprovação
// o responsável corrige os dados do próprio time (@, nome, função e WhatsApp do responsável).
// O nome do time não muda por aqui (é único no prêmio): pra trocar, chame a organização.
function editarTime(T) {
  const d = $('dlg');
  d.innerHTML = `<form class="mb" id="fEdT" style="width:min(440px,92vw);max-height:86vh;overflow:auto"><h3 style="margin:0 0 4px">Editar dados do time</h3><p class="hint" style="margin:0 0 10px">${esc(T.nome)}. A mudança vale na hora. Pra trocar o nome do time, chame no Fale conosco.</p>
    <label>@ do Instagram do time<input required name="ig" maxlength="40" value="${esc(T.ig)}"></label>
    <label>Seu nome (responsável)<input required name="respNome" maxlength="80" value="${esc(T.respNome)}"></label>
    <label>Sua função no time<select required name="respFunc">${FUNC.map(x => `<option${x === T.respFunc ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Seu WhatsApp (com DDD)<input required name="respZap" maxlength="20" inputmode="tel" value="${esc(T.respZap)}"></label>
    <p class="hint" id="edTMsg"></p><div class="ctas" style="margin:8px 0 0"><button class="btn pri" id="edTOk">Salvar</button><button type="button" class="btn sec" id="dClose">Cancelar</button></div></form>`;
  d.showModal(); $('dClose').onclick = () => d.close();
  const f = $('fEdT');
  f.onsubmit = async e => {
    e.preventDefault(); const m = $('edTMsg'); $('edTOk').disabled = true; m.textContent = 'Salvando...';
    const n = {}; ['ig', 'respNome', 'respFunc', 'respZap'].forEach(k => n[k] = f[k].value.trim());
    n.ig = n.ig.replace(/\s+/g, ''); if (n.ig && !n.ig.startsWith('@')) n.ig = '@' + n.ig;
    const mud = {}; Object.keys(n).forEach(k => { if (n[k] !== (T[k] || '')) mud[k] = n[k]; });
    if (!Object.keys(mud).length) { d.close(); return; }
    try {
      await API.setTime(S.user.uid, mud); Object.assign(T, mud);
      if (T.status === 'aprovado' && mud.ig) await publicar({ ...T, id: S.user.uid });
      d.close(); drawI(); aviso('Dados do time salvos ✅', 'As alterações já valem no site.');
    } catch (err) { console.error(err); m.textContent = 'Não deu pra salvar agora. Tente de novo ou chame no Fale conosco. (código: ' + String((err && (err.code || err.message)) || err).slice(0, 60) + ')'; $('edTOk').disabled = false; }
  };
}
function editarIndicacao(i) {
  const d = $('dlg'), CONQ = ['MVP', 'Destaque de partida', 'Seleção dos melhores', 'Técnico de time'];
  d.innerHTML = `<form class="mb" id="fEd" style="width:min(440px,92vw);max-height:86vh;overflow:auto"><h3 style="margin:0 0 4px">Editar indicação</h3><p class="hint" style="margin:0 0 10px">${esc(posN(i.pos))}. Ao salvar, a indicação <b>volta pra aprovação</b> da organização (até 24 horas)${i.status === 'aprovado' ? ' e o site continua mostrando a versão aprovada até lá' : ''}.</p>
    <label>Nome do atleta<input required name="nome" maxlength="60" value="${esc(i.nome)}"></label>
    <label>@ do Instagram<input required name="ig" maxlength="40" value="${esc(i.ig)}"></label>
    <label>O que conquistou<select required name="conq">${CONQ.map(c => `<option${c === i.conq ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>Em qual campeonato de 2026<input required name="camp" maxlength="80" value="${esc(i.camp)}"></label>
    <label>Foto do atleta${img(i.foto) ? `<img src="${img(i.foto)}" alt="" style="display:block;width:96px;height:120px;object-fit:cover;border-radius:10px;margin:6px 0">` : ''}<input type="file" accept="image/*" name="foto"><span class="hint" id="edFotoHint">Só envie se quiser trocar a foto.</span></label>
    <p class="hint" id="edMsg"></p><div class="ctas" style="margin:8px 0 0"><button class="btn pri" id="edOk">Salvar e enviar pra aprovação</button><button type="button" class="btn sec" id="dClose">Cancelar</button></div></form>`;
  d.showModal(); $('dClose').onclick = () => d.close();
  const f = $('fEd'); checarFoto(f.foto, $('edFotoHint'));
  f.onsubmit = async e => {
    e.preventDefault(); $('edOk').disabled = true; $('edMsg').textContent = 'Enviando...';
    try {
      const n = {}; ['nome', 'ig', 'conq', 'camp'].forEach(k => n[k] = f[k].value.trim());
      if (f.foto.files[0]) n.foto = await compress(f.foto.files[0], 1440, .86, 390000);
      await API.editarInsc(i.id, n); Object.assign(i, n, { status: 'pendente', motivo: '', editado: true });
      d.close(); drawI(); aviso('Edição enviada ✅', `As alterações de <b>${esc(n.nome)}</b> voltaram pra aprovação da organização. A liberação sai em até 24 horas.`);
    } catch (err) { console.error(err); $('edMsg').textContent = (String(err && (err.code || err.message)).includes('permission') ? 'Não deu pra salvar: o sistema recusou a alteração.' : 'Não deu pra salvar: falha de conexão. Tente de novo.') + ' Se continuar, mande um print desta tela no Fale conosco. (código: ' + (err && (err.code || err.message) || 'erro') + ')'; $('edOk').disabled = false; }
  };
}
function aviso(tit, txt) { const d = $('dlg'); d.innerHTML = `<div class="mb"><h3 style="margin:0 0 8px">${tit}</h3><p>${txt}</p><button class="btn pri" id="dClose">Entendi</button></div>`; d.showModal(); $('dClose').onclick = () => d.close(); }
const soDig = v => String(v || '').replace(/\D/g, '');
function idAleatorio() { const b = crypto.getRandomValues(new Uint8Array(32)); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); }
const semAcento = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const timeKey = v => semAcento(v).replace(/[^a-z0-9]+/g, ' ').trim().replace(/ /g, '-').slice(0, 80);
// comparação mais solta só pra alertar o admin (ignora palavras como volei, time, equipe)
const timeSolto = v => semAcento(v).replace(/\b(volei|voleibol|volley|vb|time|equipe|clube|club|ec|fc|team)\b/g, '').replace(/[^a-z0-9]/g, '');
function bindForm() {
  const f = $('fInsc');
  bindIndep();
  checarFoto(f.foto, $('fotoHint'));
  $('selPos').innerHTML = '<option value="">Escolha</option>' + CATS.map(k => `<optgroup label="${k.n}">${POS.filter(p => p.cat === k.id).map(p => `<option value="${p.id}">${p.l}</option>`).join('')}</optgroup>`).join('');
  $('nasc').onchange = () => { const m = $('nasc').checked; $('autWrap').hidden = !m; $('aut').required = m; };
  f.onsubmit = async e => {
    e.preventDefault(); const msg = $('fMsg'), btn = $('fBtn');
    if (!S.user) { toast(msg, 'Entre com sua conta Google (botão acima) pra enviar.'); $('inscLogin').scrollIntoView({ behavior: 'smooth' }); return; }
    btn.disabled = true; toast(msg, 'Preparando as imagens...');
    try {
      const d = {}; ['nome', 'ig', 'pos', 'conq', 'camp'].forEach(k => d[k] = f[k].value.trim());
      d.menor = f.menor.checked;
      d.email = S.user.email; d.uid = S.user.uid; d.decl = 'Declaração de veracidade aceita em ' + new Date().toLocaleString('pt-BR');
      const T = S.time; d.time = T.nome; d.timeKey = T.key; d.respNome = T.respNome; d.respFunc = T.respFunc; d.vaga = d.pos + '__' + S.user.uid;
      if (await API.vagaUsada(d.vaga)) { toast(msg, `O ${T.nome} já indicou um atleta em ${posN(d.pos)}. Cada time indica só 1 atleta por posição.`); btn.disabled = false; return; }
      const chave = idAleatorio();
      d.foto = await compress(f.foto.files[0], 1440, .86, 390000);
      d.aut = f.aut.files[0] ? await compress(f.aut.files[0], 1300, .75) : '';
      toast(msg, 'Enviando...');
      await API.inscrever(chave, d);
      S.insc = [...(S.insc || []), { ...d, id: chave, status: 'pendente' }]; f.reset(); $('autWrap').hidden = true; $('aut').required = false; drawI(); toast(msg, ''); aviso('Indicação enviada!', `A indicação de <b>${esc(d.nome)}</b> passa agora pela aprovação da organização. Aguarde a liberação em até 24 horas. Você acompanha o status aqui na aba Inscrição.`);
      $('inscStatus').scrollIntoView({ behavior: 'smooth' });
    } catch (err) { toast(msg, msgErro(err, S.cfg.inscricoes ? 'Não foi possível enviar. Tente de novo ou chame no Fale conosco.' : 'As inscrições estão fechadas.')); }
    btn.disabled = false;
  };
}

function bindTime() {
  const f = $('fTime');
  f.respFunc.innerHTML = '<option value="">Escolha</option>' + FUNC.map(x => `<option>${x}</option>`).join('');
  f.onsubmit = async e => {
    e.preventDefault(); const msg = $('tMsg'), btn = $('tBtn');
    if (!S.user) { toast(msg, 'Entre com a sua conta Google (botão acima).'); return; }
    const d = {}; ['respNome', 'respFunc', 'respZap', 'nome', 'ig'].forEach(k => d[k] = f[k].value.trim());
    d.key = timeKey(d.nome); d.email = S.user.email;
    if (!d.key) { toast(msg, 'Confira o nome do time.'); return; }
    btn.disabled = true;
    try {
      d.logo = await compress(f.logo.files[0], 240, .85);
      if (await API.nomeUsado(d.key)) { toast(msg, `Já existe um time cadastrado com o nome "${d.nome}". Cada time tem um só responsável. Se o seu time foi cadastrado por outra pessoa, chame no Fale conosco.`); btn.disabled = false; return; }
      try { await API.cadastrarTime(S.user.uid, d); }
      catch (e1) { if (!String(e1.message || e1).includes('permission')) throw e1; const { logo, ...sem } = d; await API.cadastrarTime(S.user.uid, sem); } // regras antigas sem o campo logo
      S.time = { ...d, uid: S.user.uid, status: 'pendente' }; f.reset(); toast(msg, ''); drawI(); aviso('Cadastro do time enviado!', 'Agora a organização confere e libera o cadastro do time em até 24 horas. Só depois dessa aprovação dá pra indicar os atletas. Volte aqui na aba Inscrição pra acompanhar.'); $('inscStatus').scrollIntoView({ behavior: 'smooth' });
    } catch (err) { toast(msg, msgErro(err, S.cfg.inscricoes ? 'Não deu pra cadastrar: esta conta já tem um time ou o nome já foi usado. Chame no Fale conosco.' : 'As inscrições estão fechadas.')); }
    btn.disabled = false;
  };
}

/* ---------- painel do organizador ---------- */
const A = { tab: 'pend', pos: 'ponteiro', lista: null, times: null };
async function drawAdmin() {
  const el = $('admArea');
  if (!isAdmin()) { el.innerHTML = `<div class="card login" id="admLogin"></div>`; $('admLogin').innerHTML = S.user ? loginHTML('Esta conta não é administradora. Saia e entre com a conta Google do organizador.') : `<div><b>Painel da organização</b><div class="hint">Entre com a conta Google do organizador. Dica: salve este endereço nos favoritos: ${SITE}/#admin</div></div><button class="btn pri" data-in>Entrar com Google</button>`; bindLogin($('admLogin')); return; }
  if (!A.lista) A.lista = await API.inscricoes().catch(() => null);
  if (!A.times) A.times = await API.times().catch(() => null);
  const nP = (A.lista || []).filter(i => i.status === 'pendente').length + (A.times || []).filter(t => t.status === 'pendente').length;
  el.innerHTML = `<div class="tabs"><button data-t="pend" class="${A.tab === 'pend' ? 'on' : ''}">Pendentes${nP ? ` <span class="nb">${nP}</span>` : ''}</button><button data-t="times" class="${A.tab === 'times' ? 'on' : ''}">Times</button><button data-t="insc" class="${A.tab === 'insc' ? 'on' : ''}">Inscrições</button><button data-t="grupos" class="${A.tab === 'grupos' ? 'on' : ''}">Grupos e votação</button><button data-t="cfg" class="${A.tab === 'cfg' ? 'on' : ''}">Configuração</button></div><div class="tabs" id="admPos"></div><div id="admBody"><p class="hint">Carregando...</p></div>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { A.tab = b.dataset.t; if (A.tab === 'pend') { A.lista = null; A.times = null; } drawAdmin(); });
  if (!['cfg', 'times', 'pend'].includes(A.tab)) tabs($('admPos'), A.pos, p => { A.pos = p; drawAdmin(); });
  try { await ({ pend: el => admInsc(el, true), times: admTimes, insc: admInsc, grupos: admGrupos, cfg: admCfg })[A.tab]($('admBody')); }
  catch (e) { $('admBody').innerHTML = `<p class="hint">Erro: ${esc(e.message || e)}</p>`; }
}
async function admCfg(el) {
  el.innerHTML = `<div class="card"><h3>Inscrições</h3><p>Agora estão <b>${S.cfg.inscricoes ? 'ABERTAS' : 'FECHADAS'}</b>.</p><button class="btn pri" id="tgI">${S.cfg.inscricoes ? 'Fechar inscrições' : 'Abrir inscrições'}</button></div>
    <div class="card" style="margin-top:12px"><h3>Vagas independentes</h3><p class="hint">${VAGAS_INDEP} por posição, para atletas de times não inscritos, que pedem a vaga eles mesmos. Abrem sozinhas quando a posição completa 20 aprovados dos times. Se as inscrições dos times fecharem antes disso, abra aqui pra preencher as vagas que sobraram.</p>${POS.filter(p => p.id !== 'tecnico').map(p => { const ab = indepAbertas().includes(p.id); return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)"><span><b>${esc(p.l)}</b><br><small>${nTimes(p.id)}/20 dos times · ${nIndep(p.id)}/${VAGAS_INDEP} independentes · ${ab ? 'ABERTAS' : 'fechadas'}</small></span><button class="btn ${ab ? 'sec' : 'pri'}" data-ind="${p.id}" style="min-height:36px;padding:0 14px">${ab ? 'Fechar' : 'Abrir'}</button></div>`; }).join('')}</div>`;
  el.querySelectorAll('[data-ind]').forEach(b => b.onclick = async () => { const p = b.dataset.ind, cur = S.cfg.indepAbertas || [], l = cur.includes(p) ? cur.filter(x => x !== p) : [...cur, p]; b.disabled = true; await API.setConfig({ indepAbertas: l }); S.cfg.indepAbertas = l; drawAdmin(); drawI(); drawCont(); });
  el.insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:12px"><h3>Fotos grandes dos indicados</h3><p class="hint">Baixa num arquivo .zip as fotos na maior qualidade guardada (até 1440 px) dos indicados <b>aprovados</b>, pra fazer as artes. O nome de cada foto tem a posição, o código do atleta e o nome. Não gasta cota extra e as fotos continuam privadas.</p><div class="ctas" style="justify-content:flex-start;margin:0">${CATS.map(k => `<button class="btn sec" data-zip="${k.id}">${k.id === 't' ? 'Técnicos' : k.n}</button>`).join('')}<button class="btn pri" data-zip="">Todos</button></div><p class="hint" id="zipMsg"></p></div>`);
  el.querySelectorAll('[data-zip]').forEach(b => b.onclick = () => baixarFotos(b.dataset.zip));
  $('tgI').onclick = async () => { await API.setConfig({ inscricoes: !S.cfg.inscricoes }); S.cfg.inscricoes = !S.cfg.inscricoes; drawAdmin(); drawI(); drawStatus(); };
}
/* ---------- zip das fotos grandes (Painel) ---------- */
// ZIP sem compressão (as fotos já são JPEG): gerado no navegador, sem servidor
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipar(arqs) {
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for (const { nome, dados } of arqs) {
    const n = enc.encode(nome), crc = crc32(dados), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, dados.length, true); h.setUint32(22, dados.length, true); h.setUint16(26, n.length, true);
    partes.push(h.buffer, n, dados);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, dados.length, true); c.setUint32(24, dados.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, n); off += 30 + n.length + dados.length;
  }
  const tam = central.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, arqs.length, true); e.setUint16(10, arqs.length, true); e.setUint32(12, tam, true); e.setUint32(16, off, true);
  return new Blob([...partes, ...central, e.buffer], { type: 'application/zip' });
}
const b64bytes = url => { const b = atob(url.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const slug = v => semAcento(v).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
async function baixarFotos(cat) {
  const m = $('zipMsg'); m.textContent = 'Preparando...';
  try {
    if (!A.lista) A.lista = await API.inscricoes();
    const L = A.lista.filter(i => i.status === 'aprovado' && img(i.foto) && (!cat || (POS.find(p => p.id === i.pos) || {}).cat === cat));
    if (!L.length) { m.textContent = 'Nenhum indicado aprovado com foto nessa categoria.'; return; }
    const arqs = L.map(i => ({ nome: `${i.pos}__${i.id}__${slug(i.nome)}.jpg`, dados: b64bytes(i.foto) }));
    const csv = 'arquivo;codigo;nome;instagram;time;posicao\n' + L.map((i, k) => [arqs[k].nome, i.id, i.nome, i.ig, i.time, posN(i.pos)].map(x => String(x || '').replace(/;/g, ',')).join(';')).join('\n');
    arqs.push({ nome: 'lista.csv', dados: new TextEncoder().encode('\ufeff' + csv) });
    const blob = zipar(arqs), nome = `fotos-indicados-${cat ? ({ m: 'masculino', f: 'feminino', t: 'tecnicos' })[cat] || cat : 'todos'}.zip`;
    const file = new File([blob], nome, { type: 'application/zip' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) { try { await navigator.share({ files: [file] }); m.textContent = `${L.length} fotos.`; return; } catch (e) { if (e.name === 'AbortError') { m.textContent = ''; return; } } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
    m.textContent = `${L.length} fotos (${(blob.size / 1048576).toFixed(1)} MB) em ${nome}.`;
  } catch (e) { console.error(e); m.textContent = 'Não deu pra gerar o arquivo: ' + (e.code || e.message); }
}
async function publicar(t) {
  try {
    const d = { uid: t.id, nome: t.nome, ig: t.ig || '', logo: img(t.logo) ? await compress(t.logo, 200, .85) : '' };
    await API.pubTime(t.id, d); S.timesPub = [...S.timesPub.filter(p => p.uid !== t.id), d]; idbSet('timesPub', { t: Date.now(), v: S.timesPub }); drawTimes();
  } catch (e) { console.error(e); }
}
// times aprovados antes da vitrine existir (ou recusados depois) ficam em dia quando o admin abre a aba Times
async function syncPub(T) {
  for (const t of T) {
    const p = S.timesPub.find(x => x.uid === t.id);
    if (t.status === 'aprovado' && (!p || p.nome !== t.nome || (!p.logo && img(t.logo)))) await publicar(t);
    if (t.status !== 'aprovado' && p) { await API.despubTime(t.id).catch(() => { }); S.timesPub = S.timesPub.filter(x => x.uid !== t.id); drawTimes(); }
  }
}
// aviso ao responsável pelo WhatsApp: abre a conversa com a mensagem pronta (sem custo, sem servidor)
const zapNum = v => { let n = soDig(v); if (n.length === 10 || n.length === 11) n = '55' + n; return n.length >= 12 ? n : ''; };
const SITE = 'premio.winnersvolei.com.br';
const catPos = id => { const p = POS.find(x => x.id === id) || {}; return p.cat === 't' ? 'Técnico' : `${p.cat === 'f' ? 'Feminino' : 'Masculino'} · ${p.n || id}`; };
const nome1 = v => String(v || '').trim().split(' ')[0] || 'tudo bem';
function msgTime(t) {
  return t.status === 'aprovado'
    ? `🏆 Oi, ${nome1(t.respNome)}! O cadastro do *${t.nome}* no *Prêmio Winner's Melhores do Ano 2026* foi aprovado! ✅ Já dá pra indicar seus atletas em ${SITE}, na aba Inscrição. A arte do time pra postar também já está pronta lá: é só baixar e marcar o @winnersvolei. Boa sorte! 💚`
    : `🏆 Oi, ${nome1(t.respNome)}! O cadastro do *${t.nome}* no *Prêmio Winner's Melhores do Ano 2026* não foi aprovado${t.motivo ? `. Motivo: ${t.motivo}` : '.'} Se quiser corrigir alguma informação, é só responder aqui.`;
}
function msgInsc(i) {
  if (i.indep) return i.status === 'aprovado'
    ? `🏆 Oi, ${nome1(i.nome)}! O seu pedido de vaga independente em *${catPos(i.pos)}* no *Prêmio Winner's Melhores do Ano 2026* foi aprovado! ✅ Você já aparece no site ${SITE}. A arte pra postar está pronta na aba Inscrição: é só baixar e marcar o @winnersvolei. 💚`
    : `🏆 Oi, ${nome1(i.nome)}! O seu pedido de vaga independente em *${catPos(i.pos)}* não foi aprovado${i.motivo ? `. Motivo: ${i.motivo}` : '.'} Qualquer dúvida, é só responder aqui.`;
  return i.status === 'aprovado'
    ? `🏆 Oi, ${nome1(i.respNome)}! A indicação de *${i.nome}* (${catPos(i.pos)}) foi aprovada! ✅ Já aparece no site ${SITE}. A arte de indicação pra postar está pronta na aba Inscrição: é só baixar e marcar o @winnersvolei. Sigam o @winnersvolei pra acompanhar a votação! 💚`
    : `🏆 Oi, ${nome1(i.respNome)}! A indicação de *${i.nome}* (${catPos(i.pos)}) não foi aprovada${i.motivo ? `. Motivo: ${i.motivo}` : '.'} A vaga do time nessa posição foi liberada, e você pode indicar outro atleta no site.`;
}
const zapDe = i => i.respZap || ((A.times || []).find(t => t.id === i.uid) || {}).respZap || '';
const zapBtn = (num, txt, cls = 'btn sec') => { const n = zapNum(num); return n ? `<a class="${cls}" href="https://wa.me/${n}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Avisar no WhatsApp</a>` : ''; };
function avisoZap(tit, txt, num, msg) { aviso(tit, txt + (zapNum(num) ? '' : '<br><small>O WhatsApp do responsável não está no cadastro.</small>')); const b = zapBtn(num, msg, 'btn pri'); if (b) $('dClose').insertAdjacentHTML('beforebegin', b + ' '); $('dClose').textContent = 'Fechar'; $('dClose').className = 'btn sec'; }
async function admTimes(el) {
  if (!A.times) { A.times = await API.times(); syncPub(A.times); }
  const T = [...A.times].sort(novosPrimeiro), n = s => T.filter(t => t.status === s).length, fp = T.filter(t => t.status === 'aprovado' && !t.postado).length;
  const TV = A.soFalta ? T.filter(t => t.status === 'aprovado' && !t.postado) : T;
  el.innerHTML = `<p><b>${n('aprovado')} aprovados · ${n('pendente')} em análise · ${n('recusado')} recusados</b> <button class="btn sec" id="recT" style="min-height:36px;padding:0 14px">Recarregar</button></p>${barraPost(fp)}` + (TV.length ? TV.map((t, k) => `<div class="card" style="margin-top:10px">${img(t.logo) ? `<img src="${img(t.logo)}" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:50%;background:#fff;float:right">` : ''}${t.status === 'aprovado' ? btnPost('t', t) : ''}<b>${esc(t.nome)}</b> · ${esc(t.ig)} <button class="tfoto" data-tig="${esc(t.id)}" style="border:0;background:none;padding:0">editar @</button>${t.camps ? `<br><small>Campeonatos: ${esc(t.camps)}</small>` : ''}<br><small>Responsável: ${esc(t.respNome)} (${esc(t.respFunc)}) · WhatsApp ${esc(t.respZap)} · ${esc(t.email)}</small>${T.some(o => o !== t && o.status !== 'recusado' && timeSolto(o.nome) && timeSolto(o.nome) === timeSolto(t.nome)) ? '<br><small style="color:#b3261e"><b>⚠ Nome parecido com outro time cadastrado.</b> Confira se não é o mesmo time.</small>' : ''}<br><span class="badge">${esc(t.status)}${t.motivo ? ': ' + esc(t.motivo) : ''}</span><div class="ctas" style="margin:8px 0 0;justify-content:flex-start">${t.status !== 'aprovado' ? `<button class="btn pri" data-tap="${esc(t.id)}">Aprovar time</button>` : ''}${t.status !== 'pendente' ? zapBtn(t.respZap, msgTime(t)) : ''}${t.status === 'aprovado' ? `<button class="btn sec" data-tarte="${esc(t.id)}">Arte</button>` : ''}<label class="btn sec" style="cursor:pointer">${img(t.logo) ? 'Trocar logo' : 'Enviar logo'}<input type="file" accept="image/*" hidden data-tlogo="${esc(t.id)}"></label>${t.status !== 'recusado' ? `<button class="btn sec" data-trc="${esc(t.id)}">Recusar</button>` : ''}</div></div>`).join('') : '<p class="hint">Nenhum time cadastrado ainda.</p>');
  $('recT').onclick = () => { A.times = null; drawAdmin(); };
  bindPost(el);
  el.querySelectorAll('[data-post-t]').forEach(b => b.onclick = async () => { const t = A.times.find(x => x.id === b.dataset.postT); b.disabled = true; try { await API.setTime(t.id, { postado: !t.postado }); t.postado = !t.postado; } catch (e) { alert('Não deu pra salvar: ' + (e.code || e.message)); } drawAdmin(); });
  el.querySelectorAll('[data-tarte]').forEach(b => b.onclick = () => { const t = T.find(x => x.id === b.dataset.tarte); if (t) abrirArte('time', dadosArteTime(t)); });
  el.querySelectorAll('[data-tap]').forEach(b => b.onclick = async () => { const t = T.find(x => x.id === b.dataset.tap); b.disabled = true; await API.setTime(t.id, { status: 'aprovado', motivo: '' }); t.status = 'aprovado'; t.motivo = ''; await publicar(t); drawAdmin(); avisoZap('Time aprovado ✅', `Avise o responsável (${esc(t.respNome)}) que já pode indicar os atletas.`, t.respZap, msgTime(t)); });
  // corrigir o @ do time (pedido do responsável): grava no cadastro e, se aprovado, na vitrine pública
  el.querySelectorAll('[data-tig]').forEach(b => b.onclick = async () => { const t = T.find(x => x.id === b.dataset.tig); let v = prompt('Novo @ do Instagram do ' + t.nome, t.ig || '@'); if (v === null) return; v = v.trim().replace(/\s+/g, ''); if (v && !v.startsWith('@')) v = '@' + v; if (!v || v === '@') return; try { await API.setTime(t.id, { ig: v }); t.ig = v; if (t.status === 'aprovado') await publicar(t); } catch (e) { alert('Não deu pra salvar: ' + (e.code || e.message)); } drawAdmin(); });
  el.querySelectorAll('[data-tlogo]').forEach(i => i.onchange = async () => { const t = T.find(x => x.id === i.dataset.tlogo), f = i.files[0]; if (!f) return; try { const d = await compress(f, 240, .85); await API.setTime(t.id, { logo: d }); t.logo = d; if (t.status === 'aprovado') await publicar(t); } catch (e) { alert('Não deu pra salvar a logo: ' + (e.message || e)); } drawAdmin(); });
  el.querySelectorAll('[data-trc]').forEach(b => b.onclick = () => {
    const t = T.find(x => x.id === b.dataset.trc), d = $('dlg');
    d.innerHTML = `<div class="mb"><label>Motivo da recusa (o responsável vê)<input id="motT" maxlength="200"></label><p class="hint">Recusar libera o nome do time pra outro cadastro.</p><button class="btn pri" id="okRT">Recusar time</button><button class="btn sec" id="dClose">Cancelar</button></div>`; d.showModal();
    $('dClose').onclick = () => d.close();
    $('okRT').onclick = async () => { const m = $('motT').value.trim(); await API.setTime(t.id, { status: 'recusado', motivo: m }); await API.liberarNome(t.key).catch(() => { }); await API.despubTime(t.id).catch(() => { }); S.timesPub = S.timesPub.filter(p => p.uid !== t.id); drawTimes(); t.status = 'recusado'; t.motivo = m; d.close(); drawAdmin(); avisoZap('Time recusado', 'Se quiser, avise o responsável com o motivo.', t.respZap, msgTime(t)); };
  });
}
const catDe = id => { const p = POS.find(x => x.id === id) || {}; return p.cat === 't' ? 'Técnico' : `${(CATS.find(c => c.id === p.cat) || {}).n || ''} · ${p.n || id}`; };
// ordem do Painel: pendentes em cima, mais novos (envio ou edição) primeiro
const ms = x => !x ? 0 : x.toMillis ? x.toMillis() : x.seconds ? x.seconds * 1000 : +new Date(x) || 0;
const novosPrimeiro = (a, b) => ((a.status === 'pendente' ? 0 : 1) - (b.status === 'pendente' ? 0 : 1)) || (Math.max(ms(b.te), ms(b.t)) - Math.max(ms(a.te), ms(a.t)));
// check "Postado" no Instagram (só o organizador vê)
const btnPost = (k, x) => `<button class="post${x.postado ? ' on' : ''}" data-post-${k}="${esc(x.id)}" title="Marcar se a arte já foi postada no Instagram">${x.postado ? '✅ Postado' : '☐ Marcar postado'}</button>`;
const barraPost = n => `<div class="postbar"><span>${n ? `📸 <b>${n}</b> aprovado${n > 1 ? 's' : ''} ainda não postado${n > 1 ? 's' : ''}` : '📸 Todos os aprovados já foram postados'}</span><button class="btn sec" data-sofalta style="min-height:34px;padding:0 12px">${A.soFalta ? 'Mostrar todos' : 'Só os que faltam postar'}</button></div>`;
// lista única de aprovados que ainda não foram postados (times e atletas), pra não esquecer ninguém
function faltaPostar() {
  const ts = (A.times || []).filter(t => t.status === 'aprovado' && !t.postado), is = (A.lista || []).filter(i => i.status === 'aprovado' && !i.postado);
  const linha = (k, x, txt, arte) => `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)"><span style="flex:1;min-width:0">${txt}</span><button class="btn sec" ${arte}="${esc(x.id)}" style="min-height:34px;padding:0 12px">Arte</button>${btnPost(k, x).replace('class="post', 'style="float:none;margin:0" class="post')}</div>`;
  return `<div class="card" style="margin-top:16px"><h3 style="margin:0 0 4px">📸 Falta postar (${ts.length + is.length})</h3><p class="hint" style="margin:0 0 6px">Times e atletas aprovados que ainda não foram postados no Instagram. Ao marcar, sai da lista.</p>`
    + (ts.length + is.length ? ts.map(t => linha('t', t, `<b>${esc(t.nome)}</b><br><small>Time</small>`, 'data-tarte')).join('') + is.map(i => linha('i', i, `<b>${esc(i.nome)}</b><br><small>${esc(catDe(i.pos))} · ${esc(i.time)}${i.indep ? ' (independente)' : ''}</small>`, 'data-iarte')).join('') : '<p class="hint">Todos os aprovados já foram postados. 🎉</p>') + '</div>';
}
function bindPost(el) { el.querySelectorAll('[data-sofalta]').forEach(b => b.onclick = () => { A.soFalta = !A.soFalta; drawAdmin(); }); }
async function admInsc(el, pend) {
  if (!A.lista) A.lista = await API.inscricoes();
  const apDe = pos => A.lista.filter(i => i.pos === pos && i.status === 'aprovado' && !i.indep).length, apInd = pos => A.lista.filter(i => i.pos === pos && i.status === 'aprovado' && i.indep).length;
  const cheio = i => i.pos !== 'tecnico' && (i.indep ? apInd(i.pos) >= VAGAS_INDEP : apDe(i.pos) >= 20);
  const ordemPos = new Map(A.lista.filter(i => i.pos === A.pos).map((i, k) => [i.id, k + 1]));
  const L0 = pend ? A.lista.filter(i => i.status === 'pendente').sort(novosPrimeiro) : [...A.lista.filter(i => i.pos === A.pos && i.status === 'pendente').sort(novosPrimeiro), ...A.lista.filter(i => i.pos === A.pos && i.status !== 'pendente')], ap = apDe(A.pos);
  const fpI = pend ? 0 : L0.filter(i => i.status === 'aprovado' && !i.postado).length, L = A.soFalta && !pend ? L0.filter(i => i.status === 'aprovado' && !i.postado) : L0;
  const tp = pend ? (A.times || []).filter(t => t.status === 'pendente').length : 0;
  el.innerHTML = (pend
    ? `<p><b>${L.length} indicaç${L.length === 1 ? 'ão' : 'ões'} aguardando aprovação</b>, masculino, feminino e técnico juntos, da mais nova pra mais antiga. Ao aprovar ou recusar, ela sai daqui e vai pra aba Inscrições da posição. <button class="btn sec" id="recarr" style="min-height:36px;padding:0 14px">Recarregar</button></p>${tp ? `<div class="card" style="margin-top:10px"><b>${tp} time${tp > 1 ? 's' : ''} aguardando aprovação.</b> <button class="btn pri" id="irTimes" style="min-height:36px;padding:0 14px">Ver em Times</button></div>` : ''}`
    : `<p><b>${ap}${A.pos === 'tecnico' ? '' : '/20'} aprovados</b> em ${posN(A.pos)} · ${L.length} inscrições, na ordem de envio. <button class="btn sec" id="recarr" style="min-height:36px;padding:0 14px">Recarregar</button></p>${barraPost(fpI)}`)
    + (L.length ? L.map((i, n) => `<div class="card" style="margin-top:10px">${pend ? `<div style="margin-bottom:10px"><span class="badge" style="background:var(--g);color:#fff">${esc(catDe(i.pos))}</span> <small>${i.indep ? `${apInd(i.pos)}/${VAGAS_INDEP} independentes aprovados nesta posição` : `${apDe(i.pos)}${i.pos === 'tecnico' ? '' : '/20'} aprovados nesta posição`}</small></div>` : ''}<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start">
    ${img(i.foto) ? `<img src="${img(i.foto)}" alt="" style="width:90px;height:110px;object-fit:cover;border-radius:10px">` : ''}
    <div style="flex:1 1 260px">${i.status === 'aprovado' ? btnPost('i', i) : ''}<b>${pend ? '' : ordemPos.get(i.id) + '. '}${esc(i.nome)}</b> · ${esc(i.ig)} · ${esc(i.time)}${i.indep ? ' <span class="badge" style="background:#2b2206;color:#f3d37c">INDEPENDENTE</span>' : ''}<br>${i.indep ? (() => { const t = (A.times || []).find(t => t.status !== 'recusado' && timeSolto(t.nome) && timeSolto(t.nome) === timeSolto(i.time)); return ehWinners(i.time) ? '<small style="color:#b3261e"><b>⚠ Diz que joga no Winner\'s:</b> independente não pode ser do Winner\'s.</small><br>' : t ? `<small style="color:#b3261e"><b>⚠ O time ${esc(t.nome)} está cadastrado no prêmio:</b> confira antes de aprovar.</small><br>` : ''; })() : ''}<small>${esc(i.conq)} · ${esc(i.camp)}${i.menor || (i.nasc && idade(i.nasc) < 18) ? ' · <b>MENOR</b>' : ''}</small><br><small>${i.indep ? `Pedido do próprio atleta · WhatsApp ${esc(i.respZap || '')}` : `Indicado por ${esc(i.respNome)} (${esc(i.respFunc)})`} · ${esc(i.email)}</small>${i.provaLink && /^https:\/\//.test(i.provaLink) ? `<br><small><a href="${esc(i.provaLink)}" target="_blank" rel="noopener">link da prova</a></small>` : ''}
    ${(() => { const ig = x => String(x.ig || '').toLowerCase().replace(/^@/, '').trim(), all = A.lista, me = all.indexOf(i), d = all.slice(0, me).find(j => j.status !== 'recusado' && ((ig(j) && ig(j) === ig(i)) || timeKey(j.nome) === timeKey(i.nome))); return d ? `<br><small style="color:#b3261e"><b>⚠ Possível atleta repetido:</b> já indicado antes como ${esc(d.nome)} (${esc(d.ig)}) · ${posN(d.pos)} · ${esc(d.time)}. Vale a indicação mais antiga.</small>` : ''; })()}<br><span class="badge">${esc(i.status)}${i.motivo ? ': ' + esc(i.motivo) : ''}</span>${i.editado && i.status === 'pendente' ? ' <span class="badge" style="background:#fff4cc;color:#6b4e00">✏️ editada pelo responsável</span>' : ''}</div>
    <div class="ctas" style="margin:0;justify-content:flex-start"><button class="btn sec" data-ver="${esc(i.id)}">Ver fotos</button>${i.status !== 'pendente' ? zapBtn(zapDe(i), msgInsc(i)) : ''}${i.status === 'aprovado' ? `<button class="btn sec" data-iarte="${esc(i.id)}">Arte</button>` : ''}${i.status !== 'aprovado' ? `<button class="btn pri" data-ap="${esc(i.id)}" ${cheio(i) ? `disabled title="${i.indep ? 'Vagas independentes preenchidas' : 'Posição já tem 20 aprovados'}"` : ''}>Aprovar</button>` : ''}${i.status !== 'recusado' ? `<button class="btn sec" data-rc="${esc(i.id)}">Recusar</button>` : ''}</div></div></div>`).join('') : `<p class="hint">${pend ? 'Nenhuma indicação pendente. Tudo em dia!' : 'Nenhuma inscrição nesta posição.'}</p>`)
    + (pend ? faltaPostar() : '');
  $('recarr').onclick = () => { A.lista = null; A.times = null; drawAdmin(); };
  if ($('irTimes')) $('irTimes').onclick = () => { A.tab = 'times'; drawAdmin(); };
  el.querySelectorAll('[data-iarte]').forEach(b => b.onclick = () => { const i = A.lista.find(x => x.id === b.dataset.iarte); if (i) abrirArte('atleta', dadosArteAtleta(i, (A.times || []).find(t => t.id === i.uid) || {})); });
  el.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { const i = A.lista.find(x => x.id === b.dataset.ver), d = $('dlg'); d.innerHTML = `<div class="mb">${['prova', 'aut', 'foto'].filter(k => img(i[k])).map(k => `<b>${{ prova: 'Comprovação', aut: 'Autorização do responsável', foto: 'Foto' }[k]}</b><img src="${img(i[k])}" alt="" style="width:100%;border-radius:10px">`).join('')}<button class="btn sec" id="dClose">Fechar</button></div>`; d.showModal(); $('dClose').onclick = () => d.close(); });
  bindPost(el);
  if (pend) { el.querySelectorAll('[data-post-t]').forEach(b => b.onclick = async () => { const t = A.times.find(x => x.id === b.dataset.postT); b.disabled = true; try { await API.setTime(t.id, { postado: !t.postado }); t.postado = !t.postado; } catch (e) { alert('Não deu pra salvar: ' + (e.code || e.message)); } drawAdmin(); }); el.querySelectorAll('[data-tarte]').forEach(b => b.onclick = () => { const t = A.times.find(x => x.id === b.dataset.tarte); if (t) abrirArte('time', dadosArteTime(t)); }); }
  el.querySelectorAll('[data-post-i]').forEach(b => b.onclick = async () => { const i = A.lista.find(x => x.id === b.dataset.postI); b.disabled = true; try { await API.setInsc(i.id, { postado: !i.postado }); i.postado = !i.postado; } catch (e) { alert('Não deu pra salvar: ' + (e.code || e.message)); } drawAdmin(); });
  el.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => {
    const i = A.lista.find(x => x.id === b.dataset.ap); b.disabled = true;
    if (!A.times) A.times = await API.times().catch(() => []); const tm = i.indep ? {} : A.times.find(t => t.id === i.uid) || {};
    await API.salvarAtleta({ id: i.id, nome: i.nome, ig: i.ig, pos: i.pos, time: i.time, indep: !!i.indep, timeIg: tm.ig || '', timeCid: tm.cidade || '', timeLogo: img(tm.logo) ? await compress(tm.logo, 160, .82) : '', conq: i.conq + ' · ' + i.camp, cred: i.cred || '', foto: img(i.foto) ? await compress(i.foto, 380, .78) : '' });
    await API.setStatus(i.id, 'aprovado'); i.status = 'aprovado';
    let extra = '';
    if (!i.indep && i.pos !== 'tecnico' && apDe(i.pos) >= 20 && !indepAbertas().includes(i.pos)) { const l = [...(S.cfg.indepAbertas || []), i.pos]; await API.setConfig({ indepAbertas: l }); S.cfg.indepAbertas = l; extra = `<br><br><b>${esc(posN(i.pos))} completou 20 atletas dos times.</b> As ${VAGAS_INDEP} vagas independentes dessa posição foram abertas no site.`; }
    S.atletas = await fresco('atletas', API.atletas); drawA(); drawI(); await drawAdmin(); avisoZap('Indicação aprovada ✅', (i.indep ? `Avise ${esc(i.nome)} que o pedido de vaga independente foi aprovado.` : `Avise o responsável do ${esc(i.time)} que a indicação de ${esc(i.nome)} foi aprovada.`) + extra, zapDe(i), msgInsc(i));
  });
  el.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => {
    const i = A.lista.find(x => x.id === b.dataset.rc), d = $('dlg');
    d.innerHTML = `<div class="mb"><label>Motivo da recusa (o atleta vê)<input id="mot" maxlength="200"></label><button class="btn pri" id="okR">Recusar inscrição</button><button class="btn sec" id="dClose">Cancelar</button></div>`; d.showModal();
    $('dClose').onclick = () => d.close();
    $('okR').onclick = async () => { const m = $('mot').value.trim(); await API.setStatus(i.id, 'recusado', m); if (i.vaga) await API.liberarVaga(i.vaga).catch(() => { }); await API.apagarAtleta(i.id).catch(() => { }); i.status = 'recusado'; i.motivo = m; d.close(); S.atletas = await fresco('atletas', API.atletas); drawA(); await drawAdmin(); avisoZap('Indicação recusada', 'Se quiser, avise o responsável do time com o motivo.', zapDe(i), msgInsc(i)); };
  });
}
const nomeG = g => g.fase === 'quartas' ? 'Duelo ' + g.nome : g.fase === 'final' ? 'Final' : 'Grupo ' + g.nome;
const passam = g => g.fase === 'fase1' ? 2 : 1;
function sortear(ids) {
  const byTime = {}; ids.forEach(id => { const t = atleta(id).indep ? '__indep' : (atleta(id).time || '').toLowerCase(); (byTime[t] = byTime[t] || []).push(id); });
  Object.values(byTime).forEach(l => l.sort(() => Math.random() - .5));
  const order = Object.values(byTime).sort((a, b) => b.length - a.length).flat();
  const k = Math.ceil(ids.length / 4), gs = Array.from({ length: k }, () => []);
  const cap = i => Math.floor(ids.length / k) + (i < ids.length % k ? 1 : 0);
  let gi = 0; order.forEach(id => { let t = 0; while (gs[gi].length >= cap(gi) && t++ < k) gi = (gi + 1) % k; gs[gi].push(id); gi = (gi + 1) % k; });
  return gs;
}
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
async function admGrupos(el) {
  // o Painel sempre trabalha com os grupos ao vivo (o público usa a cópia fixa)
  if (API.gruposPub && !A.gLive) { S.grupos = await API.grupos(); A.gLive = true; }
  const G = S.grupos.filter(g => g.pos === A.pos).sort(ordemG), ap = S.atletas.filter(a => a.pos === A.pos);
  const f1 = G.filter(g => g.fase === 'fase1'), qf = G.filter(g => g.fase === 'quartas'), fin = G.find(g => g.fase === 'final');
  const pub = l => l.length && l.every(g => g.resultado && g.resultado.publicado);
  const class1 = pub(f1) ? f1.map(g => notas(g).slice(0, 2).map(r => r.id)) : null; // [[1º,2º],...]
  const vencQ = pub(qf) ? qf.map(g => notas(g)[0]).sort((x, y) => (y.n - x.n) || (y.dz - x.dz) || (y.tot - x.tot)).slice(0, 4).map(r => r.id) : null;
  let acao = '';
  if (!G.length && ap.length > 4) acao = `<button class="btn pri" id="mkF1">Sortear grupos da 1ª fase (${ap.length} atletas)</button>`;
  else if (!G.length && ap.length >= 2) acao = `<button class="btn pri" id="mkFin0">Criar final direta (${ap.length} atletas)</button>`;
  else if (class1 && !qf.length && !fin) acao = class1.flat().length > 4 ? `<button class="btn pri" id="mkQF">Sortear duelos das quartas (${class1.flat().length} classificados)</button>` : `<button class="btn pri" id="mkFin1">Criar final com os ${class1.flat().length} classificados</button>`;
  else if (vencQ && !fin) acao = `<button class="btn pri" id="mkFin2">Criar final com os 4 melhores vencedores</button>`;
  el.innerHTML = `<div class="card"><p><b>${ap.length} aprovados</b> em ${posN(A.pos)}.</p><div class="ctas">${acao}</div>
    <p class="hint">1ª fase e quartas: votação só na enquete dos stories (48h). Digite aqui os votos de cada um e publique. Só a final abre votação no site. Grave a tela nos sorteios pra postar nos stories. Empate: faça a enquete extra de 24h e digite os votos dela na coluna Desempate.</p></div>` +
    G.map(g => {
      const r = g.resultado || {}, fin = g.fase === 'final', dz = r.desempate || {};
      return `<div class="card group"><div class="ghead"><h3>${FASES[g.fase]} · ${esc(nomeG(g))}</h3><span>${fin ? (g.aberto ? 'Site aberto' : 'Site fechado') : 'Só enquete'}${r.publicado ? ' · publicado' : ''} · passa${passam(g) > 1 ? 'm' : ''} ${fin ? 'o vencedor' : passam(g)}</span></div>
      <div style="overflow-x:auto"><table><tr><th style="text-align:left">Atleta</th>${fin ? '<th>Site</th>' : ''}<th>Enquete</th><th>Desempate</th></tr>${g.atletas.map(id => `<tr><td>${esc(atleta(id).nome)}</td>${fin ? `<td style="text-align:center">${esc((r.site || {})[id] ?? '-')}</td>` : ''}<td><input data-enq="${esc(g.id)}" data-a="${esc(id)}" inputmode="numeric" value="${esc((r.enquete || {})[id] ?? '')}" style="width:90px;min-height:40px"></td><td><input data-dz="${esc(g.id)}" data-a="${esc(id)}" inputmode="numeric" value="${esc(dz[id] ?? '')}" style="width:80px;min-height:40px" placeholder="-"></td></tr>`).join('')}</table></div>
      <div class="ctas">${fin ? `<button class="btn ${g.aberto ? 'sec' : 'pri'}" data-tog="${esc(g.id)}">${g.aberto ? 'Fechar votação no site' : 'Abrir votação no site'}</button><button class="btn sec" data-cnt="${esc(g.id)}">Contar votos do site</button>` : ''}<button class="btn pri" data-pub="${esc(g.id)}">Salvar e publicar resultado</button><button class="btn sec" data-del="${esc(g.id)}">Apagar</button></div><p class="hint" data-gm="${esc(g.id)}">Enquete: número de votos de cada um (no Instagram, em "Ver quem votou").</p></div>`;
    }).join('');
  const gm = id => el.querySelector(`[data-gm="${CSS.escape(id)}"]`);
  const reload = async () => { S.grupos = await API.grupos(); drawV(); drawR(); drawA(); drawStatus(); drawVotaAgora(); drawAdmin(); };
  const save = async g => { await API.salvarGrupo(g); await reload(); };
  const mk = async (fase, lists) => { await Promise.all(lists.map((l, i) => API.salvarGrupo({ id: `${A.pos}-${fase}-${LET[i]}`, pos: A.pos, fase, nome: fase === 'final' ? '' : (fase === 'quartas' ? String(i + 1) : LET[i]), atletas: l, aberto: false, resultado: null }))); await reload(); };
  const on = (id, f) => { if ($(id)) $(id).onclick = f; };
  on('mkF1', () => mk('fase1', sortear(ap.map(a => a.id))));
  on('mkFin0', () => mk('final', [ap.map(a => a.id)]));
  on('mkFin1', () => mk('final', [class1.flat()]));
  on('mkFin2', () => mk('final', [vencQ]));
  on('mkQF', () => { // 1º de um grupo x 2º de outro, por sorteio
    const firsts = class1.map(c => c[0]).sort(() => Math.random() - .5), n = firsts.length;
    const seconds = class1.map(c => c[1]).filter(Boolean);
    const pairs = firsts.map((f, i) => { const gi = class1.findIndex(c => c[0] === f); return [f, seconds[(gi + 1) % seconds.length]]; });
    return mk('quartas', n > 1 ? pairs : [class1.flat()]);
  });
  const ler = (attr, g) => { const o = {}; let ok = true; el.querySelectorAll(`[data-${attr}="${CSS.escape(g.id)}"]`).forEach(i => { const v = i.value.trim(); if (v === '') { if (attr === 'enq') ok = false; return; } if (!/^\d+$/.test(v)) ok = false; o[i.dataset.a] = +v; }); return ok ? o : null; };
  el.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const g = { ...S.grupos.find(x => x.id === b.dataset.tog) }; g.aberto = !g.aberto; save(g); });
  el.querySelectorAll('[data-cnt]').forEach(b => b.onclick = async () => { const g = { ...S.grupos.find(x => x.id === b.dataset.cnt) }; const c = await API.contarVotos(g.id); g.resultado = { ...(g.resultado || {}), site: Object.fromEntries(g.atletas.map(a => [a, c[a] || 0])), publicado: (g.resultado || {}).publicado || false }; await save(g); });
  el.querySelectorAll('[data-pub]').forEach(b => b.onclick = async () => {
    const g = { ...S.grupos.find(x => x.id === b.dataset.pub) }, enq = ler('enq', g), dz = ler('dz', g);
    if (!enq || !dz) { toast(gm(g.id), 'Preencha os votos da enquete de todos, só com números.'); return; }
    if (g.aberto) { toast(gm(g.id), 'Feche a votação no site antes de publicar.'); return; }
    const res = { enquete: enq, desempate: dz, publicado: true };
    if (g.fase === 'final') { const c = await API.contarVotos(g.id); res.site = Object.fromEntries(g.atletas.map(a => [a, c[a] || 0])); }
    g.resultado = res;
    const R = notas(g), k = passam(g) - 1;
    if (R[k + 1] && Math.abs(R[k].n - R[k + 1].n) < 0.05 && R[k].dz === R[k + 1].dz) toast(gm(g.id), 'Atenção: empate na vaga. Faça a enquete extra de 24h e preencha a coluna Desempate.');
    await save(g);
  });
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const d = $('dlg'); d.innerHTML = `<div class="mb"><b>Apagar?</b><p class="hint">Os votos já dados continuam guardados, mas isto some do site.</p><button class="btn pri" id="okD">Apagar</button><button class="btn sec" id="dClose">Cancelar</button></div>`; d.showModal();
    $('dClose').onclick = () => d.close(); $('okD').onclick = async () => { await API.apagarGrupo(b.dataset.del); d.close(); await reload(); };
  });
}


function carrossel() {
  const sl = $('slides'), dots = [...$('dots').children]; if (!sl) return;
  const n = sl.children.length; let i = 0, pausa = 0;
  const ir = k => { i = (k + n) % n; sl.scrollTo({ left: i * sl.clientWidth, behavior: 'smooth' }); };
  const marca = () => dots.forEach((d, k) => d.classList.toggle('on', k === i));
  sl.addEventListener('scroll', () => { const k = Math.round(sl.scrollLeft / sl.clientWidth); if (k !== i) { i = k; } marca(); }, { passive: true });
  dots.forEach((d, k) => d.onclick = () => { pausa = Date.now(); ir(k); });
  ['pointerdown', 'touchstart', 'wheel'].forEach(e => sl.addEventListener(e, () => pausa = Date.now(), { passive: true }));
  marca();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  setInterval(() => { if (document.hidden || Date.now() - pausa < 6000 || !$('v-inicio').classList.contains('on')) return; ir(i + 1); }, 3200);
}


/* ---------- efeitos: scroll reveal e parallax ---------- */
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
function efeitos() {
  if (calmo.matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-rv');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const SEL = '.view.on .tcard,.view.on .mark,.view.on h2,.view.on .lead,.view.on .stage,.view.on .tro,.view.on .tl li,.view.on .ath,.view.on .opt,.view.on .marquee,.view.on .eqbox,.view.on .reg section,.view.on .faq details,.view.on .rr,.view.on .box,.view.on .empty,.view.on .voted,.view.on fieldset';
  const scan = () => {
    document.querySelectorAll(SEL).forEach(el => {
      if (el.classList.contains('rv')) return;
      const sib = [...el.parentElement.children].indexOf(el);
      el.style.setProperty('--d', Math.min(sib, 6) * 0.07 + 's');
      el.classList.add('rv'); io.observe(el);
    });
  };
  let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 30); }).observe(document.querySelector('main'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  scan();
  // parallax
  const L = [...document.querySelectorAll('[data-px]')];
  let tick = false;
  const run = () => { tick = false; const vh = innerHeight; L.forEach(el => { const r = el.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; el.style.transform = `translate3d(0,${(-r.top * +el.dataset.px).toFixed(1)}px,0)`; }); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
  run();
}


/* ---------- troféu 3D (three.js, carregado depois da página) ---------- */
function hero3d() {
  if (calmo.matches || (navigator.connection && navigator.connection.saveData)) return;
  const c = document.createElement('canvas');
  if (!(c.getContext('webgl2') || c.getContext('webgl'))) return;
  const go = () => import('./hero3d.js').then(m => m.start({ canvas: $('fx'), hero: $('hero3'), slot: $('h3slot'), src: 'trofeu.bin', onReady: () => $('h3slot').classList.add('is3d') })).catch(e => console.warn('3D indisponível', e));
  const idle = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 600));
  document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true });
}

/* ---------- cache local (IndexedDB) dos dados públicos ----------
   Cada visita baixava todos os atletas (com foto) do Firebase. Guardando por 10 min no aparelho,
   quem volta ou recarrega a página não gasta a cota de novo. */
const CACHE_MS = 600000;
function idb() { return new Promise((ok, no) => { const r = indexedDB.open('premio', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function idbGet(k) { try { const db = await idb(); return await new Promise(ok => { const q = db.transaction('c').objectStore('c').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } }
async function idbSet(k, v) { try { const db = await idb(); db.transaction('c', 'readwrite').objectStore('c').put(v, k); } catch (e) { } }
async function fresco(k, fn) { const v = await fn(); if (!API.demo) idbSet(k, { t: Date.now(), v }); return v; }
async function cache(k, fn) {
  if (API.demo) return fn();
  const c = await idbGet(k);
  if (c && Date.now() - c.t < CACHE_MS) return c.v;
  const v = await fn(); idbSet(k, { t: Date.now(), v }); return v;
}

/* ---------- início ---------- */
(async () => {
  const ICON = '<svg class="ic" viewBox="0 0 64 64"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".5" stop-color="#e6c35c"/><stop offset="1" stop-color="#b8902f"/></linearGradient></defs><path fill="url(#gg)" stroke="#8a6a14" stroke-width="1.5" stroke-linejoin="round" d="M32 4l8 17 18 2-13 12 4 18-17-9-17 9 4-18L6 23l18-2z"/><rect x="18" y="54" width="28" height="7" rx="2" fill="#81974F"/></svg>';
  $('heroCtas').innerHTML = `<a class="btn pri" href="#votar">Votar</a><a class="btn sec" href="#inscricao">Inscrever atleta</a>`;
  $('posGrid').innerHTML = CATS.map(k => `<h3 class="gcat">${k.id === 't' ? 'Técnico · times masculinos e femininos' : k.n}</h3><div class="grid">${POS.filter(p => p.cat === k.id).map(p => `<div class="tro">${ICON}<div class="nm"><small>Melhor</small><b>${p.n}</b><span class="cnt" data-pc="${p.id}"></span></div></div>`).join('')}</div>`).join('');
  const TL = [['Até 25/12', 'Inscrições abertas no site · até 20 por posição'], ['26/12', 'Post com todos os times inscritos'], ['27/12', 'Todos os participantes e o sorteio dos grupos'], ['28/12 12h → 30/12 12h', '1ª fase · 48h · grupos de 4 na enquete dos stories · passam 2'], ['30/12', 'Classificados da 1ª fase, depois das 12h'], ['02/01 12h → 04/01 12h', 'Quartas (2ª fase) · 48h · duelos 1 contra 1 na enquete · os 4 melhores vencedores avançam'], ['04/01', 'Finalistas'], ['05 e 06/01', 'Final · 4 finalistas · voto no site + enquete'], ['Revelação', 'Um troféu por dia, às 18h, no @winnersvolei']];
  window.TLdraw = () => { $('timeline').innerHTML = TL.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join(''); };
  $('timeline').innerHTML = TL.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join('');
  drawNav(); bindForm(); bindTime(); inAppWarn(); carrossel(); efeitos(); hero3d();
  $('burger').onclick = () => toggleMenu($('menu').hidden);
  $('ftApoio').onclick = () => setTimeout(() => $('apoio').scrollIntoView(), 60);
  try { API = window.FB_CONFIG && !/[?&]teste\b/.test(location.search) ? await firebaseAPI(window.FB_CONFIG) : demoAPI(); }
  catch (e) { API = demoAPI(); }
  if (API.demo) $('demoBar').hidden = false;
  const [rc, ra, rg] = await Promise.allSettled([API.config(), API.atletasPub ? API.atletasPub() : cache('atletas', API.atletas), API.gruposPub ? API.gruposPub() : cache('grupos', API.grupos)]);
  if (rc.status === 'fulfilled') S.cfg = rc.value; if (ra.status === 'fulfilled') S.atletas = ra.value; if (rg.status === 'fulfilled') S.grupos = rg.value;
  // grupo com atleta que não está na cópia estática (cópia antiga): busca a lista ao vivo
  if (API.atletasPub && S.grupos.some(g => (g.atletas || []).some(id => !S.atletas.some(a => a.id === id)))) { try { S.atletas = await cache('atletas', API.atletas); } catch (e) { } }
  try { S.timesPub = (API.timesPubEst && await API.timesPubEst()) || await cache('timesPub', API.timesPub); } catch (e) { S.timesPub = []; }
  drawA(); drawV(); drawR(); drawI(); drawStatus(); drawCont(); TLdraw(); drawTimes(); drawVotaAgora();
  API.onAuth(async u => {
    S.user = u; S.votos = {}; S.insc = null; S.time = undefined; A.lista = null;
    if (u) { try { (await API.meusVotos(u.uid)).forEach(v => S.votos[v.g] = v.a); } catch (e) { } }
    drawNav(); drawV(); drawI(); drawStatus();
  });
})();

;(()=>{const h=document.getElementById('hero3');if(!h||!('IntersectionObserver' in window))return;new IntersectionObserver(([e])=>document.body.classList.toggle('nohero-wa',e.isIntersecting&&e.intersectionRect.height>innerHeight*.45&&document.getElementById('v-inicio').classList.contains('on')),{threshold:[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1]}).observe(h);})();
