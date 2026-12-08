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
// tick() is handed a point 67 feet up the tower; the lamp-room floor itself is at 65 feet 4 inches, this far below it
const float LIFT=1.667;
// the fire's glow on the rain and murk, by how far off its heart a thing is seen (0 at the heart, 1 at the rim)
vec3 halo(float r, float k, float t){ return vec3(1.,.36,.10)*((pow(max(1.-r,0.),2.4)*(.06+.22*k)+pow(max(1.-r*2.,0.),2.)*.5*sqrt(k))*(.9+.1*sin(t*17.)+.08*sin(t*7.3))); }
float murk(float l){ return 1.-exp(-pow(l*uFog,1.25)); }
`;
// Everything is measured in feet from the middle of the lantern floor: the iron base to 2.6, glazing from 2.6 to 10.6 at 7 feet out, twelve astragals, bars at 5.3 and 8, the cornice, the dome to 18.4
const FIRE_VS = /* glsl */`varying vec3 vW; varying vec2 vPz; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vPz=vec2(projectionMatrix[2][2],projectionMatrix[3][2]); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FIRE_FS = /* glsl */`
precision highp float; uniform vec3 uAt; uniform float uS,uOn,uT,uGust,uGlass; uniform vec2 uWind; uniform vec4 uBody; varying vec3 vW; varying vec2 vPz;
${NOISE}
// where a line of sight crosses a drum about the tower's axis: in, and out
vec2 drum(vec3 o, vec3 d, float R){ float A=dot(d.xz,d.xz), B=dot(o.xz,d.xz), C=dot(o.xz,o.xz)-R*R, D=B*B-A*C; if(D<0.||A<1e-6) return vec2(1e9,-1e9); D=sqrt(D); return vec2(-B-D,-B+D)/A; }
// how far out the iron and slate stand at each height: base, glazing, cornice, dome, the vent at its top
float solid(float y){ return y<2.7?7.6:y<10.5?7.:y<11.2?8.3:y<13.2?mix(8.2,7.1,(y-11.2)/2.):y<15.1?mix(7.1,4.9,(y-13.2)/1.9):y<16.3?mix(4.9,2.,(y-15.1)/1.2):y<17.8?1.:y<18.4?mix(1.,0.,(y-17.8)/.6):0.; }

// ---- the fire in the room ----
// a rank of flames standing on the floor: each tongue its own height, swaying, torn loose at the top
float tongues(vec3 p, float sd, float hgt){ float t=uT+sd; vec2 tan_=normalize(vec2(-p.z,p.x)+1e-4); p.xz+=tan_*(n2(vec2(p.y*.34-t*2.3,sd))-.5)*1.7*smoothstep(0.,6.,p.y);
  float tall=hgt*(.22+1.05*n3(vec3(p.xz*.42+sd,t*.75))*(.45+.9*n3(vec3(p.xz*1.25-sd,t*1.7))));
  vec3 q=vec3(p.x*.6,p.y*.26-t*2.6,p.z*.6)+sd; q.xz+=(n3(q*.6+5.)-.5)*.9; float f=n3(q)*.5+n3(q*2.2+3.)*.3+n3(q*4.7+vec3(0.,-t*1.5,1.))*.2;
  return 1.-p.y/max(tall,.01)+(f-.5)*1.8*smoothstep(0.,2.2,p.y); }
// td comes back as how far along the line of sight the thing shown is (so whatever really stands in the room, nearer than that, hides it), or -1 where the far panes show only the night
vec3 room(vec3 o, vec3 d, float tin, float tout, out float td){ float k=uOn, CE=10.5, te=tout; int end=0;
  if(d.y>1e-5){ float tc=(CE-o.y)/d.y; if(tc<te){ te=tc; end=1; } } else if(d.y<-1e-5){ float tf=-o.y/d.y; if(tf<te){ te=tf; end=2; } }
  vec3 e=o+d*te, c; td=te; float pa=atan(e.z,e.x)*1.9099, rr=length(e.xz), fl=.86+.28*n2(vec2(uT*2.7,3.));
  vec2 er=e.xz/max(rr,.01); float f1=fract(uT*.5), f2=fract(uT*.5+.5), roll; if(end==1){ vec2 a1=e.xz-er*f1*5., a2=e.xz-er*f2*5.+9.; roll=mix(n3(vec3(a1*.5,1.))*.55+n3(vec3(a1*1.3,4.))*.28+n3(vec3(a1*2.9,7.))*.17,n3(vec3(a2*.5,1.))*.55+n3(vec3(a2*1.3,4.))*.28+n3(vec3(a2*2.9,7.))*.17,abs(2.*f1-1.)); }
  else { vec3 a=vec3(e.x*.55,e.y*.13-uT*1.3,e.z*.55); a.xz+=(n3(a*.6+2.)-.5)*1.1; roll=n3(a)*.5+n3(a*2.2+5.)*.3+n3(a*4.8+vec3(0.,-uT*1.1,3.))*.2; }          /* the room's fire rolls up the far glass, and out across the roof toward the panes */
  if(end==0){            // the far side of the lantern: the hot air of the room, brightest low down, and the far bars black against it, or lit dull red while the fire is still small
    float g=(k*1.3+.16)*fl-e.y/(4.5+11.*k)*.5+(roll-.5)*.45, fw=max(fwidth(pa),1e-4);
    bool bar=fw<.2&&(abs(fract(pa+.5)-.5)<max(.05,fw*.55)||abs(e.y-5.3)<.16||abs(e.y-8.)<.16);
    if(e.y<2.6) c=g>.5?vec3(.27,.09,.05):vec3(.12,.045,.03);          // the inside of the iron base
    else if(bar) c=g<.3?vec3(.24,.085,.045):vec3(.05,.022,.018);
    else if(g<.27*(1.-smoothstep(.22,.42,k))) td=-1.;          // no fire behind this pane yet: the real night, and the real far bars, show through
    else c=g<.14?vec3(.05,.026,.024):g<.27?vec3(.10,.038,.028):g<.4?vec3(.19,.065,.038):g<.53?vec3(.33,.11,.05):g<.66?vec3(.52,.19,.065):g<.8?vec3(.72,.30,.09):g<.95?vec3(.88,.44,.13):g<1.12?vec3(.95,.57,.18):g<1.3?vec3(.99,.74,.32):vec3(1.,.87,.52); }
  else if(end==1){       // the underside of the roof: its ribs running in to the vent, sooted, lit from under; once the room is alight the flames roll across it
    float h=k*1.5-.62+(roll-.5)*1.5-rr*.02, lit=(k*1.2+.22)*fl-rr*.035+(roll-.5)*.3; bool rib=abs(fract(pa+.5)-.5)*rr<.28||abs(rr-4.6)<.18;
    c=h>.13?ramp(h*.85):rr<1.1?vec3(.03,.018,.018):rib?(lit>.3?vec3(.06,.025,.02):vec3(.19,.065,.038)):lit<.25?vec3(.07,.03,.024):lit<.4?vec3(.14,.05,.03):lit<.6?vec3(.27,.09,.05):lit<.85?vec3(.42,.15,.06):vec3(.60,.24,.08); }
  else {                 // the floor: the oil alight, spreading
    float h=.35+k+(roll-.5)*1.1-max(rr-(2.2+7.*k),0.)*.6; c=h>.13?ramp(h):vec3(.14,.05,.03); }
  // what stands in the room, from the far side to the near: flames along the far glass, the far side of the lens frame, the fire at the heart of it on the wrecked lamp, its pedestal, the near bars of the frame, flames between, flames licking the near glass
  vec2 A=drum(o,d,5.7), B=drum(o,d,3.9), G=drum(o,d,2.9), C=drum(o,d,2.1), P=drum(o,d,1.25); float hgt=3.4+17.*k; vec3 p; float h;
  // a body standing in the room (uBody: where, in x and z, and how wide; 9 feet tall): the fire at the heart of the room and the wrecked frame are never drawn across it, only the flames licking the glass on our side
  vec2 bt=drum(vec3(o.x-uBody.x,o.y,o.z-uBody.y),d,uBody.z); float by=o.y+d.y*bt.x, clear=uBody.w>.5&&bt.x<bt.y&&bt.y>tin&&by<9.5&&o.y+d.y*bt.y>-.5?bt.y:-1.;
  #define IN(t) (t>tin&&t<te)
  #define MID(t) (IN(t)&&t>clear)
  #define CAGE(t) if(MID(t)){ p=o+d*t; float ca=atan(p.z,p.x)*1.2732, top=4.6+3.6*h11(floor(ca)+2.); if(p.y>3.2&&((abs(fract(ca)-.5)<.07*step(.3,h11(floor(ca)*3.7))&&p.y<top)||(abs(p.y-3.5)<.22)||(abs(p.y-7.4)<.2&&h11(floor(ca)+9.)>.45))) { c=vec3(.04,.02,.018); td=t; } }
  if(IN(A.y)){ p=o+d*A.y; h=tongues(p,11.,(k-.1)*17.)-.12; if(h>.13){ c=ramp(.13+(h-.13)*.55); td=A.y; } }
  if(MID(B.y)){ p=o+d*B.y; h=tongues(p,23.,hgt*.8)-.2; if(h>.13){ c=ramp(.13+(h-.13)*.6); td=B.y; } }
  CAGE(G.y)
  if(MID(C.y)){ p=o+d*C.y; h=tongues(p,5.,hgt); if(h>.13){ c=ramp(.13+(h-.13)*.7); td=C.y; } }
  if(MID(P.x)){ p=o+d*P.x; if(p.y<3.4){ c=vec3(.045,.022,.018); td=P.x; } }
  if(MID(C.x)){ p=o+d*C.x; h=tongues(p,7.,hgt)+.08; if(h>.13){ c=ramp(.13+(h-.13)*.75); td=C.x; } }
  CAGE(G.x)
  if(MID(B.x)){ p=o+d*B.x; h=tongues(p,31.,hgt*.8)-.3; if(h>.13){ c=ramp(.13+(h-.13)*.7); td=B.x; } }
  if(IN(A.x)){ p=o+d*A.x; h=tongues(p,43.,(k-.12)*17.)-.42; if(h>.13){ c=ramp(.13+(h-.13)*.7); td=A.x; } }
  return c; }

// ---- the fire outside ----
// how hot the air is at a place: nothing below the panes, a sheet standing out of each broken pane and climbing the glass, all of them running together over the cornice and round the dome,
// then one ragged body above it whose tongues each reach their own height; all of it carried downwind more the higher it goes, and eaten into by rising noise so that pieces tear off
float flame(vec3 p){ float k=uOn, y=p.y, ly=max(y-9.,0.); vec2 c=p.xz-uWind*((.3*ly+.008*ly*ly)*uGust); c+=(vec2(n2(vec2(y*.3-uT*2.1,1.)),n2(vec2(y*.3-uT*2.1,7.)))-.5)*min(ly*.3,3.); float r=length(c), d=r-solid(y);
  float pa=atan(p.z,p.x)*1.9099, pf=fract(pa), id=floor(pa), gone=clamp((k-.3)*1.55,0.,1.), open=step(h11(id*7.3+1.7),gone);
  float w=open*smoothstep(0.,.22,pf)*smoothstep(1.,.78,pf)*(.65+.35*h11(id+3.1)), up=smoothstep(10.2,14.5,y), over=smoothstep(13.,17.5,y), nn=n3(vec3(c*.5,y*.16-uT*.9));
  w=mix(w*smoothstep(6.,9.6,y),mix(mix(w,gone,.5),gone,over),up)*(.5+.95*nn); float top=reach(k), burst=n3(vec3(c*.11,uT*.4)), th=w*mix(1.+2.4*k,mix(2.2+5.*k,3.+6.5*k,over),up)*(1.-.5*smoothstep(18.,top,y))*(1.+1.5*burst*burst*burst*k);          /* now and again a roll of flame bursts out far past the cornice, against the wind, and is snatched back */
  float tall=.2+.8*n3(vec3(c*.3,uT*.5+y*.02))*(.4+1.05*n3(vec3(c*.78+9.,uT*1.2-y*.05)));
  float hb=max(1.-d/max(th,.001),-1.5)-1.35*pow(clamp((y-9.)/(9.+(top-18.)*tall),0.,1.6),1.5); if(hb<-.9) return -1.;
  // the flame's grain runs upward: noise stretched four to one along the draught and carried up it, pushed sideways by slower eddies; filaments where it folds; the thick of the fire holds its shape and its edges are torn
  vec3 q=vec3(c.x*.46,y*.115,c.y*.46); q.y-=uT*1.75; q.xz+=(vec2(n3(q*.55+vec3(0.,0.,3.)),n3(q*.55+vec3(7.,0.,0.)))-.5)*1.5;
  float n=n3(q)*.42+n3(q*2.1+vec3(0.,-uT*1.2,7.))*.26+n3(q*4.6+vec3(3.,-uT*2.3,0.))*.18+n3(q*9.5+vec3(1.,-uT*3.6,5.))*.14, lick=1.-abs(2.*n3(q*1.35+vec3(4.,-uT*.8,2.))-1.);
  float edge=1.-clamp(hb,0.,1.); return hb*.78+(n-.5)*(.75+.9*edge+.5*smoothstep(11.,34.,y))+(lick*lick-.35)*.42*(.4+edge)+.02; }
#define STEPS 30
void main(){ vec3 o=(cameraPosition-uAt)/uS+vec3(0.,LIFT,0.), d=normalize(vW-cameraPosition); float k=uOn, bj=bayer(gl_FragCoord.xy);
  vec2 cB=uWind*7.*k, tb=drum(vec3(o.x-cB.x,o.y,o.z-cB.y),d,11.5+9.*k); float YT=reach(k)+8.*k+2., ta=max(tb.x,0.), te=tb.y;
  if(abs(d.y)>1e-5){ float y0=(3.-o.y)/d.y, y1=(YT-o.y)/d.y; ta=max(ta,min(y0,y1)); te=min(te,max(y0,y1)); } else if(o.y<3.||o.y>YT) te=-1.;
  vec2 tg=drum(o,d,7.3); bool into=false; if(tg.x>0.&&tg.x<1e8){ float ey=o.y+d.y*tg.x; into=ey>2.6&&ey<10.55; if(ey>-1.&&ey<10.55) te=min(te,tg.x); }
  // walk the line of sight to the first flame, find its face exactly, then look a yard into it: thin edges are red, the thick of it yellow
  float hm=-1., tf=-1.; if(k>.3&&te>ta){ float dt=(te-ta)/float(STEPS), t=ta+(.25+.5*bj)*dt; for(int i=0;i<STEPS;i++){ vec3 p=o+d*t; if(p.y<18.4&&p.y>-1.&&length(p.xz)<solid(p.y)) break; if(flame(p)>.13){ tf=t; break; } t+=dt; }
    if(tf>=0.){ float lo=max(tf-dt,ta); for(int i=0;i<4;i++){ float m=.5*(lo+tf); if(flame(o+d*m)>.13) tf=m; else lo=m; } for(int i=0;i<4;i++){ vec3 p=o+d*(tf+float(i)*.8); if(p.y<18.4&&length(p.xz)<solid(p.y)) break; hm=max(hm,flame(p)); } } }
  vec3 c; float th;
  if(tf>=0.){ c=ramp(pow(max(hm,0.),1.3)*.86); th=tf; }
  else if(into){ th=tg.x; vec3 e=o+d*th; float pa=atan(e.z,e.x)*1.9099, fw=max(fwidth(pa),1e-4);
    if(fw<.2&&(abs(fract(pa+.5)-.5)<max(.05,fw*.5)||((abs(e.y-5.3)<.16||abs(e.y-8.)<.16)&&fw<.09))) c=vec3(.035,.02,.018);          // the glazing bars on our side, black against it
    else { float pf=fract(pa), id=floor(pa), open=step(h11(id*7.3+1.7),clamp((k-.3)*1.55,0.,1.)), row=e.y<5.3?0.:e.y<8.?1.:2., y0=row<.5?2.6:row<1.5?5.3:8., y1=row<.5?5.3:row<1.5?8.:10.6;
      float de=min(min(pf,1.-pf)*3.67,min(e.y-y0,y1-e.y)), along=(min(pf,1.-pf)*3.67<min(e.y-y0,y1-e.y)?e.y:pf*3.67)*2.3+id*5.+row*3.;
      float tooth=max(n2(vec2(along,id+row*7.))-.45,0.)*2.4*(1.3-.6*k)*step(.35,h21(vec2(id,row))), sm=n3(e*1.3+id)+(e.y-y1)*.22;
      if(open>.5&&de<tooth*.55) c=de>tooth*.55-.07&&fw<.03?vec3(.46,.16,.06):vec3(.04,.042,.046);          // teeth of glass still standing in the frame, their broken edges catching the fire
      else if(open<.5&&sm>.72-.3*k) c=sm>.84-.3*k?vec3(.03,.02,.02):vec3(.085,.035,.028);          // a pane not yet gone, sooting over from the top
      else { float td; c=room(o,d,tg.x,tg.y,td); if(td<0.) discard; if(uGlass<.5) th=td; } } }          /* with the lantern's glass put away, each thing in the room is as far off as it really is, and a body standing in there is in front of what is behind it */
  else discard;
  float zv=(viewMatrix*vec4(cameraPosition+d*th*uS,1.)).z; gl_FragDepth=clamp((vPz.x*zv+vPz.y)/(-zv)*.5+.5,0.,1.);
  float f=murk(th*uS); gl_FragColor=vec4(c*mix(vec3(1.),vec3(.7,.42,.28),f*f),0.); }`;          // zero alpha: already painted, so the last pass leaves these colors alone

