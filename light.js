/* All light on the page: smoke, spotlight, streaks and the cursor trail. Plain WebGL, no library. */
(() => {
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const HEAD = `precision highp float;varying vec2 v;uniform vec2 R;uniform float t;uniform sampler2D N;
vec4 nz(vec2 p){p=p*16.;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(N,(i+f+.5)/256.);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*nz(p).x;p=mat2(1.6,1.2,-1.2,1.6)*p+.37;a*=.5;}return s;}
float dith(vec2 p){return fract(52.9829*fract(dot(p,vec2(.06711,.00584))))-.5;}`;
// the hero scene is drawn around the portrait, wherever he stands: hp = his head, hs = his height, tb = the box the words are in
const PLACE = `uniform vec2 hp;uniform float hs,tk,pk;uniform vec4 tb;
vec2 loc(vec2 p){return (p-hp)/(hs/.92)+vec2(0.,.71);}
float well(vec2 P){return mix(1.,smoothstep(.17,.40,length((P-vec2(0.,.77))/vec2(1.,1.12))),pk);}   // near black around the hair, like the photo
float menu(vec2 v){return mix(.16,1.,smoothstep(.02,.13,1.-v.y));}
float words(vec2 v){vec2 a=R.x/R.y*vec2(1.,R.y/R.x);vec2 d=max(max(tb.xy-v,v-tb.zw),0.)*a;return mix(1.,smoothstep(0.,.13,length(d)),tk);}`;
// comets circling the portrait. k picks the half behind him (-1) or in front (1)
const ORBIT = `uniform float orbit,ot;
vec3 comets(vec2 p,float k){vec3 c=vec3(0.);for(int i=0;i<3;i++){float n=float(i);float an=n*1.05-1.05;
vec2 q=p-vec2(.03,.37);q=mat2(cos(an*.55),-sin(an*.55),sin(an*.55),cos(an*.55))*q;q/=vec2(.53+.04*n,.15+.025*n);
float r=length(q),a=atan(q.y,q.x);float tail=fract((ot*(.24+.03*n)+n*.37)-a/6.28318);
float d=abs(r-1.)*.2;float ha=6.28318*(ot*(.24+.03*n)+n*.37);vec2 hv=(q-vec2(cos(ha),sin(ha)))*vec2(.53+.04*n,.15+.025*n);float hr=length(hv);float w=mix(.0035,.016,tail);float f=exp(-tail*3.2);
float side=smoothstep(-.12,.12,-q.y*k);
float g=exp(-d*d/(w*w))*f*1.6+exp(-d*30.)*f*.34*smoothstep(0.,.14,tail);g*=smoothstep(0.,.012,tail);float hd=exp(-hr*hr*2600.)*2.6+exp(-hr*22.)*.55;
c+=(mix(vec3(1.,.72,.34),vec3(1.,.95,.84),f)*g+hd)*side;}return c*orbit;}`;

const BACK = HEAD + PLACE + ORBIT + `
uniform float on,bx,key,streak,flow,vel,gold,dolly,ph;uniform vec2 m;uniform vec3 A,B,card;
float beam(vec2 p,vec2 a,vec2 to,float w,out float core){vec2 d=p-a,u=normalize(to-a);float al=dot(d,u);float ac=abs(d.x*u.y-d.y*u.x);
float x=ac/(max(al,0.)*w+.012);core=exp(-x*x*3.2);return exp(-x*x*x*x)*step(0.,al)/(.32+al*al*.62);}
vec3 hero(vec2 s){
 vec2 p=loc(s);float nar=min(1.,R.x/R.y/(hs/.92)/1.3);
 vec2 q=p/dolly;
 float n1=fbm(q*.11+vec2(t*.004,-t*.007));
 float n=fbm(q*vec2(.21,.15)+vec2(n1*.30-t*.003,-t*.011+n1*.1));float w=smoothstep(.34,.70,n);
 float w2=smoothstep(.40,.72,fbm(q*vec2(.46,.30)+vec2(-n*.26,-t*.018)));
 float c0,c1,c2,c3;
 // the spotlight hangs above and to one side; changing sides it fades over, it never sweeps behind the hair
 float lf=smoothstep(-.1,-.5,bx),tl=max(bx,0.)*.25;
 float b=beam(p,vec2(.50+tl,1.52),vec2(.37,.0),.15,c0)*(1.-lf);
 float b2=beam(p,vec2(-.60,1.55),vec2(-.36,.0),.13,c3)*lf;
 float s1=beam(p,vec2(-.66,1.6),vec2(-.33,.0),.085,c1);
 float s2=beam(p,vec2(1.02,1.12),vec2(.28,.10),.075,c2);
 float dens=.30+.80*w+.55*w2*w;
 vec3 cool=vec3(.80,.88,1.),warm=vec3(1.,.74,.40);
 vec3 c=cool*(b*(.30+1.05*c0)+b2*(.30+1.05*c3))*dens*.80;
 c+=warm*(s1*(.4+c1)+s2*(.4+c2))*dens*gold*.66;
 vec2 h1=p-vec2(-.36,.36),h2=p-vec2(.50,.40);   // light behind the shoulders draws his outline
 c+=mix(cool,vec3(1.,.86,.62),.55)*(exp(-dot(h1,h1)*17.)+exp(-dot(h2,h2)*17.)*.55)*(.40+.6*w)*.62*mix(.55,1.,key);
 float fl=exp(-pow(max(p.y+.02,0.)*3.3,1.6))*(w*.55+w2*.55);
 c+=mix(cool*.32,warm*.62,.55)*fl*exp(-p.x*p.x*1.6)*.62;
 vec2 dm=s-m;c+=vec3(1.,.78,.46)*exp(-dot(dm,dm)*11.)*(.08+.75*w*w2+.25*w);
 c+=warm*.05*w*w;
 c*=mix(.72,1.,nar);c=c*c/(c+.16);
 return (c+comets(p,-1.))*on*mix(.012,1.,well(p))*mix(mix(.42,.13,pk),1.,words(v))*menu(v);}
// a bundle of light fibres that pinches in the middle and opens at the ends
vec3 rib(vec2 p,float a,float amp,float fr,float ph1,float w0,float w1,float px,vec3 col,float sd){
 float s=sin(a),co=cos(a);p=vec2(co*p.x+s*p.y,-s*p.x+co*p.y);
 float yc=amp*sin(p.x*fr+ph1+flow*.10)+amp*.35*sin(p.x*fr*2.1-flow*.07+sd);
 float op=abs(p.x-px);float w=w0+w1*op*op/(.35+op);float d=p.y-yc,u=d/w;
 float e=exp(-u*u*1.5);
 float f=nz(vec2(u*.42+sd,p.x*.045-flow*.055)).x;f=pow(f,3.5)*5.;
 float f2=nz(vec2(u*1.5+sd*2.,p.x*.06-flow*.09)).y;f2=pow(f2,6.)*11.;
 float f3=nz(vec2(u*2.7+sd,p.x*.022-flow*.10)).z;f3=pow(f3,6.)*7.;
 float pl=.55+1.5*pow(nz(vec2(sd,p.x*.09-flow*.16)).w,3.)*2.;
 float br=e*(f*.34+f2*.85+f3*.45)*pl*(.10/(w+.055))*smoothstep(.012,.07,w);
 float core=exp(-abs(d)/(.0035+w*.018))*pl*1.7*exp(-op*.55);
 float glow=exp(-abs(d)/(w*.7+.04))*.10;
 return col*(br+glow)+mix(col,vec3(1.),.62)*core+vec3(1.)*pow(br*.42,3.)*.5;}
vec3 lights(vec2 p){p.y-=.5;p/=mix(.35,1.,streak);
 float n=fbm(p*.5+vec2(-flow*.02,flow*.012));
 vec3 c=rib(p,-.52+.10*sin(ph*1.1),.13,1.7,ph*1.25,.035,.52,.15,A,.13);
 c+=rib(p,.46+.12*cos(ph*.9),.17,1.45,2.1-ph*1.1,.03,.46,-.2,B,.57)*.95;
 c+=rib(p,-.06+.2*sin(ph*.8+1.),.24,1.15,4.2+ph*1.5,.016,.17,.0,mix(A,B,.35),.83)*.7;
 c+=rib(p,.12,.31,.95,1.1-ph*.9,.008,.05,.3,vec3(1.,.80,.50),.31)*.55;
 c+=(A*exp(-dot(p-vec2(-.75,-.2),p-vec2(-.75,-.2))*2.4)+B*exp(-dot(p-vec2(.8,.22),p-vec2(.8,.22))*3.4))*(.02+.20*n);
 vec2 cd=abs(p-vec2(0.,.03))-card.xy;float ce=length(max(cd,0.))+min(max(cd.x,cd.y),0.);c+=mix(A,B,smoothstep(-.5,.5,p.x))*(exp(-abs(ce)*11.)*.55+exp(-abs(ce)*42.)*.5)*card.z;
 vec2 dm=p+vec2(0.,.5)-m;c+=mix(A,vec3(1.,.85,.6),.4)*exp(-dot(dm,dm)*9.)*.35*n;
 c=c*c*1.2/(c+.30);return c*(.95+vel*1.1);}
void main(){vec2 p=vec2((v.x-.5)*R.x/R.y,v.y);vec3 c=vec3(0.);
 if(streak<.995)c+=hero(p)*(1.-smoothstep(.35,1.,streak));
 if(streak>.003)c+=lights(p)*smoothstep(0.,.7,streak)*mix(.006,1.,words(v));
 c=1.-exp(-c*1.35);c+=dith(gl_FragCoord.xy)*.012;gl_FragColor=vec4(c,1.);}`;

// trail memory: r = hot core, g = smoke it leaves behind
const SIM = HEAD + `uniform sampler2D T;uniform vec2 a,b;uniform float s,k,fl;
void main(){vec2 as=vec2(R.x/R.y,1.);vec2 q=v*as;float e=.02;
 vec2 o=vec2(t*.05,-t*.04);float n0=nz(q*.32+o).x,nx=nz((q+vec2(e,0.))*.32+o).x,ny=nz((q+vec2(0.,e))*.32+o).x;
 float m0=nz(q*.95-o).y,mx=nz((q+vec2(e,0.))*.95-o).y,my=nz((q+vec2(0.,e))*.95-o).y;
 vec2 cu=vec2(ny-n0,-(nx-n0))/e*.0022+vec2(my-m0,-(mx-m0))/e*.0006+vec2(0.,.0007);
 vec4 c=texture2D(T,v-cu*k/as);
 c.r=c.r*pow(.925,k)-fl;c.g=c.g*pow(.974,k)-fl;
 vec2 pa=q-a*as,ba=(b-a)*as;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);float d=length(pa-ba*h);
 c.r+=s*(exp(-d*d/.000035)*.9+exp(-d*d/.0004)*.22)*mix(.7,1.,h);c.g+=s*exp(-d*d/.0011)*.20;
 gl_FragColor=vec4(clamp(c.rg,0.,1.6),0.,1.);}`;

const FRONT = HEAD + PLACE + ORBIT + `uniform sampler2D T,P0;uniform vec2 m;uniform float on,streak,scan,sx,power,key;uniform vec3 A;uniform vec4 box;
void main(){vec2 p=vec2((v.x-.5)*R.x/R.y,v.y),P=loc(p);vec3 c=vec3(0.);vec4 tr=texture2D(T,v);
 vec2 b=(v-box.xy)/box.zw;float al=texture2D(P0,vec2(b.x,1.-b.y)).a*step(0.,b.x)*step(b.x,1.)*step(0.,b.y)*step(b.y,1.)*(1.-streak)*pk;
 float wl=mix(well(P),1.,streak),wd=words(v),hide=(1.-al*.93*smoothstep(.50,.60,b.y))*wl;   // the trail passes behind his head and leaves the hair dark
 tr.rg*=hide*mix(.22,1.,wd);
 float n=fbm(p*.42+vec2(t*.012,-t*.03));
 vec3 gold=mix(vec3(1.,.70,.32),mix(A,vec3(1.,.8,.5),.25),streak*.75);
 c+=gold*tr.g*(.35+1.5*n)*mix(1.15,.8,streak)+mix(gold,vec3(1.,.97,.9),clamp(tr.r*.9,0.,1.))*tr.r*1.75;
 vec2 d=p-m;float r=length(d);c+=(gold*exp(-r*17.)*.55+vec3(1.,.95,.85)*exp(-r*r*7000.)*1.5)*power*hide*mix(.3,1.,wd);
 if(streak<.95){float o=on*(1.-smoothstep(.2,.9,streak));vec3 e=vec3(0.);
  float w=smoothstep(.36,.78,fbm(P*vec2(.22,.3)+vec2(-t*.008,-t*.012)));
  e+=mix(vec3(.62,.7,.86),vec3(1.,.78,.48),.45+.4*sin(P.x*2.))*w*exp(-pow(max(P.y,0.)*3.6,1.5))*exp(-P.x*P.x*1.2)*.17*o;
  for(int i=0;i<2;i++){float z=float(i);vec2 g=p*(9.+z*7.)+vec2(sin(t*.2+z)*.5,-t*(.22+.12*z));vec2 id=floor(g),f=fract(g)-.5;
   float h=fract(sin(dot(id+z*9.,vec2(12.98,78.23)))*43758.5);vec2 q=f-vec2(h-.5,fract(h*17.)-.5)*.7;
   float tw=.5+.5*sin(t*(1.+h*2.)+h*40.);e+=vec3(1.,.86,.62)*step(.72,h)*exp(-dot(q,q)*(420.-160.*z))*tw*.8*o*exp(-P.x*P.x*.8)*(1.-al)*wl;}
  e+=comets(P,1.)*o;
  if(scan>.002){float x=P.x-sx;float ln=exp(-abs(x)*260.)*1.6+exp(-abs(x)*34.)*.5;float bh=exp(-max(-x,0.)*5.5)*step(x,0.);
   float ed=al*(1.-al)*4.*(1.-smoothstep(.50,.60,b.y));float dt=smoothstep(.16,.04,length(fract(P*26.)-.5));
   e+=vec3(1.,.78,.42)*scan*o*(ln*(1.-.55*al)*exp(-pow(abs(P.y-.50)*2.2,4.))+bh*(1.-al)*dt*.55*wl*exp(-pow(abs(P.y-.60)*2.6,4.))+bh*ed*.5);}
  c+=e*wd*menu(v);
 }
 c=1.-exp(-c*1.2);c=max(c+dith(gl_FragCoord.xy)*.010*step(.004,c.r+c.g+c.b),0.);gl_FragColor=vec4(c,0.);}`;   // alpha 0 = pure added light

function ctx(cv, alpha) {
  const g = cv.getContext('webgl', {alpha, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'});
  if (!g) return null;
  const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const n = 256, d = new Uint8Array(n * n * 4); let s = 7;
  for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s & 255; }
  tex(g, 0, () => g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, d), g.REPEAT);
  return g;
}
function tex(g, unit, fill, wrap) {
  const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); fill();
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap); return t;
}
function prog(g, fs) {
  const p = g.createProgram();
  for (const [ty, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) {
    const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); g.attachShader(p, s);
  }
  g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); const u = {};
  for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const a = g.getActiveUniform(p, i); u[a.name] = [g.getUniformLocation(p, a.name), a.type]; }
  return o => { g.useProgram(p); for (const k in u) { const x = o[k]; if (x === undefined) continue; const [l, ty] = u[k];
    ty === g.FLOAT ? g.uniform1f(l, x) : ty === g.FLOAT_VEC2 ? g.uniform2f(l, ...x) : ty === g.FLOAT_VEC3 ? g.uniform3f(l, ...x) : ty === g.FLOAT_VEC4 ? g.uniform4f(l, ...x) : g.uniform1i(l, x); } };
}
window.Light = function (bc, fc, img) {
  let B, F, back, sim, front, hf, ok, W, H, q = 1, fbo = [], cur = 0, sw, sh, lost = false;
  const start = () => {
    B = ctx(bc, false); F = ctx(fc, true); if (!B || !F) return false;
    try { back = prog(B, BACK); sim = prog(F, SIM); front = prog(F, FRONT); } catch (e) { console.warn(e); return false; }
    hf = F.getExtension('OES_texture_half_float'); ok = hf && F.getExtension('OES_texture_half_float_linear') && F.getExtension('EXT_color_buffer_half_float');
  tex(F, 2, () => F.texImage2D(F.TEXTURE_2D, 0, F.RGBA, F.RGBA, F.UNSIGNED_BYTE, img), F.CLAMP_TO_EDGE); return true;
  };
  if (!start()) return null;
  // phones and busy computers can take the graphics away for a moment: build the light again when it comes back
  for (const c of [bc, fc]) { c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    c.addEventListener('webglcontextrestored', () => { if (B.isContextLost() || F.isContextLost()) return; fbo = []; if (start()) { lost = false; api.size(W, H); } }); }
  const api = {
    size(w, h) { W = w; H = h; const s = api.scale * q;
      bc.width = Math.round(w * s); bc.height = Math.round(h * s); fc.width = Math.round(w * s); fc.height = Math.round(h * s);
      sh = Math.min(460, Math.round(h * .5)); sw = Math.round(sh * w / h); fbo.forEach(f => { F.deleteTexture(f.t); F.deleteFramebuffer(f.f); });
      fbo = [0, 1].map(() => { const t = tex(F, 1, () => F.texImage2D(F.TEXTURE_2D, 0, F.RGBA, sw, sh, 0, F.RGBA, ok ? hf.HALF_FLOAT_OES : F.UNSIGNED_BYTE, null), F.CLAMP_TO_EDGE);
        const f = F.createFramebuffer(); F.bindFramebuffer(F.FRAMEBUFFER, f); F.framebufferTexture2D(F.FRAMEBUFFER, F.COLOR_ATTACHMENT0, F.TEXTURE_2D, t, 0); F.clearColor(0, 0, 0, 0); F.clear(F.COLOR_BUFFER_BIT); return {t, f}; }); },
    scale: 1,
    quality(x) { q = x; api.size(W, H); }, get q() { return q; },
    draw(o) {
      if (lost) return;
      const [l, b, w, h] = o.box; o.hp = [(l + w / 2 - .5) * W / H, b + h * .775]; o.hs = h;
      B.viewport(0, 0, bc.width, bc.height); back({...o, N: 0, R: [bc.width, bc.height]}); B.drawArrays(B.TRIANGLES, 0, 3);
      const s = fbo[cur], d = fbo[cur ^= 1]; F.activeTexture(F.TEXTURE1); F.bindTexture(F.TEXTURE_2D, s.t);
      F.bindFramebuffer(F.FRAMEBUFFER, d.f); F.viewport(0, 0, sw, sh); sim({t: o.t, N: 0, T: 1, R: [sw, sh], a: o.pa, b: o.pb, s: o.splat, k: o.k, fl: ok ? 0 : .003}); F.drawArrays(F.TRIANGLES, 0, 3);
      F.bindTexture(F.TEXTURE_2D, d.t); F.bindFramebuffer(F.FRAMEBUFFER, null); F.viewport(0, 0, fc.width, fc.height);
      front({...o, N: 0, T: 1, P0: 2, R: [fc.width, fc.height]}); F.drawArrays(F.TRIANGLES, 0, 3);
    }
  };
  return api;
};
})();
