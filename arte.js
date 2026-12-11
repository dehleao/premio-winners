// Prêmio Winner's Melhores do Ano · artes automáticas pra postar (time e atleta confirmados)
// Tudo é desenhado no navegador (canvas), sem servidor. Formatos: story 1080x1920 e feed 1080x1350.
// mesmo dourado do topo 3D do site
const OURO = ['#fff4cc', '#f3d37c', '#e2b94e'], CREME = '#f4f7ec', ESCURO = '#222814';
const carregar = src => new Promise((ok, no) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
let fontes;
const prepararFontes = () => fontes || (fontes = Promise.all(['80px Anton', '900 40px Inter', '700 40px Inter', '600 40px Inter', '500 40px Inter'].map(f => document.fonts.load(f))).catch(() => { }));

let BASE = 'escuro';
const BASES = {
  verde: [['#a3b86c', 0], ['#81974F', .28], ['#5a6d34', .62], ['#27301a', 1]],
  escuro: [['#4a5a2c', 0], ['#2c3619', .3], ['#161c0c', .65], ['#070904', 1]],
  preto: [['#34312a', 0], ['#1a1916', .3], ['#0b0b0a', .65], ['#000', 1]],
};
export function definirBase(b) { BASE = b; }
function fundo(c, W, H, semente, fy) {
  let s = semente || 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const cx = W / 2, cy = fy, R = Math.hypot(W, H) * .7;
  // verde do Winner's no centro, escurecendo nas bordas (vinheta)
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
  const P = BASES[BASE] || BASES.verde; P.forEach(([k, q]) => g.addColorStop(q, k));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (BASE === 'preto') { c.save(); c.strokeStyle = '#81974F'; c.lineWidth = 6; c.strokeRect(28, 28, W - 56, H - 56); c.globalAlpha = .55; c.lineWidth = 2; c.strokeRect(44, 44, W - 88, H - 88); c.restore(); }
  // raios de luz saindo de trás do destaque, sumindo nas bordas
  const rc = document.createElement('canvas'); rc.width = W; rc.height = H; const r = rc.getContext('2d');
  r.fillStyle = BASE === 'verde' ? '#fff6d8' : '#e8c25a';
  for (let i = 0; i < 32; i++) { const a = i * 2 * Math.PI / 32 + .05, w = .04 + (i % 3) * .012; r.beginPath(); r.moveTo(cx, cy); r.lineTo(cx + 4000 * Math.cos(a - w), cy + 4000 * Math.sin(a - w)); r.lineTo(cx + 4000 * Math.cos(a + w), cy + 4000 * Math.sin(a + w)); r.fill(); }
  r.globalCompositeOperation = 'destination-in'; const m = r.createRadialGradient(cx, cy, 0, cx, cy, H * .75); m.addColorStop(0, BASE === 'verde' ? 'rgba(0,0,0,.34)' : 'rgba(0,0,0,.26)'); m.addColorStop(1, 'rgba(0,0,0,0)'); r.fillStyle = m; r.fillRect(0, 0, W, H);
  c.save(); c.filter = 'blur(6px)'; c.drawImage(rc, 0, 0); c.restore();
  // halo dourado atrás do destaque
  const h = c.createRadialGradient(cx, cy, 0, cx, cy, W * .62); h.addColorStop(0, 'rgba(255,236,170,.42)'); h.addColorStop(.5, 'rgba(255,220,130,.12)'); h.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = h; c.fillRect(0, 0, W, H);
  // bokeh dourado
  c.save(); c.filter = 'blur(4px)';
  for (let i = 0; i < 46; i++) { const rr = 8 + rnd() * 40, x = rnd() * W, y = rnd() * H; c.fillStyle = `rgba(255,${222 + rnd() * 30 | 0},${140 + rnd() * 70 | 0},${.06 + rnd() * .14})`; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
  c.restore();
  // pontinhos de luz
  for (let i = 0; i < 70; i++) { const x = rnd() * W, y = rnd() * H, rr = .8 + rnd() * 2.2; c.fillStyle = `rgba(255,240,190,${.35 + rnd() * .5})`; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
}
function brilho(c, x, y, s) {
  c.save(); c.shadowColor = 'rgba(255,215,110,.95)'; c.shadowBlur = s * .9; c.fillStyle = 'rgba(255,248,220,.97)'; c.beginPath();
  [[0, -s], [s * .12, -s * .12], [s, 0], [s * .12, s * .12], [0, s], [-s * .12, s * .12], [-s, 0], [-s * .12, -s * .12]].forEach(([a, b], i) => i ? c.lineTo(x + a, y + b) : c.moveTo(x + a, y + b));
  c.fill(); c.restore();
}
function ouro(c, y0, y1) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, OURO[0]); g.addColorStop(.45, OURO[1]); g.addColorStop(1, OURO[2]); return g; }
const BORDA = 'rgba(70,52,8,.55)';
function metal(c, x0, y0, x1, y1) { const g = c.createLinearGradient(x0, y0, x1, y1); [['#fff6d6', 0], ['#e2b94e', .22], ['#fff4cc', .42], ['#c99a34', .62], ['#f6dc8c', .82], ['#d9ab45', 1]].forEach(([k, p]) => g.addColorStop(p, k)); return g; }
function reflexo(c, x, y, w, h, raio) { c.save(); c.beginPath(); c.roundRect(x, y, w, h, raio); c.clip(); const g = c.createLinearGradient(0, y, 0, y + h * .55); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, w, h * .55); c.globalAlpha = .35; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + w * .18, y); c.lineTo(x + w * .26, y); c.lineTo(x + w * .2, y + h); c.lineTo(x + w * .12, y + h); c.fill(); c.restore(); }
// texto que encolhe até caber na largura
function caber(c, t, peso, fam, tam, maxW) { do { c.font = `${peso} ${tam}px ${fam}`; if (c.measureText(t).width <= maxW) break; tam -= 2; } while (tam > 14); return tam; }
function textoOuro(c, t, x, y, tam, maxW, fam = 'Anton', peso = '') {
  tam = caber(c, t, peso, fam, tam, maxW); c.textAlign = 'center'; c.textBaseline = 'top';
  c.save(); c.shadowColor = 'rgba(255,214,110,.75)'; c.shadowBlur = 30; c.fillStyle = '#fff'; c.fillText(t, x, y); c.shadowColor = 'rgba(30,38,14,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillText(t, x, y); c.restore();
  return y + tam * 1.08;
}
function texto(c, t, x, y, tam, maxW, cor = '#fff', peso = 600) {
  tam = caber(c, t, peso, 'Inter', tam, maxW); c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = cor; c.fillText(t, x, y); return y + tam * 1.3;
}
function pilula(c, t, cx, y, tam, escuro = true) {
  c.font = `800 ${tam}px Inter`; const w = c.measureText(t).width + tam * 2.4, h = tam * 2.1, x = cx - w / 2;
  c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
  c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fillStyle = escuro ? ouro(c, y, y + h) : 'rgba(52,64,28,.94)'; c.fill(); c.restore();
  if (escuro) reflexo(c, x, y, w, h, h / 2);
  c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.strokeStyle = escuro ? BORDA : OURO[1]; c.lineWidth = escuro ? 2 : 3; c.stroke();
  c.fillStyle = escuro ? '#1f2610' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, cx, y + h / 2 + 1);
  return y + h;
}
function brilhoAtras(c, cx, cy, r) { const g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,240,190,.28)'); g.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = g; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
function cobrir(c, im, x, y, w, h) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2 * .6, sw, sh, x, y, w, h); }
function iniciais(n) { return String(n || '?').split(/\s+/).filter(w => w.length > 2 || /\d/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'; }
// descobre o fundo da logo pelos cantos: transparente (fundo branco), cor lisa (círculo dessa cor) ou foto (preenche o círculo)
function corDeFundo(im) {
  try {
    const n = 64, t = document.createElement('canvas'); t.width = t.height = n; const x = t.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, n, n); const px = (a, b) => x.getImageData(a, b, 1, 1).data;
    const cs = [px(1, 1), px(n - 2, 1), px(1, n - 2), px(n - 2, n - 2), px(n / 2, 1), px(n / 2, n - 2), px(1, n / 2), px(n - 2, n / 2)];
    if (cs.some(p => p[3] < 200)) return { cor: '#fff' };
    const m = [0, 1, 2].map(i => cs.reduce((s, p) => s + p[i], 0) / cs.length);
    const dif = Math.max(...cs.map(p => Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2])));
    if (dif < 40) return { cor: `rgb(${m.map(v => Math.round(v)).join(',')})` };
    return { foto: true };
  } catch (e) { return { cor: '#fff' }; }
}
function circuloLogo(c, im, nome, cx, cy, r) {
  brilhoAtras(c, cx, cy, r * 1.9);
  c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.beginPath(); c.arc(cx, cy, r + 12, 0, 7); c.fillStyle = metal(c, cx - r, cy - r, cx + r, cy + r); c.fill(); c.restore(); c.beginPath(); c.arc(cx, cy, r + 13, 0, 7); c.strokeStyle = BORDA; c.lineWidth = 2; c.stroke();
  const fundoLogo = im ? corDeFundo(im) : null;
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = (fundoLogo && fundoLogo.cor) || '#fff'; c.fill(); c.clip();
  if (im && fundoLogo.foto) cobrir(c, im, cx - r, cy - r, r * 2, r * 2);
  else if (im) {
    // logo inteira dentro do círculo: cabe no quadrado inscrito, com margem
    const lado = r * 2 * (fundoLogo.cor && fundoLogo.cor !== '#fff' ? .78 : .72), s = Math.min(lado / im.width, lado / im.height);
    c.imageSmoothingQuality = 'high'; c.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s);
  }
  else { c.fillStyle = '#6f8443'; c.fillRect(cx - r, cy - r, r * 2, r * 2); c.fillStyle = '#fff'; c.font = `${r * .7}px Anton`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(iniciais(nome), cx, cy); }
  c.restore();
}
const arroba = v => { const s = String(v || '').trim().replace(/^@+/, ''); return s ? '@' + s : ''; };

