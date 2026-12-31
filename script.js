// One room, one camera. Scrolling turns the hero screen into the first project; the slider moves the rest.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('.stage'), hero = $('.hero'), reel = $('.reel'), bar = $('.bar'), dialog = $('dialog');
const slides = $$('.slide').map(el => {
  const screen = $('.screen', el);
  const [shade, fall, edge] = ['shade', 'fall', 'edge'].map(c => Object.assign(document.createElement('i'), { className: c }));
  $('.media', screen).append(fall, shade); screen.append(edge);
  return { el, screen, shade, edge, media: $('.media', el), video: $('video', el), copy: [$('.name', el), $('.result', el), $('.acts', el)] };
});
// The slider is reached by scrolling one screen into the stage, so link targets are moved to that point.
const box = $('#projects'), keys = slides.map(s => s.el.id);
[box, ...slides.map(s => s.el)].forEach(el => {
  const mark = Object.assign(document.createElement('i'), { className: 'mark', id: el.id });
  el.removeAttribute('id'); reel.append(mark);
});
const lights = $$('.stage .room i'), thumbs = $$('[data-go]');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width:760px),(max-aspect-ratio:1/1)');
const saveData = navigator.connection?.saveData;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);

// Where the chat window sits inside the first recording: [left, top, width, height]. The hero shows only that.
const CHAT = { wide: [.561, .0365, .4219, .9416], tall: [.1232, .0365, .844, .9416] };

let index = 0, pos = 0, vel = 0;          // slider: target, position, speed
let p = 0, pTo = 0;                        // 0 = hero, 1 = projects
let mx = 0, my = 0, mxTo = 0, myTo = 0;    // cursor
let drag = null, paused = false, frame = 0, last = 0, W = 0, H = 0, sw = 0, left = 0, near = 0, seen = true, inSlider = false;

function measure() {
  W = innerWidth; H = stage.clientHeight;
  sw = slides[1].screen.offsetWidth; left = slides[1].screen.offsetLeft;
  const c = CHAT[phone.matches ? 'tall' : 'wide'];
  slides[0].screen.style.transformOrigin = `${(c[0] + c[2] / 2) * 100}% ${(c[1] + c[3] / 2) * 100}%`;
  const f = slides[0], k = f.screen.offsetWidth / sw;
  f.fit = 1 / k; f.dx = -(k - 1) * sw * (c[0] + c[2] / 2); f.dy = -(k - 1) * slides[1].screen.offsetHeight * (c[1] + c[3] / 2);
  // The next screen starts only after the widest result number, with clear space between them.
  near = Math.max(W * .885, ...slides.map(s => s.copy[1].offsetLeft + $('strong', s.el).offsetWidth + Math.max(48, W * .036)));
  readScroll(); wake();
}
const travel = () => H * .9;
function readScroll() {
  pTo = clamp(scrollY / travel()); if (calm.matches) pTo = Math.round(pTo);
  const end = reel.offsetHeight - H, was = seen;
  seen = scrollY < end + H * .6;
  if (seen !== was) films();
  inSlider = pTo === 1 && scrollY <= end + 2;
  $('header').classList.toggle('solid', scrollY > end + 20);
}