// ---- the smoke ----
// each billow is a ball seen from wherever we stand: lumpy, ragged at the rim, lit on the side toward the fire and soot black on the other, and it has its own depth, so they bury into one another
const SMOKE_VS = /* glsl */`
attribute vec2 corner; attribute vec4 rnd; uniform vec3 uAt; uniform float uS,uOn,uT,uGust; uniform vec2 uWind; varying vec2 vC; varying vec4 vI; varying vec3 vL; varying vec3 vPz; varying float vUp; varying vec3 vV, vG;
float reach(float k){ return 10.+2.+44.*k*k; }
void main(){ float k=uOn, q=fract(uT*(.060+.035*rnd.y)+rnd.x), top=reach(k), y0=mix(10.,11.+(top-11.)*.45,rnd.z*rnd.z), a=rnd.w*6.2832, live=step(rnd.y,.3+.7*k);
  vec2 dir=vec2(cos(a),sin(a)); float ly=max(y0-9.,0.); vec3 c=vec3(dir.x,0.,dir.y)*(8.5-6.*rnd.z)*(.5+.5*k); c.y=y0; c.xz+=uWind*((.3*ly+.008*ly*ly)*uGust);
  c.y+=(16.+78.*k)*pow(q,.7); c.xz+=uWind*((22.+120.*k)*q*q*uGust)+dir*q*(8.+24.*k)*(.4+rnd.z)+vec2(sin(uT*.7+rnd.x*40.),cos(uT*.6+rnd.w*40.))*q*7.;
  float R=(1.3+(5.+21.*k)*pow(q,.8))*(.7+.6*rnd.w)*smoothstep(0.,.05,q)*(1.-smoothstep(.86,1.,q))*live;
  vec3 F=vec3(uWind.x,0.,uWind.y)*3.*k+vec3(0.,11.+(top-11.)*.28,0.), to=F-c; float D=13.+22.*k; vI=vec4(R*uS,q,rnd.x*61.,(.25+.9*k)/(1.+dot(to,to)/(D*D)));
  vL=mat3(viewMatrix)*normalize(to); vC=corner; c.y-=1.667; vUp=normalize(c*uS+uAt-cameraPosition).y; vec4 mv=viewMatrix*vec4(c*uS+uAt,1.); vPz=vec3(projectionMatrix[2][2],projectionMatrix[3][2],mv.z); vV=mv.xyz; vG=(viewMatrix*vec4(uAt+vec3(0.,(9.-1.667+14.*k*k)*uS,0.),1.)).xyz; mv.xy+=corner*R*uS; gl_Position=projectionMatrix*mv; }`;
