const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const reel = $('.reel'), stage = $('.stage'), hero = $('.hero'), work = $('.work'), cards = $$('.card'), N = cards.length;
const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.35);
const cols = cards.map(c => ['--a', '--b'].map(v => rgb(c.style.getPropertyValue(v).trim())));
const phone = () => matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches;

/* details */
const dlg = $('dialog');
$$('[data-open]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); const c = b.closest('.card'); $('#dt').textContent = $('h3', c).textContent; $('.dbody').innerHTML = $('.more', c).innerHTML; dlg.showModal(); $('.dbox').scrollTop = 0; }));
$('.x').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };

/* services: point at a line, or tap it, and its app appears. The line itself is a link to the project */
const lines = $$('.serv>ul>li'), pvs = $$('.pv'); let serv = 0, onServ = () => {};
function show(k) {
  const v = pvs.find(p => p.dataset.k === k); if (v.classList.contains('on')) return;
  pvs.forEach(p => p.classList.toggle('on', p === v)); lines.forEach(l => l.classList.toggle('on', l.contains(v))); serv = cards.findIndex(c => c.dataset.k === k); onServ();
}
show('bot');
lines.forEach((l, i) => {
  l.style.setProperty('--i', i); let kind = 'mouse'; const key = e => e.target.closest?.('[data-k]')?.dataset.k || l.dataset.k;
  l.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !phone()) show(key(e)); }); l.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) show(key(e)); });
  l.addEventListener('pointerdown', e => kind = e.pointerType);
  $('.ln', l).addEventListener('click', e => { // first tap opens the app under the line, the next one follows the link
    if ((kind === 'mouse' && !phone()) || e.detail === 0 || l.classList.contains('on')) return;
    e.preventDefault(); const y = l.getBoundingClientRect().top; show(l.dataset.k); scrollBy({top: l.getBoundingClientRect().top - y, behavior: 'instant'}); });
});