function draw() {
  const k = smooth(p), h = 1 - k, small = phone.matches;
  hero.style.opacity = clamp(1 - p * 2.4);
  hero.style.transform = `translate3d(0,${-p * H * .22}px,0)`;
  hero.style.pointerEvents = p > .45 ? 'none' : '';
  const ui = clamp((p - .55) / .45);
  bar.style.opacity = ui;
  bar.style.pointerEvents = ui > .5 ? '' : 'none';
  slides.forEach((s, i) => {
    const d = i - pos, far = Math.abs(d);
    lights[i].style.opacity = clamp(1 - far) * mix(.72, 1, k);
    if (d > 1.7 || d < -1.15) { s.el.style.visibility = 'hidden'; return; }
    s.el.style.visibility = 'visible';
    // Ahead: further down the room, turned away. Behind: passes close to the camera and out.
    let x, z, ry, rx = 0, y = 0, dark;
    if (d >= 0) {
      const t = Math.min(d, 1.7), z1 = small ? -420 : -760;
      // Where the next screen's near edge should sit
      const edge = small ? W * .895 : near, away = (edge - left - sw / 2) * (1500 - z1 + sw * .28) / 1500 + sw * .4145;   // the near edge of a panel turned 34 degrees
      x = away * t; z = z1 * t; ry = -34 * smooth(clamp(t)); dark = clamp(t) * (small ? .66 : .7);
      if (t > 1) x += (t - 1) * W;
    } else { x = d * (left + sw * 1.08); z = -d * 160; ry = -d * 20; dark = -d * .5; }
    if (i === 0) {
      // The hero pose
      const c = CHAT[small ? 'tall' : 'wide'], sh = slides[1].screen.offsetHeight, top = s.screen.offsetTop, big = s.screen.offsetWidth / sw;
      // Size and place the chat window itself, then let the rest of the page open around it.
      const size = small ? Math.min(W * .86, H * .56) / (sw * c[2]) : H * .9 / (sh * c[3]);
      const cx = left + sw * (c[0] + c[2] / 2), cy = top + sh * (c[1] + c[3] / 2);
      const zz = 1500 - 1500 / size, low = hero.offsetTop + hero.offsetHeight + 34 + sh * c[3] * size / 2;
      z += zz * h; const sc = 1500 / (1500 - zz * h);
      x += ((small ? W * .56 : W * .745) - cx) * h / sc; y += ((small ? low : H * .585) - cy) * h / sc;
      ry += (small ? -16 : -30) * h; rx += (small ? 16 : 7) * h;
      let radius = 0;
      const open = clamp((h - .04) / .72), cut = [c[1], 1 - c[0] - c[2], 1 - c[1] - c[3], c[0]].map(v => v * open * 100);
      s.media.style.clipPath = open ? `inset(${cut.map(v => v.toFixed(2) + '%').join(' ')} round ${(radius = sw * big * (small ? .0342 : .0139) * open).toFixed(1)}px)` : 'none';
      // The panel's thickness follows the cut-out edge. Transforms only, so nothing is laid out again.
      const bw = sw * big, bh = sh * big, y0 = c[1] * open * bh + radius, tall = 1 - (cut[0] + cut[2]) / 100 - 2 * radius / bh;
      s.edge.style.transform = `translate3d(${(c[0] * open * bw).toFixed(1)}px,${y0.toFixed(1)}px,0) rotateY(90deg) scaleY(${tall.toFixed(4)})`;
    } else { x += h * W * .5; dark = mix(dark, 1, h); }
    ry += mx * mix(5, 2.2, k); rx -= my * mix(4, 1.6, k); x += mx * -14;
    const shift = i ? '' : `translate(${s.dx}px,${s.dy}px) `, fit = i ? '' : ` scale(${s.fit})`;
    s.screen.style.transform = `${shift}perspective(1500px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${ry.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg)${fit}`;
    s.shade.style.opacity = dark.toFixed(3);
    // Words move faster than the screens, so they read as nearer.
    const o = clamp(1 - far * 2.3) * ui;
    s.copy.forEach((c, n) => {
      c.style.opacity = n === 1 ? clamp(1 - far * 10) * ui : o;   // the number is gone before the next screen reaches it
      // Hidden words of the current slide stay reachable by Tab, which brings them on screen.
      c.style.visibility = o || i === index ? 'visible' : 'hidden';
      c.style.pointerEvents = o > .5 ? '' : 'none';
      c.style.transform = `translate3d(${(d * W * (n === 1 ? (d < 0 ? (left + sw * 1.08) / W : 1.05) : .34 + n * .12)).toFixed(1)}px,0,0)`;
    });
  });
}

function tick(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
  const ease = 1 - Math.exp(-dt * 7);
  if (calm.matches) { p = pTo; pos = drag ? pos : index; vel = 0; mx = my = 0; }
  else {
    p += (pTo - p) * ease; mx += (mxTo - mx) * ease * .5; my += (myTo - my) * ease * .5;
    if (!drag) { const w = 5.6, a = w * w * (index - pos) - 2 * w * vel; vel += a * dt; pos += vel * dt; }   // settles without a bounce
  }
  const still = !drag && Math.abs(pTo - p) < .0004 && Math.abs(index - pos) < .0004 && Math.abs(vel) < .002 && Math.abs(mxTo - mx) + Math.abs(myTo - my) < .002;
  if (still) { p = pTo; pos = index; vel = 0; }
  draw();
  frame = still ? 0 : requestAnimationFrame(tick);
}
function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }

// Recordings load only when their slide is on screen, and only that one plays.
function films() {
  const run = seen && !paused && !dialog.open && !document.hidden;
  slides.forEach((s, i) => {
    const on = i === index;
    s.el.classList.toggle('play', on);
    s.el.classList.toggle('paused', !run);
    const v = s.video;
    if (!v) return;
    if (!on || !run || calm.matches) { v.pause(); return; }
    if (saveData) return;
    if (!v.src) {
      v.src = `assets/reel/${v.dataset.k}${phone.matches ? '-m' : ''}.mp4`;
      v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    }
    v.play().catch(() => {});
  });
}
function go(i, say = true) {
  const to = clamp(i, 0, slides.length - 1), changed = to !== index;
  index = to;
  slides.forEach((s, n) => {
    s.el.inert = n !== index;
    if (Math.abs(n - index) < 2) s.el.classList.add('near');   // stills load one slide ahead
  });
  thumbs.forEach((t, n) => t.setAttribute('aria-current', n === index));
  $('.at').textContent = `${index + 1}/${slides.length}`;
  $('[data-step="-1"]').disabled = index === 0;
  $('[data-step="1"]').disabled = index === slides.length - 1;
  if (changed && say) $('#say').textContent = slides[index].el.getAttribute('aria-label');
  clearTimeout(go.t);
  slides.forEach((s, n) => n !== index && s.video?.pause());
  go.t = setTimeout(films, changed && !calm.matches ? 420 : 0);
  wake();
}
function toProjects(behavior = calm.matches ? 'instant' : 'smooth') { scrollTo({ top: Math.ceil(H), behavior }); }
// #projects and links such as #sql open the slider at the right place.
function visit(hash, behavior) {
  const i = keys.indexOf(hash.slice(1));
  if (i < 0 && hash !== '#projects') return false;
  if (i >= 0) go(i);
  toProjects(behavior);
  return true;
}

// Drag and swipe
stage.addEventListener('pointerdown', e => {
  if (pTo < .5 || e.button || e.target.closest('.bar')) return;
  drag = { x: e.clientX, y: e.clientY, from: pos, t: e.timeStamp, lx: e.clientX, v: 0, live: false, id: e.pointerId };
});
addEventListener('pointermove', e => {
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.x;
    if (!drag.live && Math.abs(dx) > 7) { drag.live = true; stage.classList.add('dragging'); try { stage.setPointerCapture(drag.id); } catch {} }
    if (drag.live) {
      drag.v = mix(drag.v, (e.clientX - drag.lx) / Math.max(1, e.timeStamp - drag.t), .5);
      drag.lx = e.clientX; drag.t = e.timeStamp;
      let to = drag.from - dx / (W * (phone.matches ? .8 : .62));
      if (to < 0) to *= .25;
      if (to > slides.length - 1) to = slides.length - 1 + (to - slides.length + 1) * .25;
      pos = to; wake();
    }
  } else if (seen && e.pointerType === 'mouse' && !calm.matches) {
    mxTo = e.clientX / W * 2 - 1; myTo = e.clientY / H * 2 - 1; wake();
  }
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { live, v, from } = drag; drag = null;
  stage.classList.remove('dragging');
  if (!live) return;
  addEventListener('click', c => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true });
  setTimeout(() => dispatchEvent(new MouseEvent('click')), 0);   // clears the guard if no click follows
  vel = calm.matches ? 0 : clamp(-v * 1000 / W, -4, 4);
  const start = Math.round(from);
  go(Math.abs(v) > .35 ? start - Math.sign(v) : Math.abs(pos - start) > .22 ? start + Math.sign(pos - start) : start);
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
let wheelAt = 0;
stage.addEventListener('wheel', e => {
  if (pTo < .5 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.4 || Math.abs(e.deltaX) < 12) return;
  e.preventDefault();
  if (e.timeStamp - wheelAt > 650) { wheelAt = e.timeStamp; go(index + Math.sign(e.deltaX)); }
}, { passive: false });