const SMOKE_FS = /* glsl */`
precision highp float; uniform float uT,uOn,uS; uniform vec3 uHor,uZen; varying vec2 vC; varying vec4 vI; varying vec3 vL; varying vec3 vPz; varying float vUp; varying vec3 vV, vG;
${NOISE}
void main(){ float sd=vI.z, t=uT*.55; vec2 u=vC*2.3+sd+vec2(0.,t); float rag=n2(u)*.45+n2(u*2.4+7.)*.32+n2(u*5.5+3.)*.23, dd=length(vC)+(rag-.5)*.8; if(dd>.98) discard;
  float z=sqrt(max(1.-dd*dd,0.)), e=.22; vec2 g=vec2(n2(u*1.3+vec2(e,0.))-n2(u*1.3-vec2(e,0.)),n2(u*1.3+vec2(0.,e))-n2(u*1.3-vec2(0.,e)));
  vec3 n=normalize(vec3(vC-g*1.9,z+.18)); float l=max(dot(n,normalize(vL)),0.)*vI.w*1.7+vI.w*.07+(rag-.5)*.05+(bayer(gl_FragCoord.xy)-.5)*.02;
  float zv=vPz.z+z*vI.x*.8, f=murk(length(vec3(vC*vI.x,zv))); gl_FragDepth=clamp((vPz.x*zv+vPz.y)/(-zv)*.5+.5,0.,1.);
  // where the fire lights it, it is the fire's own color, kept as flame is; the rest is soot and goes through the last pass like the island, sinking into the murk as the tower does
  if(l>.2){ vec3 c=l<.32?vec3(.20,.07,.045):l<.48?vec3(.31,.105,.05):l<.68?vec3(.46,.16,.06):l<.92?vec3(.62,.24,.075):vec3(.80,.36,.10); gl_FragColor=vec4(c*mix(vec3(1.),vec3(.7,.42,.28),f*f),0.); return; }
  float s2=l*4.+(n.y*.5+.5)*.35+(rag-.5)*.5; vec3 c=s2<.3?vec3(.026,.020,.019):s2<.5?vec3(.050,.038,.034):s2<.8?vec3(.082,.058,.048):vec3(.125,.075,.055);          // oily black, a shade paler on its upper lumps
  vec2 at=(vV.xy+vC*vI.x)*(vG.z/zv)-vG.xy; float hr=length(at/((26.+64.*uOn)*uS)*vec2(1.,.8));          // it hangs in the same lit haze as the sky behind it, so far up it is lost in it and not a dark disc against it
  gl_FragColor=vec4(mix(c,mix(uHor,uZen,1.-exp(-clamp(vUp,0.,1.)*4.5)),f*.5)+halo(hr,uOn,uT)*(1.-.55*f)*(zv<vG.z?1.:.5),1.); }`;