/* the support bot's free host sleeps when idle. One quiet request starts waking it; nothing here depends on the answer */
addEventListener('load', () => setTimeout(() => { try { fetch('https://ai-support-bot-l2jl.onrender.com/health', {mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', priority: 'low'}).catch(() => {}); } catch {} }, 1500));
/* some browsers jump again once everything has loaded: put a direct link right, unless the visitor has already moved */
let moved = false; ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => moved = true, {once: true, passive: true}));
const settle = () => { if (!moved && location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'}); };
addEventListener('load', () => setTimeout(settle, 80));

/* scroll plan, in screens: hero 0-3, handover 3-4.2, then one stop per project */
const FIRST = 4.2, STEP = .8, END = FIRST + STEP * (N - 1) + .45;
const img = $('.me img');
/* every portrait layer is made here from the one picture: faded photo, black silhouette, edge light from each side */
function layers() {
  const me = $('.me'), W = img.naturalWidth, H = img.naturalHeight, make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const fade = (g, w, h) => { const f = g.createLinearGradient(0, h * .72, 0, h * .98); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgba(0,0,0,${1 - sm(0, 1, i / 8)})`); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, w, h); };
  const q = Math.min(1, 1200 / H), photo = make(Math.round(W * q), Math.round(H * q)), p = photo.getContext('2d'); p.drawImage(img, 0, 0, photo.width, photo.height); fade(p, photo.width, photo.height);
  const h = 640, w = Math.round(h * W / H), dark = make(w, h), d = dark.getContext('2d'); d.drawImage(photo, 0, 0, w, h); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#000'; d.fillRect(0, 0, w, h);
  const rims = [];
  try {
    const s = make(w, h), g = s.getContext('2d', {willReadFrequently: true}); g.drawImage(photo, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data;
    // blurred copies of the outline, small, so this stays quick on a phone
    const n = 4, sw = Math.ceil(w / n), sh = Math.ceil(h / n), t = make(sw, sh), tg = t.getContext('2d', {willReadFrequently: true}); tg.drawImage(img, 0, 0, sw, sh); const td = tg.getImageData(0, 0, sw, sh).data, A = new Float32Array(sw * sh); for (let i = 0; i < A.length; i++) A[i] = td[i * 4 + 3] / 255;
    const pass = (a, r, dx, dy, len, lines) => { const o = new Float32Array(a.length); for (let l = 0; l < lines; l++) for (let i = 0; i < len; i++) { let v = 0; for (let j = -r; j <= r; j++) v += a[l * dy + clamp(i + j, 0, len - 1) * dx]; o[l * dy + i * dx] = v / (2 * r + 1); } return o; };
    const blur = r => { let a = A; for (let i = 0; i < 2; i++) a = pass(pass(a, r, 1, sw, sw, sh), r, sw, 1, sh, sw); return a; };
    const B = [[blur(1), 1.2, 1], [blur(2), 3, .4], [blur(3), 6, .14]];
    const at = (a, x, y) => { x = clamp(x, 0, sw - 1.001); y = clamp(y, 0, sh - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * sw + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + sw] * (1 - u) + a[k + sw + 1] * u) * v; };
    for (const dir of [1, -1]) {
      const c = make(w, h), cg = c.getContext('2d'), o = cg.createImageData(w, h);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const a = px[i + 3]; if (!a) continue;
        let e = 0;         // neutral white on the clothes only: none on the face or hair, so he looks exactly as in the photo
        const away = Math.max(sm(.40, .48, y / h), sm(.21, .25, Math.abs(x / w - .5) * w / h)); if (!away) continue;
        for (const [b, off, k] of B) e += Math.max(0, 1 - at(b, x / n - off * dir, y / n - off * .55)) * k;
        o.data[i] = 255; o.data[i + 1] = 255; o.data[i + 2] = 255; o.data[i + 3] = Math.min(1, e * (.4 + 1.5 * px[i] / 255)) * a * away; }
      cg.putImageData(o, 0, 0); rims.push(c);
    }
  } catch (e) { /* no edge light, everything else still works */ }
  $('.dark').append(dark); if (rims[0]) { $('.rl').append(rims[0]); $('.rr').append(rims[1]); }
  const i = document.createElement('i'); i.append(photo); img.after(i); me.classList.add('cut'); return photo;
}

const ready = Promise.all([img.decode().catch(() => {}), document.fonts.load('900 40px Mona', 'ASAD').catch(() => {})]);
ready.then(() => {
  const photo = layers(), light = window.Light && Light($('#back'), $('#front'), photo);
  if (light) root.classList.add('gl'); root.classList.remove('wait');
  if (calm || !window.gsap || !window.ScrollTrigger) still(light); else live(light);
});

const base = {on: 1, bx: 0, key: 1, gold: .8, dolly: 1, orbit: 0, scan: 0, sx: -1, streak: 0};
/* where the words are: the light in the scene stays dim behind them */
function textBox() { const r = [$('.name'), $('.words'), $('.role')].map(e => e.getBoundingClientRect()); return [Math.min(...r.map(q => q.left)) / innerWidth, 1 - Math.max(...r.map(q => q.bottom)) / innerHeight, Math.max(...r.map(q => q.right)) / innerWidth, 1 - r[0].top / innerHeight]; }
function boxOf() { const r = img.getBoundingClientRect(); return [r.left / innerWidth, 1 - r.bottom / innerHeight, r.width / innerWidth, r.height / innerHeight]; }

/* reduced motion: one lit frame, normal page, no video */
function still(light) {
  root.classList.add('still'); if (!light) return;
  $('#back').style.position = 'absolute'; $('#back').style.height = '100svh'; $('#front').remove();
  const go = () => { light.scale = Math.min(1, 1400 / innerWidth); light.size(innerWidth, hero.offsetHeight);
    light.draw({...base, t: 40, ot: 0, flow: 0, vel: 0, ph: 0, m: [9, 9], A: cols[0][0], B: cols[0][1], pa: [9, 9], pb: [9, 9], splat: 0, k: 1, power: 0, box: boxOf(), tb: textBox(), tk: 1, pk: 1}); };
  go(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; go(); } });
}

function live(light) {
  gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ignoreMobileResize: true});
  root.classList.add('live'); root.style.setProperty('--reel', `${(END + 1) * 100}svh`);
  // link targets become points along the scroll
  const mark = (id, at) => { const i = document.createElement('i'); i.id = id; i.style.cssText = `position:absolute;left:0;top:${at * 100}svh`; reel.append(i); };
  reel.style.position = 'relative'; work.removeAttribute('id'); mark('projects', FIRST);
  cards.forEach((c, k) => { c.removeAttribute('id'); mark(c.dataset.k, FIRST + k * STEP); });
  settle();

  let VH = stage.offsetHeight, VW = innerWidth;
  const st = {...base, me: 1, mey: 0, rl: .4, rr: .4, fade: 1, copy: 1};
  const intro = {on: 0, dark: 1, rim: 0, done: false};

  /* hero timeline: time = screens scrolled */
  const words = $$('.w'), names = $$('.name b');
  const tl = gsap.timeline({defaults: {ease: 'power2.inOut'}, scrollTrigger: {trigger: reel, start: 0, end: () => VH * END, scrub: .55}});
  tl.set({}, {}, END); gsap.set(words.slice(1), {autoAlpha: 0});
  // the heading turns over inside its own line, so it never leaves it or touches the name
  const flyIn = (w, at) => { tl.set(w, {autoAlpha: 1}, at);
    tl.fromTo($$('i', w), {yPercent: 115, rotationX: -100, opacity: 0}, {yPercent: 0, rotationX: 0, opacity: 1, duration: .17, stagger: {amount: .09}, ease: 'back.out(1.6)'}, at); };
  const flyOut = (w, at) => { tl.fromTo($$('i', w), {yPercent: 0, rotationX: 0, opacity: 1}, {yPercent: -115, rotationX: 100, opacity: 0, duration: .17, stagger: {amount: .08}, ease: 'power2.in', immediateRender: false}, at); tl.set(w, {autoAlpha: 0}, at + .26); };
  flyOut(words[0], .5); flyIn(words[1], .78); flyOut(words[1], 1.55); flyIn(words[2], 1.83);
  // agents: the light goes out, his outline burns gold, three lights circle him, the beam returns from the right
  tl.to(st, {key: .04, duration: .26}, .52).to(st, {rl: 1, rr: 1, gold: 1.9, duration: .3}, .5).to(st, {bx: .62, duration: .6, ease: 'back.out(1.5)'}, .55).to(st, {orbit: 1, duration: .35}, .66)
    .to(st, {key: .82, duration: .3}, .9).to(st, {rl: .2, rr: .95, duration: .4}, .95).to(st, {me: 1.035, dolly: 1.25, duration: 1.1}, .5);
  // computer vision: dark again, a scanning line crosses him
  tl.to(st, {key: .04, duration: .26}, 1.57).to(st, {rl: 1, rr: 1, duration: .25}, 1.55).to(st, {orbit: 0, duration: .3}, 1.6).to(st, {bx: -.62, duration: .6, ease: 'back.out(1.5)'}, 1.6)
    .to(st, {scan: 1, duration: .12}, 1.72).fromTo(st, {sx: -.46}, {sx: .56, duration: .95, ease: 'none', immediateRender: false}, 1.72).to(st, {scan: 0, duration: .15}, 2.62)
    .to(st, {key: .9, duration: .34}, 1.95).to(st, {rl: .95, rr: .2, duration: .4}, 2).to(st, {me: 1.07, dolly: 1.5, duration: 1.2}, 1.55);
  tl.fromTo('.frame', {opacity: 0, scale: 1.7}, {opacity: 1, scale: 1, duration: .3, ease: 'power3.out'}, 1.95).to('.frame', {opacity: 0, scale: 1.35, duration: .2}, 2.72);
  // the words leave whole, still readable; only then does the camera push past him into the lights
  tl.to(st, {copy: 0, duration: .3, ease: 'power1.in'}, 2.85);
  tl.to(st, {me: 2.1, mey: .12, duration: 1, ease: 'power2.in'}, 3).to(st, {key: 0, duration: .4}, 3.05).to(st, {rl: 1.2, rr: 1.2, duration: .3}, 3)
    .to(st, {dolly: 3.2, gold: 2.4, duration: 1, ease: 'power2.in'}, 2.95).to(st, {fade: 0, duration: .4, ease: 'power1.in'}, 3.42).to(st, {streak: 1, duration: .95, ease: 'power2.inOut'}, 3.15);

  /* opening: dark, a flicker, then the light slams on */
  const open = gsap.timeline({onComplete: () => intro.done = true});
  if (scrollY > VH * .4) { intro.on = 1; intro.dark = 0; intro.rim = 1; intro.done = true; }
  else {
    open.to(intro, {rim: 1, duration: .5, ease: 'power2.out'}, .1).to(intro, {on: .5, duration: .05}, .45).to(intro, {on: .06, duration: .1}).to(intro, {on: .75, duration: .05}, .68).to(intro, {on: .2, duration: .09})
      .to(intro, {on: 1.7, duration: .07}, .9).to(intro, {on: 1, duration: 1.1, ease: 'power2.out'}).to(intro, {dark: 0, duration: .5, ease: 'power2.out'}, .9);
    open.from(names, {yPercent: 112, duration: 1.1, stagger: .06, ease: 'expo.out'}, .8);
    open.from('.words', {opacity: 0, y: 40, duration: .9, ease: 'expo.out'}, 1.35).from('.role,.copy .acts', {opacity: 0, y: 26, stagger: .1, duration: .7, ease: 'power3.out'}, 1.45).from('header', {opacity: 0, duration: .6}, 1.3);
  }

  /* pointer: the trail follows the cursor or finger; left alone, it wanders by itself */
  const ptr = {x: .5, y: .5, tx: .5, ty: .5, at: -1e9, vx: 0, down: false};
  addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth; ptr.ty = 1 - e.clientY / innerHeight; ptr.at = performance.now(); }, {passive: true});
  addEventListener('touchmove', e => { const p = e.touches[0]; ptr.tx = p.clientX / innerWidth; ptr.ty = 1 - p.clientY / innerHeight; ptr.at = performance.now(); }, {passive: true});

  /* carousel */
  const info = cards.map(c => $('.info', c)), scr = cards.map(c => $('.scr', c)), slab = cards.map(c => $('.slab', c)), glare = cards.map(c => $('.glare', c)), vids = cards.map(c => $('video', c));
  const dots = $$('[data-go]'), prev = $('.prev'), next = $('.next');
  let pos = 0, pv = 0, act = -1, drag = 0, dragging = null, S = scrollY / VH, still0 = 0, lastY = scrollY, burst = 0, paused = false, cw = 1, tilt = [0, 0];
  const at = k => (FIRST + k * STEP) * VH;
  const go = k => { k = clamp(k, 0, N - 1); scrollTo({top: at(k), behavior: 'instant'}); };
  dots.forEach((b, k) => b.onclick = () => go(k)); prev.onclick = () => go(act - 1); next.onclick = () => go(act + 1);
  $('.pause').onclick = e => { paused = !paused; e.currentTarget.setAttribute('aria-pressed', paused); $('.pause path').setAttribute('d', paused ? 'M8 5v14l11-7z' : 'M8 5v14M16 5v14'); play(); };
  const inWork = () => S > FIRST - .45 && S < END + .55;
  addEventListener('keydown', e => { if (dlg.open || !inWork() || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') go(act + 1); else if (e.key === 'ArrowLeft') go(act - 1); });
  work.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.ctl')) return; dragging = {x: e.clientX, id: e.pointerId, t: performance.now(), moved: 0, el: e.target}; });
  addEventListener('pointermove', e => { if (!dragging || e.pointerId !== dragging.id) return; const dx = e.clientX - dragging.x; dragging.moved = Math.max(dragging.moved, Math.abs(dx)); if (dragging.moved > 6) drag = -dx / (cw * .62); });
  const drop = e => { if (!dragging || e.pointerId !== dragging.id) return; const d = dragging; dragging = null;
    if (d.moved > 6) { const flick = Math.abs(drag) > .12 ? Math.sign(drag) * Math.max(1, Math.round(Math.abs(drag))) : 0; if (flick) go(act0 + flick); drag = 0; }
    else if (e.type === 'pointerup') { const c = d.el.closest?.('.card'); const hit = c && cards.indexOf(c); if (c && hit !== act) go(hit); } };
  let act0 = 0; work.addEventListener('pointerdown', () => act0 = Math.max(0, act), true);
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  work.addEventListener('click', e => { if (Math.abs(pv) > .8 && e.target.closest('.card a')) e.preventDefault(); }, true); work.addEventListener('dragstart', e => e.preventDefault());
  let wx = 0; addEventListener('wheel', e => { if (!inWork() || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.2) return; wx += e.deltaX; if (Math.abs(wx) > 90) { go(act + Math.sign(wx)); wx = -Math.sign(wx) * 260; } clearTimeout(wx.t); }, {passive: true});

  function play() { vids.forEach((v, k) => { if (!v) return; if (k === act && inWork() && !paused && !document.hidden) {
      const f = `assets/reel/${v.dataset.k}${phone() ? '-m' : ''}.mp4`; if (!v.src.endsWith('/' + f)) { v.src = f; v.onplaying = () => v.classList.add('on'); } v.play().catch(() => {}); }
    else { if (!v.paused) v.pause(); } }); }
  document.addEventListener('visibilitychange', play);
  function activate(k) {
    if (k === act) return; const first = act < 0; act = k; if (!first) burst = 1;
    cards.forEach((c, i) => c.inert = i !== k); dots.forEach((d, i) => d.setAttribute('aria-current', i === k)); prev.disabled = !k; next.disabled = k === N - 1;
    vids.forEach((v, i) => { if (v && i !== k) { v.classList.remove('on'); if (v.src) v.currentTime = 0; } });
    gsap.fromTo(info[k].children, {y: 46, opacity: 0}, {y: 0, opacity: 1, duration: .8, stagger: .07, ease: 'expo.out', overwrite: true});
    gsap.fromTo($('strong', info[k]), {scale: 1.7, transformOrigin: '0 60%', backgroundPosition: '140% 0'}, {scale: 1, backgroundPosition: '20% 0', duration: 1.2, ease: 'expo.out', overwrite: true});
    gsap.fromTo(glare[k], {xPercent: -80, x: 0, visibility: 'visible'}, {xPercent: 90, x: 0, duration: 1.3, ease: 'power2.inOut', overwrite: true, onComplete() { glare[k].style.visibility = 'hidden'; }});
    const bars = $$('.chart li i', cards[k]); if (bars.length) gsap.fromTo(bars, phone() ? {scaleX: 0} : {scaleY: 0}, {scaleX: 1, scaleY: 1, duration: 1.3, stagger: .09, ease: 'expo.out', delay: .15});
    play();
  }

  /* the sections after the projects */
  const rest = $('.rest'), secs = $$('.rest section'), about = $('.about p'), front = $('#front'), head = $('header'); let under = null, R = 0, G = 0, sk = 0, tt = 0, tr = [0, 0, 1, 1]; const SA = [...cols[0][0]], SB = [...cols[0][1]];
  about.innerHTML = about.textContent.trim().split(' ').map(w => `<i>${w}</i>`).join(' '); const aw = $$('i', about);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: phone() ? .02 : .25}); io.observe(secs[0]); io.observe(secs[2]);
  $$('.contact .rv').forEach((e, i) => e.style.setProperty('--i', i));
  onServ = () => { burst = .9; };

  /* layers: same focal point, different speeds, so they part like real depth */
  const L = {me: $('.lme'), copy: $('.copy'), cam: $('.cam'), dark: $('.dark'), rl: $('.rl'), rr: $('.rr'), frame: $('.frame')};
  const set = (el, x, y, s) => el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`;
  let mx = 0, my = 0, flow = 0, ot = 0, inHero = null, inW = null, t0 = performance.now(), slow = 0, seen = 0, qi = 0, box = boxOf(), wasWork = false;
  const Q = [1, .8, .62, .48], A = [...cols[0][0]], B = [...cols[0][1]];
  const size = () => { VH = stage.offsetHeight; VW = innerWidth; cw = cards[0].offsetWidth; box0 = null; meX = $('.me').offsetLeft; meY = $('.me').offsetTop + $('.me').offsetHeight * .92; L.copy.style.transform = ''; tb = textBox(); if (light) { light.scale = phone() ? .62 : Math.min(.72, 1100 / innerWidth); light.size(innerWidth, $('#back').offsetHeight); } };
  let box0 = null, meX = 0, meY = 0, tb = null, rw = innerWidth; size();
  addEventListener('resize', () => { const keep = act, was = inWork(); if (innerWidth === rw && phone()) return; rw = innerWidth; size(); if (was) go(keep); });

  function frame(now) {
    const dt = Math.min(.05, (now - t0) / 1000), raw = now - t0; t0 = now; const k60 = dt * 60, T = now / 1000;
    // quality follows the device: too slow for a while, draw fewer light pixels
    if (light && intro.done && raw < 200) { seen++; if (raw > 21) slow++; if (seen >= 50) { if (slow > 17 && qi < Q.length - 1) light.quality(Q[++qi]); seen = slow = 0; } }
    if (document.hidden) return;
    const y = scrollY; S = y / VH; if (Math.abs(y - lastY) > .5) still0 = now; lastY = y;

    /* after the projects: how far in, and where the words are */
    const after = S > END - .6;
    if (after) {
      const r = secs.map(s => s.getBoundingClientRect()); R = sm(1, .35, r[0].top / VH); tt = sm(1.02, .84, r[0].top / VH); G = sm(1, .45, r[1].top / VH);
      const seen = [...(r[0].bottom > 0 ? [$('.serv h2'), $('.serv ul')] : []), ...(r[1].bottom > 0 && r[1].top < VH ? [about] : []), ...(r[2].top < VH ? [$('.contact h2'), $('.mail'), $('.end')] : [])].map(e => e.getBoundingClientRect()).filter(q => q.bottom > -80 && q.top < VH + 80);
      if (seen.length) { const to = [Math.min(...seen.map(q => q.left)) / VW, 1 - Math.max(...seen.map(q => q.bottom)) / VH, Math.max(...seen.map(q => q.right)) / VW, 1 - Math.min(...seen.map(q => q.top)) / VH], e = 1 - Math.pow(.86, k60); tr = tr.map((v, i) => v + (to[i] - v) * (tt < .02 ? 1 : e)); }
      const lit = clamp((VH * .82 - r[1].top - r[1].height * .22) / (VH * .5), 0, 1) * aw.length; aw.forEach((w, i) => w.classList.toggle('on', i < lit));
    } else R = G = tt = 0;
    const low = S > 3.75; if (low !== under) { under = low; front.classList.toggle('under', low); if (low) $('#back').after(front); else work.before(front); }   // the cursor light goes under everything once the portrait is gone
    head.classList.toggle('on', S > END + .2);

    /* pointer */
    const idle = now - ptr.at > 2600; let tx = ptr.tx, ty = ptr.ty;
    if (idle) { const h = S < 3.2, ph = phone(); tx = (h && !ph ? .77 : .5) + (h && !ph ? .17 : .36) * Math.sin(T * .83) + .04 * Math.sin(T * 2.1); ty = (ph ? (h ? .62 : .52) : .55) + .26 * Math.sin(T * 1.27 + 1) + .05 * Math.cos(T * 2.7); }
    const px = ptr.x, py = ptr.y, e = 1 - Math.pow(idle ? .94 : .62, k60); ptr.x += (tx - ptr.x) * e; ptr.y += (ty - ptr.y) * e;
    const sp = Math.hypot((ptr.x - px) * VW, (ptr.y - py) * VH) / Math.max(k60, .3);
    const te = 1 - Math.pow(.92, k60); mx += ((ptr.x - .5) * 2 - mx) * te; my += ((ptr.y - .5) * 2 - my) * te;

    /* hero */
    const vis = st.fade > .002;
    if (vis !== inHero) { inHero = vis; hero.style.visibility = vis ? '' : 'hidden'; hero.style.pointerEvents = S > 2.9 ? 'none' : ''; }
    if (vis) {
      const br = Math.sin(T * .9) * 2.5, m = VW * .016, s = st.me * (1 + my * .004);   // grows from his own spot, so he never drifts over the words
      set(L.me, meX * (1 - s) + Math.max(-.5, mx) * m * .5, meY * (1 - s) - my * m * .25 + br + st.mey * VH, s);
      L.copy.style.transform = `translate3d(${(-mx * m * .3).toFixed(1)}px,${(my * m * .3).toFixed(1)}px,0) scale(${mix(.94, 1, st.copy).toFixed(4)})`; L.copy.style.opacity = st.copy; L.copy.style.visibility = st.copy < .01 ? 'hidden' : '';
      L.frame.style.translate = `${(mx * m * .9).toFixed(1)}px ${(-my * m * .5).toFixed(1)}px`;
      L.cam.style.opacity = st.fade;
      L.dark.style.opacity = clamp(1 - st.key * clamp(intro.on, 0, 1) * (1 - intro.dark * .97), 0, .97).toFixed(3);
      L.rl.style.opacity = clamp((st.rl + Math.max(0, -mx) * .5) * intro.rim, 0, 1).toFixed(3); L.rr.style.opacity = clamp((st.rr + Math.max(0, mx) * .5) * intro.rim, 0, 1).toFixed(3);
      if (!box0 || S > .01 || now % 500 < 20) { box = boxOf(); box0 = 1; }
    }

    /* cards */
    const enter = sm(3.45, 4.2, S), wv = enter > .001 && S < END + 1.05;
    if (wv !== inW) { inW = wv; work.style.visibility = wv ? 'visible' : ''; work.style.pointerEvents = wv ? '' : 'none'; if (!wv) { act = -1; play(); } }
    const iw = inWork(); if (iw !== wasWork) { wasWork = iw; if (iw) { act = -1; } else vids.forEach(v => v && v.pause()); }
    let want = clamp((S - FIRST) / STEP, 0, N - 1);
    if (now - still0 > 140) want = Math.round(want); else { const f = Math.floor(want); want = f + sm(.12, .88, want - f); }
    want = clamp(want + drag, -.3, N - .7);
    const K = dragging ? 170 : 74, Dm = dragging ? 24 : 13.5, sub = 2; for (let i = 0; i < sub; i++) { pv += ((want - pos) * K - pv * Dm) * dt / sub; pos += pv * dt / sub; }
    if (wv) {
      if (iw) activate(clamp(Math.round(pos), 0, N - 1));
      const ph = phone(), out = 1 - enter; if (!idle) { tilt[0] += (mx - tilt[0]) * te; tilt[1] += (my - tilt[1]) * te; }
      cards.forEach((c, k) => {
        const d = k - pos, a = Math.abs(d), s = Math.sign(d), near = Math.max(0, 1 - a), arc = Math.sin(Math.min(a, 1) * Math.PI);
        if (a > 2.7) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; return; } c.style.visibility = '';
        const sp1 = 1 - Math.exp(-a * 1.25);
        const x = s * cw * (ph ? .5 : .80) * sp1 + s * arc * cw * (ph ? .34 : .17), z = -(ph ? 330 : 470) * Math.pow(a, .85) + near * 70 - out * 2600 * (1 + .25 * k);
        const yy = -(ph ? 30 : 52) * Math.pow(a, 1.85) - arc * 30 + Math.sin(T * 1.1 + k) * 5 * (1 - near) + out * VH * (.35 - .25 * k), ry = -s * Math.min(a, 1) * (ph ? 38 : 46) - s * Math.max(0, a - 1) * 5 + near * tilt[0] * 9 + out * (90 + 25 * k) - pv * 3 * near;
        const rx = -near * tilt[1] * 7 + arc * 7 - out * 30, rz = s * arc * 5 + s * Math.min(a, 1) * 2.5 + out * -26;
        c.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        c.style.zIndex = 50 - Math.round(a * 8); const o = clamp((2.7 - a) * 2, 0, 1) * sm(0, .35, enter), dim = (clamp(1 - a * .55, .22, 1) * o).toFixed(3); scr[k].style.opacity = info[k].style.opacity = dim; slab[k].style.opacity = o.toFixed(3);
      });
      $('.ctl').style.opacity = sm(.7, 1, enter);
    }

    /* light */
    if (!light) return;
    burst *= Math.pow(.955, k60); const vel = Math.min(1.6, Math.abs(pv) * .32 + burst * .7); flow += dt * (1 + vel * 7 + (st.streak > .01 && st.streak < .99 ? 5 : 0)); ot += dt * (1.5 + Math.min(3, Math.abs(tl.scrollTrigger.getVelocity()) / 1600));
    const c0 = clamp(Math.floor(pos), 0, N - 1), c1 = Math.min(N - 1, c0 + 1), f = sm(.2, .8, clamp(pos - c0, 0, 1));
    for (let i = 0; i < 3; i++) { A[i] = mix(cols[c0][0][i], cols[c1][0][i], f); B[i] = mix(cols[c0][1][i], cols[c1][1][i], f); }
    if (after) { const c = 1 - Math.pow(.9, k60), K = cols[serv]; for (let i = 0; i < 3; i++) { SA[i] += (K[0][i] - SA[i]) * c; SB[i] += (K[1][i] - SB[i]) * c; A[i] = mix(A[i], SA[i], R); B[i] = mix(B[i], SB[i], R); } sk += (serv - sk) * (1 - Math.pow(.94, k60));
      rest.style.setProperty('--rx', mx.toFixed(3)); rest.style.setProperty('--ry', my.toFixed(3)); }
    const as = VW / $('#back').offsetHeight, fy = 1 - VH / $('#back').offsetHeight, my1 = ptr.y;
    light.draw({t: T % 2000, ot, flow, vel, ph: mix(pos, sk, R), A, B, on: st.on * intro.on, bx: (low ? 0 : st.bx) + mx * .07, key: low ? 1 : st.key, gold: mix(st.gold, 1.15, G), dolly: mix(st.dolly, 1.2, G), orbit: st.orbit, scan: st.scan, sx: st.sx, streak: st.streak * (1 - G), card: [cw * .5 / VW * as, cards[0].offsetHeight * .5 / $('#back').offsetHeight, inW ? sm(3.9, 4.2, S) * sm(END + .3, END, S) : 0],
      m: [(ptr.x - .5) * as, my1], pa: [px, py], pb: [ptr.x, ptr.y], splat: clamp(sp / 9, 0, 1) * Math.min(k60, 2) * .55 * intro.rim, k: k60, power: intro.rim * (.55 + clamp(sp / 30, 0, .8)), pk: low ? 0 : 1, box: low ? [.1, .27, .8, .92] : box, tb: after ? tr : tb, tk: after ? tt : low ? 0 : st.copy});
  }
  gsap.ticker.lagSmoothing(0); gsap.ticker.add(() => frame(performance.now()));
  window.__s = {st, light, get pos() { return pos; }, get act() { return act; }, get S() { return S; }, get q() { return Q[qi]; }};
}