// Buttons and keys
thumbs.forEach(t => t.addEventListener('click', () => go(+t.dataset.go)));
$$('[data-step]').forEach(b => b.addEventListener('click', () => go(index + +b.dataset.step)));
addEventListener('keydown', e => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step || !seen) return;
  if (pTo < .5) { toProjects(); return; }
  const held = document.activeElement?.closest('.slide');
  go(index + step);
  if (held) thumbs[index].focus({ preventScroll: true });
});
const pause = $('[data-pause]');
pause.addEventListener('click', () => {
  paused = !paused;
  pause.setAttribute('aria-pressed', paused);
  pause.setAttribute('aria-label', paused ? 'Play recordings' : 'Pause recordings');
  $('path', pause).setAttribute('d', paused ? 'M8 5l11 7-11 7z' : 'M9 6v12M15 6v12');
  films();
});
if (calm.matches) pause.hidden = true;
addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]:not([data-open])');
  if (!a || !visit(a.hash)) return;
  e.preventDefault(); history.replaceState(null, '', a.hash);
  box.tabIndex = -1; box.focus({ preventScroll: true });
});
box.addEventListener('focusin', e => { if (e.target !== box && (pTo < .5 || scrollY > reel.offsetHeight - H)) toProjects('instant'); });
hero.addEventListener('focusin', () => { if (pTo > .5) scrollTo({ top: 0, behavior: 'instant' }); });

// Details
$$('[data-open]').forEach(b => {
  b.setAttribute('role', 'button');
  const show = e => {
    e.preventDefault();
    const s = b.closest('.slide');
    $('#dt').textContent = $('h2', s).textContent;
    $('.db').innerHTML = `<div class="more">${$('.more', s).innerHTML}</div>`;
    dialog.showModal(); dialog.scrollTop = 0; films();
  };
  b.addEventListener('click', show);
  b.addEventListener('keydown', e => { if (e.key === ' ') show(e); });
});
$('[data-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog && e.clientX && !within(e)) dialog.close(); });
const within = e => { const r = dialog.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
dialog.addEventListener('close', films);

addEventListener('scroll', () => { readScroll(); wake(); }, { passive: true });
addEventListener('resize', () => {
  const wide = W !== innerWidth, held = inSlider;
  measure();
  if (wide && held) { toProjects('instant'); readScroll(); p = pTo; }   // turning a phone keeps your place
});
document.addEventListener('visibilitychange', films);
calm.addEventListener?.('change', () => location.reload());

// Services: the line you point at lights its own screen.
const panes = $$('.pane'), glow = $$('.services .room i'), lines = $$('.services li');
const light = (n, line = n) => {
  [panes, glow].forEach(set => set.forEach((el, i) => el.classList.toggle('on', i === n)));
  lines.forEach((el, i) => el.classList.toggle('on', i === line));
};
lines.forEach((li, n) => {
  li.addEventListener('pointerenter', () => light(n));
  $$('a', li).forEach((a, k) => ['pointerenter', 'focus'].forEach(t => a.addEventListener(t, () => light(n + k, n))));   // the last line has two projects
});
light(0);

// The portrait comes out of the dark once, when it is reached.
const me = $('.me');
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { me.classList.add('on'); o.disconnect(); } }, { threshold: .35 }).observe(me);

measure(); p = pTo; go(0, false); draw();
if (visit(location.hash, 'instant')) { readScroll(); p = pTo; pos = index; draw(); }   // a direct link arrives settled
addEventListener('hashchange', () => visit(location.hash, 'instant'));
// Some browsers jump again once everything has loaded; put the link right unless the visitor has already moved.
let moved = false;
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
addEventListener('load', () => setTimeout(() => { if (!moved && location.hash) visit(location.hash, 'instant'); }, 60));

// The support bot's free host sleeps when idle. One quiet request starts waking it; nothing here depends on the answer.
addEventListener('load', () => setTimeout(() => {
  try { fetch('https://ai-support-bot-l2jl.onrender.com/health', { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', priority: 'low' }).catch(() => {}); } catch {}
}, 800));