// sparks: single hot dots; and the glow of it all on the rain and murk round the lantern, laid on what is already drawn and left to the last pass to cut into the game's colors
const SPARK_VS = /* glsl */`attribute vec3 color; uniform float uFog; varying vec3 vCol; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vCol=color*(1.-.5*(1.-exp(-pow(length(mv.xyz)*uFog,1.25)))); gl_PointSize=-mv.z<60.?2.:1.; gl_Position=projectionMatrix*mv; }`;
const SPARK_FS = /* glsl */`varying vec3 vCol; void main(){ gl_FragColor=vec4(vCol,0.); }`;
const GLOW_VS = /* glsl */`uniform vec3 uAt; uniform float uS,uOn; varying vec3 vC; uniform float uFog; void main(){ vec4 mv=viewMatrix*vec4(uAt+vec3(0.,(9.-1.667+14.*uOn*uOn)*uS,0.),1.); vC=vec3(position.xy,1.-.55*(1.-exp(-pow(length(mv.xyz)*uFog,1.25)))); mv.xy+=position.xy*(26.+64.*uOn)*uS; gl_Position=projectionMatrix*mv; }`;
const GLOW_FS = /* glsl */`uniform float uOn,uT; varying vec3 vC;
${NOISE}
void main(){ float r=length(vC.xy*vec2(1.,.8)); if(r>1.) discard; gl_FragColor=vec4(halo(r,uOn,uT)*vC.z,1.); }`;

