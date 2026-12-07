// The lantern burning after the lamp goes over. The oil from the torn pipe catches on the lamp-room floor; then it has the room, the glazing goes, and it comes out
// through the broken panes and up over the dome into a crown of fire, under a column of oily smoke laid over by the gale (Dallin's reference: a house fire at night).
// It is all really there, in depth, so it holds from the Landing and from the gallery a few feet off:
//   the room: seen through the glazing bars, flames standing at three depths round the wrecked lamp, the far bars and the roof's ribs lit behind them;
//   the fire outside: a body of flame with thickness, walked through along every line of sight, wrapped round the dome and torn off downwind;
//   the smoke: round billows, each a ball lit from the fire's side, that pile into one another as real ones do;
//   sparks, and the glow the fire throws on the rain round it.
// Held twelve frames a second, like everything that moves here.
import * as T from 'three';
const hash = (i) => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (i, j) => hash(i * 57 + j * 131); return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v; };
const tex = (c) => { const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// the ramp of a fire: soot red at the ragged tips, red, orange, yellow, and pale yellow in the hottest roots
const RAMP = ['#5e1a0c', '#922d12', '#c4481a', '#e8731f', '#f6a12f', '#fccf55', '#fff0a6'];
// the fire on the floor that game.js paints under the creature: flat, from rising noise, each tongue its own height (never one candle flame: Dallin)
export function blaze(W, H, seed) { const c = canvas(W, H), g = c.getContext('2d'), t = tex(c), fb = (x, y) => vn(x, y) * .6 + vn(x * 2.1 + 7, y * 2.1) * .28 + vn(x * 4.3, y * 4.3 + 3) * .12;
  return { t, step(on, time, lean = 0) { g.clearRect(0, 0, W, H); for (let y = 0; y < H; y++) { const v = 1 - (y + .5) / H; for (let x = 0; x < W; x++) { const u = ((x + .5) / W - .5) * 2 - lean * v * v, wd = 1 - .62 * v, sh = 1 - Math.abs(u) / wd; if (sh <= 0) continue;
    const n = fb(u * 2.2 + seed, v * 3.2 - time * 2.6 + seed), tall = .35 + .65 * Math.pow(vn(u * 3.4 + seed * 3, time * .9 + seed), 1.5), h = on * (sh * 1.05 + (n - .5) * 1.25) - v * .78 / tall + .08;          /* many tongues side by side, each its own height, rising and falling on its own: never one candle flame (Dallin) */ if (h < .12) continue; g.fillStyle = RAMP[Math.min(6, Math.floor((h - .12) / .7 * 7))]; g.fillRect(x, y, 1, 1); } } t.needsUpdate = true; } }; }

const NOISE = /* glsl */`
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float h31(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.y*4+i.x])+.5)/16.; }
// the colors of flame, the same as the hearths': near white at the root, through yellow and orange, to soot red at the torn tips
vec3 ramp(float h){ return h>.84?vec3(1.,.95,.76):h>.70?vec3(1.,.87,.52):h>.56?vec3(.99,.74,.32):h>.43?vec3(.95,.57,.18):h>.31?vec3(.86,.41,.11):h>.21?vec3(.68,.27,.08):h>.13?vec3(.46,.16,.06):vec3(.27,.09,.05); }
// how high the fire outside stands over the lantern floor, in feet, for how far it has taken
float reach(float k){ return 10.+2.+44.*k*k; }
// how much rain and murk lies between us and it. Smoke is lost in it, dot by dot, to whatever sky is behind; fire shows through far more of it, dimmer and redder
uniform float uFog;
float murk(float l){ return 1.-exp(-pow(l*uFog,1.25)); }
`;
// Everything is measured in feet from the middle of the lantern floor: the iron base to 2.6, glazing from 2.6 to 10.6 at 7 feet out, twelve astragals, bars at 5.3 and 8, the cornice, the dome to 18.4
const FIRE_VS = /* glsl */`varying vec3 vW; varying vec2 vPz; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vPz=vec2(projectionMatrix[2][2],projectionMatrix[3][2]); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FIRE_FS = /* glsl */`
precision highp float; uniform vec3 uAt; uniform float uS,uOn,uT,uGust; uniform vec2 uWind; varying vec3 vW; varying vec2 vPz;
${NOISE}
// where a line of sight crosses a drum about the tower's axis: in, and out
vec2 drum(vec3 o, vec3 d, float R){ float A=dot(d.xz,d.xz), B=dot(o.xz,d.xz), C=dot(o.xz,o.xz)-R*R, D=B*B-A*C; if(D<0.||A<1e-6) return vec2(1e9,-1e9); D=sqrt(D); return vec2(-B-D,-B+D)/A; }
// how far out the iron and slate stand at each height: base, glazing, cornice, dome, the vent at its top
float solid(float y){ return y<2.7?7.6:y<10.5?7.:y<11.2?8.3:y<13.2?mix(8.2,7.1,(y-11.2)/2.):y<15.1?mix(7.1,4.9,(y-13.2)/1.9):y<16.3?mix(4.9,2.,(y-15.1)/1.2):y<17.8?1.:y<18.4?mix(1.,0.,(y-17.8)/.6):0.; }

// ---- the fire in the room ----
// a rank of flames standing on the floor: each tongue its own height, swaying, torn loose at the top
float tongues(vec3 p, float sd, float hgt){ float t=uT+sd; vec2 tan_=normalize(vec2(-p.z,p.x)+1e-4); p.xz+=tan_*(n2(vec2(p.y*.34-t*2.3,sd))-.5)*1.7*smoothstep(0.,6.,p.y);
  float tall=hgt*(.22+1.05*n3(vec3(p.xz*.42+sd,t*.75))*(.45+.9*n3(vec3(p.xz*1.25-sd,t*1.7))));
  vec3 q=vec3(p.x*.55,p.y*.40-t*3.1,p.z*.55)+sd; float f=n3(q)*.62+n3(q*2.2+3.)*.38;
  return 1.-p.y/max(tall,.01)+(f-.5)*1.8*smoothstep(0.,2.2,p.y); }
vec3 room(vec3 o, vec3 d, float tin, float tout){ float k=uOn, CE=10.9, te=tout; int end=0;
  if(d.y>1e-5){ float tc=(CE-o.y)/d.y; if(tc<te){ te=tc; end=1; } } else if(d.y<-1e-5){ float tf=-o.y/d.y; if(tf<te){ te=tf; end=2; } }
  vec3 e=o+d*te, c; float pa=atan(e.z,e.x)*1.9099, rr=length(e.xz), fl=.86+.28*n2(vec2(uT*2.7,3.));
  vec2 er=e.xz/max(rr,.01); float roll=end==1?n3(vec3(e.xz*.42-er*.4,uT*1.3))*.6+n3(vec3(e.xz*1.05+5.,uT*2.2))*.4:n3(vec3(e.x*.5,e.y*.17-uT*1.2,e.z*.5))*.6+n3(vec3(e.x*1.2,e.y*.4-uT*2.,e.z*1.2)+5.)*.4;          /* the room's fire rolls up the far glass, and out across the roof toward the panes */
  if(end==0){            // the far side of the lantern: the hot air of the room, brightest low down, and the far bars black against it, or lit dull red while the fire is still small
    float g=(k*1.3+.16)*fl-e.y/(4.5+11.*k)*.5+(roll-.5)*.45, fw=max(fwidth(pa),1e-4);
    bool bar=fw<.2&&(abs(fract(pa+.5)-.5)<max(.05,fw*.55)||abs(e.y-5.3)<.16||abs(e.y-8.)<.16);
    if(e.y<2.6) c=g>.5?vec3(.27,.09,.05):vec3(.12,.045,.03);          // the inside of the iron base
    else if(bar) c=g<.3?vec3(.24,.085,.045):vec3(.05,.022,.018);
    else c=g<.14?vec3(.035,.022,.022):g<.27?vec3(.10,.038,.028):g<.4?vec3(.19,.065,.038):g<.53?vec3(.33,.11,.05):g<.66?vec3(.52,.19,.065):g<.8?vec3(.72,.30,.09):g<.95?vec3(.88,.44,.13):g<1.12?vec3(.95,.57,.18):g<1.3?vec3(.99,.74,.32):vec3(1.,.87,.52); }
  else if(end==1){       // the underside of the roof: its ribs running in to the vent, sooted, lit from under; once the room is alight the flames roll across it
    float h=k*1.5-.62+(roll-.5)*1.5-rr*.02, lit=(k*1.2+.22)*fl-rr*.035+(roll-.5)*.3; bool rib=abs(fract(pa+.5)-.5)*rr<.28||abs(rr-4.6)<.18;
    c=h>.13?ramp(h*.85):rr<1.1?vec3(.03,.018,.018):rib?(lit>.3?vec3(.06,.025,.02):vec3(.19,.065,.038)):lit<.25?vec3(.07,.03,.024):lit<.4?vec3(.14,.05,.03):lit<.6?vec3(.27,.09,.05):lit<.85?vec3(.42,.15,.06):vec3(.60,.24,.08); }
  else {                 // the floor: the oil alight, spreading
    float h=.35+k+(roll-.5)*1.1-max(rr-(2.2+7.*k),0.)*.6; c=h>.13?ramp(h):vec3(.14,.05,.03); }
  // what stands in the room, from the far side to the near: flames along the far glass, the far side of the lens frame, the fire at the heart of it on the wrecked lamp, its pedestal, the near bars of the frame, flames between, flames licking the near glass
  vec2 A=drum(o,d,5.7), B=drum(o,d,3.9), G=drum(o,d,2.9), C=drum(o,d,2.1), P=drum(o,d,1.25); float hgt=3.4+17.*k; vec3 p; float h;
  #define IN(t) (t>tin&&t<te)
  #define CAGE(t) if(IN(t)){ p=o+d*t; float ca=atan(p.z,p.x)*1.2732, top=4.6+3.6*h11(floor(ca)+2.); if(p.y>3.2&&((abs(fract(ca)-.5)<.07*step(.3,h11(floor(ca)*3.7))&&p.y<top)||(abs(p.y-3.5)<.22)||(abs(p.y-7.4)<.2&&h11(floor(ca)+9.)>.45))) c=vec3(.04,.02,.018); }
  if(IN(A.y)){ p=o+d*A.y; h=tongues(p,11.,(k-.1)*17.)-.12; if(h>.13) c=ramp(.13+(h-.13)*.55); }
  if(IN(B.y)){ p=o+d*B.y; h=tongues(p,23.,hgt*.8)-.2; if(h>.13) c=ramp(.13+(h-.13)*.6); }
  CAGE(G.y)
  if(IN(C.y)){ p=o+d*C.y; h=tongues(p,5.,hgt); if(h>.13) c=ramp(.13+(h-.13)*.7); }
  if(IN(P.x)){ p=o+d*P.x; if(p.y<3.4) c=vec3(.045,.022,.018); }
  if(IN(C.x)){ p=o+d*C.x; h=tongues(p,7.,hgt)+.08; if(h>.13) c=ramp(.13+(h-.13)*.75); }
  CAGE(G.x)
  if(IN(B.x)){ p=o+d*B.x; h=tongues(p,31.,hgt*.8)-.3; if(h>.13) c=ramp(.13+(h-.13)*.7); }
  if(IN(A.x)){ p=o+d*A.x; h=tongues(p,43.,(k-.12)*17.)-.42; if(h>.13) c=ramp(.13+(h-.13)*.7); }
  return c; }

// ---- the fire outside ----
// how hot the air is at a place: nothing below the panes, a sheet standing out of each broken pane and climbing the glass, all of them running together over the cornice and round the dome,
// then one ragged body above it whose tongues each reach their own height; all of it carried downwind more the higher it goes, and eaten into by rising noise so that pieces tear off
float flame(vec3 p){ float k=uOn, y=p.y, ly=max(y-9.,0.); vec2 c=p.xz-uWind*((.3*ly+.008*ly*ly)*uGust); c+=(vec2(n2(vec2(y*.3-uT*2.1,1.)),n2(vec2(y*.3-uT*2.1,7.)))-.5)*min(ly*.3,3.); float r=length(c), d=r-solid(y);
  float pa=atan(p.z,p.x)*1.9099, pf=fract(pa), id=floor(pa), gone=clamp((k-.3)*1.55,0.,1.), open=step(h11(id*7.3+1.7),gone);
  float w=open*smoothstep(0.,.22,pf)*smoothstep(1.,.78,pf)*(.65+.35*h11(id+3.1)), up=smoothstep(10.2,14.5,y), over=smoothstep(13.,17.5,y), nn=n3(vec3(c*.5,y*.16-uT*.9));
  w=mix(w*smoothstep(6.,9.6,y),mix(mix(w,gone,.5),gone,over),up)*(.5+.95*nn); float top=reach(k), th=w*mix(1.+2.4*k,mix(2.2+5.*k,3.+6.5*k,over),up)*(1.-.5*smoothstep(18.,top,y));
  float tall=.2+.8*n3(vec3(c*.3,uT*.5+y*.02))*(.4+1.05*n3(vec3(c*.78+9.,uT*1.2-y*.05)));
  float hb=max(1.-d/max(th,.001),-1.5)-1.35*pow(clamp((y-9.)/(9.+(top-18.)*tall),0.,1.6),1.5); if(hb<-.9) return -1.;
  vec3 q=vec3(c.x*.44,y*.15,c.y*.44); q.y-=uT*1.9; float n=n3(q)*.5+n3(q*2.1+vec3(0.,-uT*1.3,7.))*.3+n3(q*4.4+vec3(3.,-uT*2.2,0.))*.2;
  float seam=1.-abs(2.*n3(vec3(c.x*.8,y*.2-uT*2.4,c.y*.8)+4.)-1.); seam*=seam; seam*=seam;          /* dark seams between the licks */
  return hb*.8+(n-.5)*(.8+.6*smoothstep(11.,34.,y))-.4*seam*seam+.03; }
#define STEPS 30
void main(){ vec3 o=(cameraPosition-uAt)/uS, d=normalize(vW-cameraPosition); float k=uOn, bj=bayer(gl_FragCoord.xy);
  vec2 cB=uWind*7.*k, tb=drum(vec3(o.x-cB.x,o.y,o.z-cB.y),d,11.5+9.*k); float YT=reach(k)+8.*k+2., ta=max(tb.x,0.), te=tb.y;
  if(abs(d.y)>1e-5){ float y0=(3.-o.y)/d.y, y1=(YT-o.y)/d.y; ta=max(ta,min(y0,y1)); te=min(te,max(y0,y1)); } else if(o.y<3.||o.y>YT) te=-1.;
  vec2 tg=drum(o,d,7.3); bool into=false; if(tg.x>0.&&tg.x<1e8){ float ey=o.y+d.y*tg.x; into=ey>2.6&&ey<10.55; if(ey>-1.&&ey<10.55) te=min(te,tg.x); }
  // walk the line of sight to the first flame, find its face exactly, then look a yard into it: thin edges are red, the thick of it yellow
  float hm=-1., tf=-1.; if(k>.3&&te>ta){ float dt=(te-ta)/float(STEPS), t=ta+(.25+.5*bj)*dt; for(int i=0;i<STEPS;i++){ vec3 p=o+d*t; if(p.y<18.4&&p.y>-1.&&length(p.xz)<solid(p.y)) break; if(flame(p)>.13){ tf=t; break; } t+=dt; }
    if(tf>=0.){ float lo=max(tf-dt,ta); for(int i=0;i<4;i++){ float m=.5*(lo+tf); if(flame(o+d*m)>.13) tf=m; else lo=m; } for(int i=0;i<4;i++){ vec3 p=o+d*(tf+float(i)*.8); if(p.y<18.4&&length(p.xz)<solid(p.y)) break; hm=max(hm,flame(p)); } } }
  vec3 c; float th;
  if(tf>=0.){ c=ramp(hm*.82); th=tf; }
  else if(into){ th=tg.x; vec3 e=o+d*th; float pa=atan(e.z,e.x)*1.9099, fw=max(fwidth(pa),1e-4);
    if(fw<.2&&(abs(fract(pa+.5)-.5)<max(.05,fw*.5)||((abs(e.y-5.3)<.16||abs(e.y-8.)<.16)&&fw<.09))) c=vec3(.035,.02,.018);          // the glazing bars on our side, black against it
    else c=room(o,d,tg.x,tg.y); }
  else discard;
  float zv=(viewMatrix*vec4(cameraPosition+d*th*uS,1.)).z; gl_FragDepth=clamp((vPz.x*zv+vPz.y)/(-zv)*.5+.5,0.,1.);
  float f=murk(th*uS); gl_FragColor=vec4(c*mix(vec3(1.),vec3(.7,.42,.28),f*f),0.); }`;          // zero alpha: already painted, so the last pass leaves these colors alone

// ---- the smoke ----
// each billow is a ball seen from wherever we stand: lumpy, ragged at the rim, lit on the side toward the fire and soot black on the other, and it has its own depth, so they bury into one another
const SMOKE_VS = /* glsl */`
attribute vec2 corner; attribute vec4 rnd; uniform vec3 uAt; uniform float uS,uOn,uT,uGust; uniform vec2 uWind; varying vec2 vC; varying vec4 vI; varying vec3 vL; varying vec3 vPz; varying float vUp;
float reach(float k){ return 10.+2.+44.*k*k; }
void main(){ float k=uOn, q=fract(uT*(.060+.035*rnd.y)+rnd.x), top=reach(k), y0=mix(10.,11.+(top-11.)*.45,rnd.z*rnd.z), a=rnd.w*6.2832, live=step(rnd.y,.3+.7*k);
  vec2 dir=vec2(cos(a),sin(a)); float ly=max(y0-9.,0.); vec3 c=vec3(dir.x,0.,dir.y)*(8.5-6.*rnd.z)*(.5+.5*k); c.y=y0; c.xz+=uWind*((.3*ly+.008*ly*ly)*uGust);
  c.y+=(16.+78.*k)*pow(q,.7); c.xz+=uWind*((22.+120.*k)*q*q*uGust)+dir*q*(5.+13.*k)+vec2(sin(uT*.7+rnd.x*40.),cos(uT*.6+rnd.w*40.))*q*5.;
  float R=(1.3+(5.+21.*k)*pow(q,.8))*(.7+.6*rnd.w)*smoothstep(0.,.05,q)*(1.-smoothstep(.86,1.,q))*live;
  vec3 F=vec3(uWind.x,0.,uWind.y)*3.*k+vec3(0.,11.+(top-11.)*.28,0.), to=F-c; float D=11.+20.*k; vI=vec4(R*uS,q,rnd.x*61.,(.25+.9*k)/(1.+dot(to,to)/(D*D)));
  vL=mat3(viewMatrix)*normalize(to); vC=corner; vUp=normalize(c*uS+uAt-cameraPosition).y; vec4 mv=viewMatrix*vec4(c*uS+uAt,1.); vPz=vec3(projectionMatrix[2][2],projectionMatrix[3][2],mv.z); mv.xy+=corner*R*uS; gl_Position=projectionMatrix*mv; }`;
const SMOKE_FS = /* glsl */`
precision highp float; uniform float uT; uniform vec3 uHor,uZen; varying vec2 vC; varying vec4 vI; varying vec3 vL; varying vec3 vPz; varying float vUp;
${NOISE}
void main(){ float sd=vI.z, t=uT*.55; vec2 u=vC*2.3+sd+vec2(0.,t); float rag=n2(u)*.6+n2(u*2.4+7.)*.4, dd=length(vC)+(rag-.5)*.55; if(dd>.98) discard;
  float z=sqrt(max(1.-dd*dd,0.)), e=.22; vec2 g=vec2(n2(u*1.3+vec2(e,0.))-n2(u*1.3-vec2(e,0.)),n2(u*1.3+vec2(0.,e))-n2(u*1.3-vec2(0.,e)));
  vec3 n=normalize(vec3(vC-g*1.9,z+.18)); float l=max(dot(n,normalize(vL)),0.)*vI.w*1.7+vI.w*.07+(rag-.5)*.05+(bayer(gl_FragCoord.xy)-.5)*.02;
  float zv=vPz.z+z*vI.x*.8, f=murk(length(vec3(vC*vI.x,zv))); gl_FragDepth=clamp((vPz.x*zv+vPz.y)/(-zv)*.5+.5,0.,1.);
  // where the fire lights it, it is the fire's own color, kept as flame is; the rest is soot and goes through the last pass like the island, sinking into the murk as the tower does
  if(l>.2){ vec3 c=l<.32?vec3(.20,.07,.045):l<.48?vec3(.31,.105,.05):l<.68?vec3(.46,.16,.06):l<.92?vec3(.62,.24,.075):vec3(.80,.36,.10); gl_FragColor=vec4(c*mix(vec3(1.),vec3(.7,.42,.28),f*f),0.); return; }
  vec3 c=l<.04?vec3(.030,.028,.030):l<.1?vec3(.062,.052,.050):vec3(.12,.075,.058);
  gl_FragColor=vec4(mix(c,mix(uHor,uZen,1.-exp(-clamp(vUp,0.,1.)*4.5)),f*.5),1.); }`;
// sparks: single hot dots; and the glow of it all on the rain and murk round the lantern, laid on what is already drawn and left to the last pass to cut into the game's colors
const SPARK_VS = /* glsl */`attribute vec3 color; uniform float uFog; varying vec3 vCol; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vCol=color*(1.-.5*(1.-exp(-pow(length(mv.xyz)*uFog,1.25)))); gl_PointSize=-mv.z<60.?2.:1.; gl_Position=projectionMatrix*mv; }`;
const SPARK_FS = /* glsl */`varying vec3 vCol; void main(){ gl_FragColor=vec4(vCol,0.); }`;
const GLOW_VS = /* glsl */`uniform vec3 uAt; uniform float uS,uOn,uFog; varying vec3 vC; void main(){ vec4 mv=viewMatrix*vec4(uAt+vec3(0.,(9.+14.*uOn*uOn)*uS,0.),1.); vC=vec3(position.xy,1.-.55*(1.-exp(-pow(length(mv.xyz)*uFog,1.25)))); mv.xy+=position.xy*(26.+64.*uOn)*uS; gl_Position=projectionMatrix*mv; }`;
const GLOW_FS = /* glsl */`uniform float uOn,uT; varying vec3 vC; void main(){ float r=length(vC.xy*vec2(1.,.8)); if(r>1.) discard; float fl=.9+.1*sin(uT*17.)+.08*sin(uT*7.3), g=pow(1.-r,2.4)*(.05+.2*uOn)*fl*vC.z; gl_FragColor=vec4(vec3(1.,.36,.10)*g,1.); }`;

let group = null, sparks = null, SH = null, stepT = 0; const SPARKS = 150, FORCE = new URLSearchParams(location.search).get('kindle');          // ?kindle=.3 holds the fire that far along, for looking at it
const U = { uAt: { value: new T.Vector3() }, uS: { value: 1 }, uOn: { value: 0 }, uT: { value: 0 }, uGust: { value: 1 }, uWind: { value: new T.Vector2(1, .3) }, uFog: { value: 0 }, uHor: { value: new T.Vector3() }, uZen: { value: new T.Vector3() } };
function build(scene) { group = new T.Group(); scene.add(group); scene.traverse((o) => { if (!SH && o.material?.uniforms?.uFog) SH = o.material.uniforms; }); if (SH) { U.uFog = SH.uFog; U.uHor = SH.uHor ?? U.uHor; U.uZen = SH.uZen ?? U.uZen; }          // the same murk the island is drawn through
  const free = (o, order) => { o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
  // the smoke
  { const n = 110, corner = new Float32Array(n * 8), rnd = new Float32Array(n * 16), idx = []; for (let i = 0; i < n; i++) { [-1, -1, 1, -1, 1, 1, -1, 1].forEach((v, j) => { corner[i * 8 + j] = v; }); for (let j = 0; j < 4; j++) rnd.set([hash(i * 3.7 + 1), (i + .5) / n, hash(i * 9.1 + 5), hash(i * 5.3 + 2)], i * 16 + j * 4); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('corner', new T.BufferAttribute(corner, 2)); g.setAttribute('rnd', new T.BufferAttribute(rnd, 4)); g.setIndex(idx);
    free(new T.Mesh(g, new T.ShaderMaterial({ vertexShader: SMOKE_VS, fragmentShader: SMOKE_FS, uniforms: U })), 0); }
  // the fire: a block of air round the lantern and over it, and whatever burns inside is found along each line of sight
  free(new T.Mesh(new T.BoxGeometry(110, 84, 110).translate(0, 39, 0), new T.ShaderMaterial({ vertexShader: FIRE_VS, fragmentShader: FIRE_FS, uniforms: U, side: T.BackSide })), 4);
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(SPARKS * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(SPARKS * 3), 3)); sparks = free(new T.Points(g, new T.ShaderMaterial({ vertexShader: SPARK_VS, fragmentShader: SPARK_FS, uniforms: U })), 5); }
  free(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })), 6); }
const EMBER = [[1, .87, .52], [.99, .74, .32], [.95, .57, .18], [.86, .41, .11], [.46, .16, .06]];
// on: how far it has taken, 0 to 1. at: the lantern's floor, in the world. wind: which way the smoke goes
export function tick(scene, t, on, at, scale = 1, wind = new T.Vector3(1, 0, .3)) {
  if (on && FORCE !== null) on = +FORCE; if (!on) { if (group) group.visible = false; return; } if (!group) build(scene); group.visible = true; group.position.copy(at); group.scale.setScalar(scale);
  U.uAt.value.copy(at); U.uS.value = scale; U.uOn.value = on; U.uWind.value.set(wind.x, wind.z);
  if (t < stepT && t > stepT - 1) return; stepT = t + 1 / 12; const tt = Math.floor(t * 12) / 12, gust = 1 + .28 * Math.sin(tt * .83) + .17 * Math.sin(tt * 2.1 + 1); U.uT.value = tt % 3600; U.uGust.value = gust;
  // sparks go up in the draught in bursts, slow, and are carried off downwind, whirling, cooling from yellow to red
  const p = sparks.geometry.attributes.position, c = sparks.geometry.attributes.color, top = 12 + 44 * on * on, burst = .35 + .65 * vn(tt * .45, 3);
  for (let i = 0; i < SPARKS; i++) { const h0 = hash(i * 3.1), h1 = hash(i * 7.7), h2 = hash(i * 1.3), ph = tt * (.2 + .22 * h2) + h0, q = ph % 1, run = Math.floor(ph), h3 = hash(i + run * 13.7), a = h3 * 6.2832;
    if (on < .3 || h1 > (on - .25) * 1.3 * burst || hash(i * 2.3 + tt * 5) < .12) { p.setXYZ(i, 0, -1e5, 0); continue; }
    const y0 = 11 + (top - 11) * (.15 + .5 * h3), up = (16 + 60 * h2 * on) * (1 - Math.exp(-2.6 * q)), dn = (12 + 95 * h1) * q * q * gust, sw = (1 + 5 * q) * (.5 + h2);
    p.setXYZ(i, Math.cos(a) * 4.5 * h2 + wind.x * dn + Math.sin(tt * 2.2 + i) * sw, y0 + up - 26 * q * q * h3, Math.sin(a) * 4.5 * h2 + wind.z * dn + Math.cos(tt * 1.7 + i * 2) * sw); const e = EMBER[Math.min(4, Math.floor(q * 5.2 + h3 * .8))]; c.setXYZ(i, e[0], e[1], e[2]); }
  p.needsUpdate = c.needsUpdate = true;
}