// kind: 'time' {nome, ig, logo}  |  'atleta' {nome, ig, cat: 'm'|'f'|'t', posNome, time, timeLogo, foto}
export async function desenharArte(kind, d, fmt = 'story') {
  await prepararFontes();
  const W = 1080, H = fmt === 'story' ? 1920 : 1350, S = fmt === 'story';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  fundo(c, W, H, kind === 'time' ? 3 : 5, kind === 'time' ? (S ? 829 : 559) : (S ? 911 : 640));
  const [trofeu, logo, img1, img2] = await Promise.all([carregar('arte-trofeu.png'), carregar('arte-logo.png'), carregar(kind === 'time' ? d.logo : d.foto), carregar(kind === 'time' ? null : d.timeLogo)]);
  // logo do prêmio
  let y = S ? 130 : 48; const lw = S ? 250 : 170;
  if (logo) { const lh = logo.height * lw / logo.width; c.drawImage(logo, W / 2 - lw / 2, y, lw, lh); y += lh; }
  y += S ? 60 : 26;
  if (kind === 'time') {
    y = pilula(c, 'TIME CONFIRMADO', W / 2, y, S ? 34 : 28) + (S ? 90 : 56);
    const r = S ? 250 : 215; circuloLogo(c, img1, d.nome, W / 2, y + r, r);
    if (trofeu) { const th = r * 1.05, tw = trofeu.width * th / trofeu.height; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 10; c.drawImage(trofeu, W / 2 + r * .68, y + r * 1.28, tw, th); c.restore(); }
    y += r * 2 + (S ? 90 : 56);
    y = textoOuro(c, String(d.nome || '').toUpperCase(), W / 2, y, S ? 120 : 96, W - 120);
    if (arroba(d.ig)) y = texto(c, arroba(d.ig), W / 2, y + 4, S ? 40 : 34, W - 160, CREME, 600);
    y += S ? 50 : 18;
    y = texto(c, 'Estamos no Prêmio Winner\'s Melhores do Ano 2026!', W / 2, y, S ? 42 : 34, W - 120, '#fff', 800);
    y = texto(c, 'Vote nos nossos atletas e siga o @winnersvolei', W / 2, y + 4, S ? 34 : 28, W - 140, CREME, 500);
  } else {
    const tit = d.cat === 't' ? 'TÉCNICO CONFIRMADO' : d.cat === 'f' ? 'ATLETA CONFIRMADA' : 'ATLETA CONFIRMADO';
    y = pilula(c, tit, W / 2, y, S ? 34 : 28) + (S ? 60 : 30);
    const fw = S ? 580 : 500, fh = fw * 1.25, fx = W / 2 - fw / 2;
    brilhoAtras(c, W / 2, y + fh / 2, fw * 1.05);
    c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 34; c.shadowOffsetY = 14; c.beginPath(); c.roundRect(fx - 10, y - 10, fw + 20, fh + 20, 36); c.fillStyle = metal(c, fx, y, fx + fw, y + fh); c.fill(); c.restore(); c.beginPath(); c.roundRect(fx - 11, y - 11, fw + 22, fh + 22, 37); c.strokeStyle = BORDA; c.lineWidth = 2; c.stroke();
    c.save(); c.beginPath(); c.roundRect(fx, y, fw, fh, 28); c.clip();
    if (img1) cobrir(c, img1, fx, y, fw, fh); else { c.fillStyle = '#6f8443'; c.fillRect(fx, y, fw, fh); c.fillStyle = 'rgba(255,255,255,.9)'; c.font = `${fw * .3}px Anton`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(iniciais(d.nome), W / 2, y + fh / 2); }
    const sg = c.createLinearGradient(0, y + fh * .7, 0, y + fh); sg.addColorStop(0, 'rgba(20,26,10,0)'); sg.addColorStop(1, 'rgba(20,26,10,.55)'); c.fillStyle = sg; c.fillRect(fx, y, fw, fh);
    c.restore();
    if (trofeu) { const th = fw * .42, tw = trofeu.width * th / trofeu.height; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 10; c.drawImage(trofeu, fx - tw * .52, y + fh - th * .92, tw, th); c.restore(); }
    // logo do time no canto da foto
    if (img2) { const r = S ? 62 : 46; c.save(); c.beginPath(); c.arc(fx + fw - r * .55, y + fh - r * .55, r + 5, 0, 7); c.fillStyle = ouro(c, y + fh - r, y + fh); c.fill(); c.beginPath(); c.arc(fx + fw - r * .55, y + fh - r * .55, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.clip(); const s = Math.min(r * 1.7 / img2.width, r * 1.7 / img2.height); c.drawImage(img2, fx + fw - r * .55 - img2.width * s / 2, y + fh - r * .55 - img2.height * s / 2, img2.width * s, img2.height * s); c.restore(); }
    // categoria · posição sobre a base da foto
    const tag = d.cat === 't' ? 'MELHOR TÉCNICO' : `${d.cat === 'f' ? 'FEMININO' : 'MASCULINO'} · ${String(d.posNome || '').toUpperCase()}`;
    pilula(c, tag, W / 2, y + fh - (S ? 36 : 28), S ? 26 : 21, false);
    y += fh + (S ? 70 : 44);
    y = textoOuro(c, String(d.nome || '').toUpperCase(), W / 2, y, S ? 112 : 84, W - 120);
    const sub = [arroba(d.ig), d.time].filter(Boolean).join(' · ');
    if (sub) y = texto(c, sub, W / 2, y + 2, S ? 38 : 30, W - 140, CREME, 600);
    y += S ? 34 : 6;
    y = texto(c, 'Concorrendo no Prêmio Winner\'s Melhores do Ano 2026', W / 2, y, S ? 36 : 28, W - 120, '#fff', 800);
  }
  // rodapé
  const py = H - (S ? 215 : 112);
  pilula(c, 'premio.winnersvolei.com.br', W / 2, py, S ? 34 : 28);
  if (S) texto(c, 'Siga @winnersvolei pra votar', W / 2, py + 96, 32, W - 160, CREME, 600);
  [[70, S ? 140 : 110, 26], [1010, S ? 110 : 80, 20], [150, S ? 560 : 420, 14], [945, S ? 640 : 380, 18], [90, H - (S ? 110 : 60), 20], [1000, H - (S ? 130 : 70), 24], [985, S ? 1180 : 760, 12], [60, S ? 1000 : 640, 16]].forEach(([x, yy, s]) => brilho(c, x, yy, s));
  return cv;
}

// ---------- variações de conceito (prévia) ----------
function textoMetal(c, t, x, y, tam, maxW, align = 'center') {
  tam = caber(c, t, '', 'Anton', tam, maxW); c.font = `${tam}px Anton`; c.textAlign = align; c.textBaseline = 'top';
  const w = c.measureText(t).width, x0 = align === 'center' ? x - w / 2 : x;
  c.save(); c.shadowColor = 'rgba(255,214,110,.6)'; c.shadowBlur = 40; c.fillStyle = metal(c, x0, y, x0 + w, y + tam); c.fillText(t, x, y); c.restore();
  c.save(); c.shadowColor = 'rgba(20,26,8,.55)'; c.shadowBlur = 12; c.shadowOffsetY = 6; c.fillStyle = metal(c, x0, y, x0 + w, y + tam); c.fillText(t, x, y); c.restore();
  c.lineWidth = 2.5; c.strokeStyle = 'rgba(70,52,8,.7)'; c.strokeText(t, x, y);
  return y + tam * 1.08;
}
function textoEsq(c, t, x, y, tam, maxW, cor, peso, fam = 'Inter', sombra = true) {
  tam = caber(c, t, peso, fam, tam, maxW); c.textAlign = 'left'; c.textBaseline = 'top';
  c.save(); if (sombra) { c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = tam * .22 + 8; c.shadowOffsetY = tam * .04 + 2; c.fillStyle = cor; c.fillText(t, x, y); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 3; c.shadowOffsetY = 2; } c.fillStyle = cor; c.fillText(t, x, y); c.restore(); return y + tam * 1.15;
}
function selo(c, logo, cx, cy, r, sel) {
  if (sel) { c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 26; c.shadowOffsetY = 8; c.drawImage(sel, cx - r, cy - r, r * 2, r * 2); c.restore(); return; }
  c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; c.shadowOffsetY = 8; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = metal(c, cx - r, cy - r, cx + r, cy + r); c.fill(); c.restore();
  c.beginPath(); c.arc(cx, cy, r * .86, 0, 7); c.fillStyle = '#4d5f2a'; c.fill(); c.strokeStyle = 'rgba(255,244,204,.8)'; c.lineWidth = 2; c.stroke();
  if (logo) { const sh = logo.height * .58, lw = r * 1.15, lh = sh * lw / logo.width; c.drawImage(logo, 0, 0, logo.width, sh, cx - lw / 2, cy - lh * .62, lw, lh); }
  c.fillStyle = '#fff4cc'; c.font = `900 ${r * .2}px Inter`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('INDICADO', cx, cy + r * .52);
}
function moldura(c, im, nome, fx, y, fw, fh) {
  c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 34; c.shadowOffsetY = 14; c.beginPath(); c.roundRect(fx - 10, y - 10, fw + 20, fh + 20, 36); c.fillStyle = metal(c, fx, y, fx + fw, y + fh); c.fill(); c.restore();
  c.beginPath(); c.roundRect(fx - 11, y - 11, fw + 22, fh + 22, 37); c.strokeStyle = BORDA; c.lineWidth = 2; c.stroke();
  c.save(); c.beginPath(); c.roundRect(fx, y, fw, fh, 28); c.clip();
  if (im) cobrir(c, im, fx, y, fw, fh); else { c.fillStyle = '#6f8443'; c.fillRect(fx, y, fw, fh); c.fillStyle = '#fff'; c.font = `${fw * .3}px Anton`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(iniciais(nome), fx + fw / 2, y + fh / 2); }
  c.restore();
}
const tagPos = d => d.cat === 't' ? 'MELHOR TÉCNICO' : `MELHOR ${String(d.posNome || '').toUpperCase()} · ${d.cat === 'f' ? 'FEMININO' : 'MASCULINO'}`;

export async function desenharVariacao(estilo, kind, d, fmt = 'story') {
  await prepararFontes();
  const W = 1080, H = fmt === 'story' ? 1920 : 1350, S = fmt === 'story', k = S ? 1 : .74;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const [trofeu, logo, img1, img2, sel] = await Promise.all([carregar('arte-trofeu.png'), carregar('arte-logo.png'), carregar(kind === 'time' ? d.logo : d.foto), carregar(kind === 'time' ? null : d.timeLogo), carregar('arte-selo.png')]);
  const fem = d.cat === 'f';
  if (estilo === 'indicado') {
    fundo(c, W, H, 5, S ? 1020 : 720);
    let y = S ? 90 : 34; const lw = S ? 270 : 190;
    if (sel) { selo(c, null, W / 2, y + lw / 2, lw / 2, sel); y += lw; }
    else if (logo) { const lh = logo.height * lw / logo.width; c.drawImage(logo, W / 2 - lw / 2, y, lw, lh); y += lh; }
    y += S ? 48 : 20;
    if (kind === 'time') {
      c.fillStyle = '#fff4cc'; c.font = `900 ${S ? 40 : 32}px Inter`; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('T I M E', W / 2, y); y += S ? 72 : 50;
      y = textoMetal(c, 'CONFIRMADO', W / 2, y, S ? 210 : 160, W - 90);
      y = texto(c, 'NO PRÊMIO WINNER\'S MELHORES DO ANO 2026', W / 2, y + 6, S ? 32 : 26, W - 120, '#fff', 800) + (S ? 70 : 34);
      const r = S ? 260 : 190; circuloLogo(c, img1, d.nome, W / 2, y + r, r);
      if (!sel) selo(c, logo, W / 2 + r * .78, y + r * 1.72, S ? 92 : 70);
      y += r * 2 + (S ? 70 : 40);
      y = textoOuro(c, String(d.nome || '').toUpperCase(), W / 2, y, S ? 130 : 90, W - 120);
      if (arroba(d.ig)) y = texto(c, arroba(d.ig), W / 2, y + 4, S ? 40 : 30, W - 160, CREME, 600);
    } else {
      y = textoMetal(c, fem ? 'INDICADA' : 'INDICADO', W / 2, y, S ? 230 : 170, W - 90);
      y = texto(c, 'AO PRÊMIO WINNER\'S MELHORES DO ANO 2026', W / 2, y + 6, S ? 32 : 26, W - 120, '#fff', 800) + (S ? 50 : 26);
      const fw = S ? 520 : 400, fh = fw * 1.22, fx = W / 2 - fw / 2;
      moldura(c, img1, d.nome, fx, y, fw, fh);
      if (trofeu) { const th = fw * .44, tw = trofeu.width * th / trofeu.height; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 26; c.shadowOffsetY = 10; c.drawImage(trofeu, fx - tw * .55, y + fh - th * .9, tw, th); c.restore(); }
      if (!sel) selo(c, logo, fx + fw - 14, y + (S ? 100 : 76), S ? 92 : 68);
      pilula(c, tagPos(d), W / 2, y + fh - (S ? 34 : 26), S ? 26 : 20, false);
      y += fh + (S ? 64 : 36);
      y = textoOuro(c, String(d.nome || '').toUpperCase(), W / 2, y, S ? 130 : 92, W - 120);
      const sub = [arroba(d.ig), d.time].filter(Boolean).join(' · ');
      if (sub) y = texto(c, sub, W / 2, y + 2, S ? 38 : 30, W - 140, CREME, 600);
    }
  } else {
    // editorial: foto grande sangrando e tipografia forte
    fundo(c, W, H, 9, H * .78);
    const ph = kind === 'time' ? H * .5 : H * (S ? .66 : .62);
    if (kind === 'atleta') {
      const oc = document.createElement('canvas'); oc.width = W; oc.height = ph; const o = oc.getContext('2d');
      if (img1) cobrir(o, img1, 0, 0, W, ph); else { o.fillStyle = '#6f8443'; o.fillRect(0, 0, W, ph); }
      // escurece a parte de baixo da foto, onde entram os textos (some junto com a foto)
      { const bg = o.createLinearGradient(0, ph * .45, 0, ph); bg.addColorStop(0, 'rgba(7,9,4,0)'); bg.addColorStop(.5, 'rgba(7,9,4,.5)'); bg.addColorStop(1, 'rgba(7,9,4,.8)'); o.fillStyle = bg; o.fillRect(0, ph * .45, W, ph * .55); }
      o.globalCompositeOperation = 'destination-in'; const m = o.createLinearGradient(0, 0, 0, ph); m.addColorStop(0, '#000'); m.addColorStop(.62, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = m; o.fillRect(0, 0, W, ph);
      c.drawImage(oc, 0, 0);
      const tg = c.createLinearGradient(0, 0, 0, 260); tg.addColorStop(0, 'rgba(20,26,8,.55)'); tg.addColorStop(1, 'rgba(20,26,8,0)'); c.fillStyle = tg; c.fillRect(0, 0, W, 260);
    }
    if (sel) { const r = S ? 120 : 90; selo(c, null, 60 + r, (S ? 60 : 40) + r, r, sel); }
    else if (logo) { const lw = S ? 170 : 130, lh = logo.height * lw / logo.width; c.drawImage(logo, 60, S ? 60 : 40, lw, lh); }
    let y;
    if (kind === 'time') {
      const r = S ? 280 : 200, cy = S ? 640 : 470; circuloLogo(c, img1, d.nome, W / 2, cy, r); y = cy + r + (S ? 90 : 50);
    } else y = ph - (S ? 250 : 190);
    c.save(); c.fillStyle = metal(c, 60, y, 260, y + 10); c.fillRect(60, y, S ? 140 : 110, S ? 10 : 8); c.restore(); y += S ? 34 : 24;
    y = textoEsq(c, kind === 'time' ? 'TIME CONFIRMADO' : tagPos(d), 60, y, S ? 34 : 26, W - 120, '#f3d37c', 900);
    y = textoEsq(c, String(d.nome || '').toUpperCase(), 56, y + (S ? 22 : 16), S ? 210 : 150, W - 110, '#fff', '', 'Anton');
    const sub = kind === 'time' ? arroba(d.ig) : [arroba(d.ig), d.time].filter(Boolean).join(' · ');
    if (sub) y = textoEsq(c, sub, 60, y + 6, S ? 40 : 30, W - 120, CREME, 600);
    y += S ? 60 : 30;
    y = textoEsq(c, kind === 'time' ? 'ESTAMOS NO PRÊMIO' : (fem ? 'INDICADA AO PRÊMIO' : 'INDICADO AO PRÊMIO'), 60, y, S ? 44 : 32, W * .6, '#fff', 900);
    y = textoEsq(c, 'WINNER\'S MELHORES DO ANO 2026', 60, y, S ? 44 : 32, W * .62, '#fff', 900);
    if (trofeu) { const th = S ? 520 : 360, tw = trofeu.width * th / trofeu.height, tx = W - tw - 30, ty = H - th - (S ? 150 : 70); brilhoAtras(c, tx + tw / 2, ty + th / 2, th * .9); c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.drawImage(trofeu, tx, ty, tw, th); c.restore(); }
    if (kind === 'atleta' && img2) { const r = S ? 56 : 42, cx = W - 60 - r, cy = (S ? 60 : 40) + r; c.save(); c.beginPath(); c.arc(cx, cy, r + 5, 0, 7); c.fillStyle = metal(c, cx - r, cy - r, cx + r, cy + r); c.fill(); const fl = corDeFundo(img2); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = fl.cor || '#fff'; c.fill(); c.clip(); if (fl.foto) { cobrir(c, img2, cx - r, cy - r, r * 2, r * 2); c.restore(); } else { const s = Math.min(r * 1.4 / img2.width, r * 1.4 / img2.height); c.drawImage(img2, cx - img2.width * s / 2, cy - img2.height * s / 2, img2.width * s, img2.height * s); c.restore(); } }
    c.font = `800 ${S ? 30 : 24}px Inter`; const pw = c.measureText('premio.winnersvolei.com.br').width + (S ? 72 : 58);
    pilula(c, 'premio.winnersvolei.com.br', 60 + pw / 2, H - (S ? 130 : 88), S ? 30 : 24);
    [[1010, S ? 300 : 230, 20], [80, H - (S ? 330 : 200), 14], [960, H - (S ? 760 : 520), 18], [600, H - (S ? 240 : 150), 12]].forEach(([x, yy, s]) => brilho(c, x, yy, s));
    return cv;
  }
  const py = H - (S ? 215 : 112);
  pilula(c, 'premio.winnersvolei.com.br', W / 2, py, S ? 34 : 28);
  if (S) texto(c, 'Siga @winnersvolei pra votar', W / 2, py + 96, 32, W - 160, CREME, 600);
  [[70, S ? 140 : 110, 26], [1010, S ? 110 : 80, 20], [150, S ? 600 : 420, 14], [945, S ? 640 : 380, 18], [90, H - (S ? 110 : 60), 20], [1000, H - (S ? 130 : 70), 24], [60, S ? 1100 : 760, 16]].forEach(([x, yy, s]) => brilho(c, x, yy, s));
  return cv;
}