let group = null, sparks = null, SH = null, stepT = 0, pane = null; const SPARKS = 150, FALL = 70, FORCE = new URLSearchParams(location.search).get('kindle');          // ?kindle=.3 holds the fire that far along, for looking at it
const U = { uAt: { value: new T.Vector3() }, uS: { value: 1 }, uOn: { value: 0 }, uT: { value: 0 }, uGust: { value: 1 }, uWind: { value: new T.Vector2(1, .3) }, uGlass: { value: 1 }, uBody: { value: new T.Vector4(0, 0, 2.5, 0) }, uFog: { value: 0 }, uHor: { value: new T.Vector3() }, uZen: { value: new T.Vector3() } };
function build(scene) { group = new T.Group(); scene.add(group); scene.traverse((o) => { if (!SH && o.material?.uniforms?.uFog) SH = o.material.uniforms; }); scene.traverse((o) => { const g = o.geometry?.parameters; if (!pane && o.material?.defines?.GLASS && g?.radiusTop === 7 && g?.height === 8) pane = o; });          /* the lantern's own glass: while it is drawn, the room has to be painted on it; once it is hidden, the room is drawn in depth */
  if (SH) { U.uFog = SH.uFog; U.uHor = SH.uHor ?? U.uHor; U.uZen = SH.uZen ?? U.uZen; }          // the same murk the island is drawn through
  const free = (o, order) => { o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
  // the smoke
  { const n = 110, corner = new Float32Array(n * 8), rnd = new Float32Array(n * 16), idx = []; for (let i = 0; i < n; i++) { [-1, -1, 1, -1, 1, 1, -1, 1].forEach((v, j) => { corner[i * 8 + j] = v; }); for (let j = 0; j < 4; j++) rnd.set([hash(i * 3.7 + 1), (i + .5) / n, hash(i * 9.1 + 5), hash(i * 5.3 + 2)], i * 16 + j * 4); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('corner', new T.BufferAttribute(corner, 2)); g.setAttribute('rnd', new T.BufferAttribute(rnd, 4)); g.setIndex(idx);
    free(new T.Mesh(g, new T.ShaderMaterial({ vertexShader: SMOKE_VS, fragmentShader: SMOKE_FS, uniforms: U })), 0); }
  // the fire: a block of air round the lantern and over it, and whatever burns inside is found along each line of sight
  free(new T.Mesh(new T.BoxGeometry(110, 84, 110).translate(0, 39, 0), new T.ShaderMaterial({ vertexShader: FIRE_VS, fragmentShader: FIRE_FS, uniforms: U, side: T.BackSide, transparent: true, blending: T.NoBlending })), 1.8);          /* after the sea and before the rain. Each dot is tested, and written, at the true depth of the thing it shows: so the tower, the bars and a body in the room hide what is behind them, and the rain that falls beyond a flame, or inside the lantern, is not drawn across it */
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array((SPARKS + FALL) * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array((SPARKS + FALL) * 3), 3)); sparks = free(new T.Points(g, new T.ShaderMaterial({ vertexShader: SPARK_VS, fragmentShader: SPARK_FS, uniforms: U, depthWrite: false })), 5); sparks.position.y = -1.667; }
  free(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })), 6); }
const EMBER = [[1, .87, .52], [.99, .74, .32], [.95, .57, .18], [.86, .41, .11], [.46, .16, .06]];
// on: how far it has taken, 0 to 1. at: the lantern's floor, in the world. wind: which way the smoke goes
// ---- burning oil run down a flight of steps (the lantern thrown down the cave stair) ----
// Low flames standing in the oil on each tread, the fire running from the first tread to the last as `on` goes 0 to 1 and then standing taller; each tread has three sheets at different depths that turn to face you.
const SPILL_VS = /* glsl */`
attribute vec2 corner; attribute vec4 rnd; uniform float uT,uOn,uWide,uCount; varying vec2 vUv; varying vec3 vK;
void main(){ float lit=clamp(uOn*(uCount+3.)-rnd.x,0.,1.), grow=.45+.55*clamp(uOn*(uCount+3.)-rnd.x-1.,0.,1.)*clamp(uOn*1.6,0.,1.), big=rnd.x<.5?1.35:1.;          /* where it burst is the biggest of it */
  float w=uWide*(.55+.45*rnd.z)*big*lit, h=(1.+1.9*rnd.w)*big*grow*lit; vec4 mv=modelViewMatrix*vec4(position,1.); vec3 up=normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.));
  mv.xyz+=vec3(corner.x*w*.5,0.,0.)+up*(corner.y*h-.04); vUv=vec2(corner.x,corner.y); vK=vec3(rnd.y*37.,lit,h); gl_Position=projectionMatrix*mv; }`;
const SPILL_FS = /* glsl */`
precision highp float; uniform float uT; varying vec2 vUv; varying vec3 vK;
${NOISE}
void main(){ float sd=vK.x, t=uT+sd, y=vUv.y, x=vUv.x; x+=(n2(vec2(y*2.2-t*1.9,sd))-.5)*.7*y;
  float pk=n2(vec2(x*3.1+sd,t*.8)), pk2=n2(vec2(x*7.5-sd,t*1.9)), tall=(.12+1.1*pk*pk*(.4+.9*pk2))*(1.-pow(min(abs(x),1.),3.));
  float ed=(n2(vec2(x*2.2+sd,y*1.6-t*1.3))-.5)*.8, q=n2(vec2(x*5.+sd+ed,y*2.4-t*2.7))*.6+n2(vec2(x*11.+ed,y*5.-t*4.1))*.4, lick=1.-abs(2.*n2(vec2(x*6.-sd+ed*1.5,y*2.7-t*2.1))-1.);
  float heat=1.-y/max(tall,.001)+((q-.5)*1.8+(lick*lick-.35)*.45)*smoothstep(0.,.3,y); heat*=smoothstep(1.,.6,abs(x));
  heat=max(heat,(1.-y*vK.z/.16)*smoothstep(1.,.75,abs(x))*(.55+.5*n2(vec2(x*9.+sd,t*1.5))));          // the oil itself, alight, in a low bright line along the tread
  heat+=(h21(floor(gl_FragCoord.xy))-.5)*.07; if(heat<.1||vK.y<.02) discard; gl_FragColor=vec4(ramp(.13+(heat-.1)*.6),0.); }`;
const spills = new Map();
// parent: what the steps belong to (the room's own group). points: one place on each tread the oil reaches, in the parent's own coordinates, from where the lantern burst downward. on: 0 nothing, to 1 all of it alight
export function spill(parent, points, t, on, wide = 6) {
  let m = spills.get(parent); if (!on) { if (m) m.visible = false; return; }
  if (!m) { const n = points.length * 3, pos = new Float32Array(n * 12), corner = new Float32Array(n * 8), rnd = new Float32Array(n * 16), idx = [];
    points.forEach((p, i) => { const [x, y, z] = p.isVector3 ? [p.x, p.y, p.z] : p; for (let s = 0; s < 3; s++) { const q = i * 3 + s, ox = (hash(q * 3.3) - .5) * .7, oz = (hash(q * 5.1 + 2) - .5) * wide * .35; [-1, 0, 1, 0, 1, 1, -1, 1].forEach((v, j) => { corner[q * 8 + j] = v; });
      for (let j = 0; j < 4; j++) { pos.set([x + ox, y, z + oz], q * 12 + j * 3); rnd.set([i, hash(q * 7.7 + 1), hash(q * 2.9 + 4), hash(q * 4.1 + 6)], q * 16 + j * 4); } idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('corner', new T.BufferAttribute(corner, 2)); g.setAttribute('rnd', new T.BufferAttribute(rnd, 4)); g.setIndex(idx);
    m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: SPILL_VS, fragmentShader: SPILL_FS, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uWide: { value: wide }, uCount: { value: points.length } } })); m.frustumCulled = false; m.layers.enable(6);          /* layer 6 is what hides the creature (looming, game.js): flames nearer than it stand in front of it */ parent.add(m); spills.set(parent, m); }
  m.visible = true; m.material.uniforms.uT.value = Math.floor(t * 12) / 12 % 3600; m.material.uniforms.uOn.value = on; }
export const spillOf = (parent) => spills.get(parent);
// the treads of the cave stair (rooms.js, 'cavestairs': 26 hewn steps going down toward -x), for spill(): tread i's top, in that room's own feet
export const caveTread = (i) => [2 - i * 1.15, 1.12 - i * .92, 0];
// a body standing in the lamp room, in the tower's own feet (x and z are used; null when there is none): the heart of the fire is kept from being drawn across it
export function body(p, r = 2.5) { if (p) U.uBody.value.set(p.x, p.z, r, 1); else U.uBody.value.w = 0; }
export function tick(scene, t, on, at, scale = 1, wind = new T.Vector3(1, 0, .3)) {
  if (on && FORCE !== null) on = +FORCE; if (!on) { if (group) group.visible = false; return; } if (!group) build(scene); group.visible = true; group.position.copy(at); group.scale.setScalar(scale);
  U.uGlass.value = pane && pane.visible && pane.material.visible && pane.material.depthWrite ? 1 : 0; U.uAt.value.copy(at); U.uS.value = scale; U.uOn.value = on; U.uWind.value.set(wind.x, wind.z);
  if (t < stepT && t > stepT - 1) return; stepT = t + 1 / 12; const tt = Math.floor(t * 12) / 12, gust = 1 + .28 * Math.sin(tt * .83) + .17 * Math.sin(tt * 2.1 + 1); U.uT.value = tt % 3600; U.uGust.value = gust;
  // sparks go up in the draught in bursts, slow, and are carried off downwind, whirling, cooling from yellow to red
  const p = sparks.geometry.attributes.position, c = sparks.geometry.attributes.color, top = 12 + 44 * on * on, burst = .35 + .65 * vn(tt * .45, 3);
  for (let i = 0; i < SPARKS; i++) { const h0 = hash(i * 3.1), h1 = hash(i * 7.7), h2 = hash(i * 1.3), ph = tt * (.2 + .22 * h2) + h0, q = ph % 1, run = Math.floor(ph), h3 = hash(i + run * 13.7), a = h3 * 6.2832;
    if (on < .3 || h1 > (on - .25) * 1.3 * burst || hash(i * 2.3 + tt * 5) < .12) { p.setXYZ(i, 0, -1e5, 0); continue; }
    const y0 = 11 + (top - 11) * (.15 + .5 * h3), up = (16 + 60 * h2 * on) * (1 - Math.exp(-2.6 * q)), dn = (12 + 95 * h1) * q * q * gust, sw = (1 + 5 * q) * (.5 + h2);
    p.setXYZ(i, Math.cos(a) * 4.5 * h2 + wind.x * dn + Math.sin(tt * 2.2 + i) * sw, y0 + up - 26 * q * q * h3, Math.sin(a) * 4.5 * h2 + wind.z * dn + Math.cos(tt * 1.7 + i * 2) * sw); const e = EMBER[Math.min(4, Math.floor(q * 5.2 + h3 * .8))]; c.setXYZ(i, e[0], e[1], e[2]); }
  // and the heavier embers: thrown out of the broken panes, falling. Some land on the wet gallery and die there, orange to red to nothing; the rest go over the rail and down past the wall
  for (let j = 0; j < FALL; j++) { const i = SPARKS + j, h0 = hash(j * 4.3 + 1), h1 = hash(j * 6.1 + 2), h2 = hash(j * 2.9 + 3), ph = tt * (.2 + .12 * h2) + h0, run = Math.floor(ph), tau = (ph % 1) * 5, hr = hash(j * 3.3 + run * 7.1), a = hr * 6.2832;
    if (on < .4 || h1 > (on - .3) * 1.6) { p.setXYZ(i, 0, -1e5, 0); continue; }
    const y0 = 9 + 6 * hash(run + j * 1.7), vr = 1.5 + 8 * hash(run * 3.1 + j), r0 = 7.6, at = (s) => [Math.cos(a) * (r0 + vr * s) + wind.x * 1.6 * s * s, y0 + 4 * s - 5 * s * s, Math.sin(a) * (r0 + vr * s) + wind.z * 1.6 * s * s];
    const sL = (4 + Math.sqrt(16 + 20 * (y0 - .3))) / 10, L = at(sL), onDeck = Math.hypot(L[0], L[2]) < 14.4; let P = at(tau), e;
    if (onDeck && tau > sL) { const d = tau - sL; if (d > .9) { p.setXYZ(i, 0, -1e5, 0); continue; } P = [L[0], .3, L[2]]; e = EMBER[d < .2 ? 2 : d < .5 ? 3 : 4]; } else e = EMBER[Math.min(4, 1 + Math.floor(tau * .9 + (hash(j + tt * 9) < .25 ? 1 : 0)))];
    p.setXYZ(i, P[0], P[1], P[2]); c.setXYZ(i, e[0], e[1], e[2]); }
  p.needsUpdate = c.needsUpdate = true;
}
