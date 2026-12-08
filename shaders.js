// All the shading. Colors are worked out directly in screen space, the way a painter would mix them.
export const common = /* glsl */`
precision highp float;
uniform float uTime, uRain, uTide, uCloudT, uPour; uniform vec4 uDry;
uniform vec3 uKeyDir, uKey, uAmb, uZen, uHor, uGlow, uGlowDir;
uniform float uFog, uZoom; uniform vec4 uSwell;          // the title's great waves: how high, where the middle of the sea's grid is moved to, and how brightly the storm lights them
float hill(float a){ return exp(sin(a)-1.)*2.-.93; }
uniform vec2 uRun;          // how far the trawler has steamed. The sea is drawn slipping back past her by that much, so she seems to drive at the island and never gets there
float swell(vec2 p){ p-=uRun; float x=uZoom>1.?.3:1.; return uSwell.x*(1.05*hill(p.x*.0125-p.y*.0030-uTime*.80)+x*.85*hill(p.x*.0110+p.y*.0185-uTime*1.04+1.)+x*.50*hill(p.x*.0120+p.y*.0380-uTime*1.40+2.)); }          // three trains of steep hills, all driven by the same wind, coming at us from ahead and from the right. game.js has the same sum, for the boat
uniform float uKindle;          // how far a newly lit fire has taken, 0 to 1
uniform vec4 uSweep;          // the great lens, seen from inside its room: the way one panel faces (x, z), and whether it's lit
uniform vec4 uLampP[3]; uniform vec3 uLampC[3];        // lantern, window, fire: place and reach, then color
float h11(float p){ p=fract(p*.1031); p*=p+33.33; return fract(p*(p+p)); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1);
  return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z); }
float fbm2(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+11.7; a*=.5; } return s; }
// x: distance to the stone's center, y: distance to its edge, zw: offset from center; id is per stone
vec4 stones(vec2 p, out float id){ vec2 g=floor(p),f=fract(p),b=vec2(0),bc=vec2(0); float d1=9.,d2=9.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 o=vec2(i,j),r=o+h22(g+o)*.8+.1-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; b=r; bc=g+o; } else if(d<d2) d2=d; }
  id=h21(bc+3.7); return vec4(sqrt(d1),sqrt(d2)-sqrt(d1),-b); }
// loose rounded stones lying on sand, not packed together. xy: which way the surface leans, z: height (0 is bare sand, below 0 is the shadow beside a stone), w: which stone
vec4 pebbles(vec2 p, float many){ vec2 g=floor(p),f=fract(p); vec4 best=vec4(0.); float top=0., sh=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 o=vec2(i,j),c=g+o; float k=h21(c+5.3); if(k>many) continue; vec2 d=f-o-(.28+.44*h22(c)); float lee=smoothstep(-.5,.7,dot(normalize(d+1e-4),vec2(.6,.8))); float a=h21(c+17.)*6.28, r=.20+.34*h21(c+31.)*h21(c+57.)*1.6+.08*k; d=mat2(cos(a),sin(a),-sin(a),cos(a))*d; vec2 q=d/vec2(r,r*(.58+.36*h21(c+71.))); float an=atan(q.y,q.x), l=length(q)*(1.+.09*sin(an*2.+k*40.)+.05*sin(an*5.+k*90.));
    if(l<1.){ float h=sqrt(1.-l*l)*r+k*.01; if(h>top){ top=h; vec2 n=q*(.35+.65*l*l); best=vec4(mat2(cos(a),-sin(a),sin(a),cos(a))*n,.15+.85*sqrt(1.-l*l),fract(k*97.3)); } } else sh=max(sh,(1.-smoothstep(1.,1.42,l))*(.12+.88*lee)); }
  if(top<=0.) best=vec4(0.,0.,-sh,0.); return best; }
vec3 pebbleTint(float k){ vec3 c=mix(vec3(.235,.25,.255),vec3(.47,.48,.465),fract(k*7.)); c=mix(c,vec3(.39,.345,.295),step(.70,k)); c=mix(c,vec3(.345,.265,.225),step(.86,k)); return mix(c,vec3(.60,.60,.565),step(.955,k)); }
// wet gray-brown beach sand: damp patches, faint ripples left by the last tide, and coarse grit
vec3 wetSand(vec2 p, float near){ float a=fbm2(p*.33+3.), rip=sin(p.x*3.1+p.y*1.3+a*9.), g=h21(floor(p*26.)), g2=n2(p*11.); vec3 c=mix(vec3(.285,.288,.288),vec3(.425,.420,.405),smoothstep(.30,.68,a)); c*=1.+near*((g2-.5)*.34+.07*rip*smoothstep(.4,.6,n2(p*.5+8.))); c*=1.-near*.34*step(.90,g); c+=near*.12*step(.975,g); return c; }
float pools(vec2 p, float cell, float grow){ vec2 q=p/cell, c=floor(q); float s=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=c+vec2(i,j); float h=h21(k+3.7), r=(.16+.30*h)*grow; vec2 d=q-k-.5-.6*(vec2(h21(k+11.),h21(k+23.))-.5); float a=h*6.28; d=mat2(cos(a),sin(a),-sin(a),cos(a))*d; d.y*=1.25+.5*h; s+=step(.42,h21(k+41.))*exp(-dot(d,d)/(r*r)*1.2); } return s+((n2(p*.42)-.5)*.34+(n2(p*1.1+7.)-.5)*.12)*smoothstep(.03,.25,s); }      // above .3 is water
vec3 paintLight(){ vec3 L=uAmb+uKey*.5; float l=dot(L,vec3(.30,.59,.11)), k=min(1.,ceil(l/.80*6.)/6.); return k>.99?vec3(1.):k*mix(vec3(.80,1.,1.10),vec3(1.),k); }
// the painted captain, seen through wet glass. By lantern the night outside the far windows stays dark: only the near things catch the light, and the glass gives back a smear of it.
vec3 byLantern(vec3 pic, vec2 cp){ vec2 px=vec2(cp.x*320.,(1.-cp.y)*180.); float ln=min(1.,uLampC[0].x), pl=dot(pic,vec3(.3,.59,.11)), ly=px.y-(px.x-160.)*.05, pane=step(62.,px.x)*step(px.x,236.)*step(22.,ly)*step(ly,112.)*smoothstep(.10,.15,pl)*step(pic.r,pic.b);
  vec2 gp=(px-vec2(214.,64.))/vec2(1.,1.5); float halo=exp(-length(gp)/13.)*(.7+.6*n2(vec2(px.x*.8,px.y*.07))), wick=step(length(gp*vec2(1.5,1.)),2.2);
  return pic*paintLight()*mix(1.,.42,ln*pane)+ln*(1.-pane)*pic*vec3(1.35,1.02,.70)*(.75+.5*n2(px*.3))*.55+ln*(vec3(.30,.19,.08)*halo+vec3(.75,.55,.28)*wick); }
vec3 skyBase(vec3 d){ float u=clamp(d.y,0.,1.); vec3 c=mix(uHor,uZen,1.-exp(-u*4.5)); float g=max(dot(normalize(d+vec3(0,.02,0)),uGlowDir),0.); return c+uGlow*(pow(g,3.)*.35+pow(g,18.)*.65); }
vec3 sky(vec3 d){ vec3 c=skyBase(d); float u=max(d.y,0.)+.09; vec2 p=d.xz/u; 
  float a=fbm2(p*.55+uCloudT*vec2(-.03,.012)), b=fbm2(p*1.5+a*1.7+uCloudT*vec2(-.05,.02)); float m=smoothstep(.0,.16,d.y);
  float v=(a-.48)*1.15+(b-.48)*.65; return mix(c*(1.+v*1.05*m),skyBase(vec3(d.x,max(d.y,0.)*.3,d.z))*(.86+.2*n2(vec2(atan(d.x,d.z)*5.+uTime*.5,d.y*1.5-uTime*.4))),uPour); }
vec3 fogged(vec3 c, vec3 w){ vec3 v=w-cameraPosition; float l=length(v); vec3 d=v/l; d.y=max(d.y,0.); float sheet=1.+uPour*.9*(n2(vec2(atan(d.x,d.z)*7.+uTime*.9,d.y*2.+l*.02-uTime*.6))-.5); float f=1.-exp(-pow(l*uFog*sheet,1.25)); return mix(c,skyBase(normalize(d)),f); }
vec3 light(vec3 alb, vec3 n, vec3 w, float wet){ vec3 V=normalize(cameraPosition-w); float k=floor((dot(n,uKeyDir)*.5+.5)*5.+.5)/5., up=floor((n.y*.5+.5)*5.+.5)/5.;
  vec3 c=alb*(uAmb*mix(.34,1.,up)+uKey*k*k*1.25); vec3 r=reflect(-V,n); r.y=abs(r.y); float fr=pow(1.-max(dot(n,V),0.),4.);
  for(int i=0;i<3;i++){ vec3 d=uLampP[i].xyz-w; float l=length(d); float f=(dot(n,d/l)*.6+.4)/(1.+pow(l/uLampP[i].w,2.)); if(i==2&&uSweep.z>.5){ vec2 q=normalize(-d.xz+1e-4); float a=max(abs(dot(q,uSweep.xy)),abs(dot(q,vec2(-uSweep.y,uSweep.x)))), e=abs(d.y)/l; f*=.22+.95*smoothstep(.90,.985,a)*(1.-smoothstep(.22,.62,e)); } c+=alb*uLampC[i]*floor(max(f,0.)*9.+.5)/9.; }
  return c+wet*skyBase(r)*(.05+.5*fr)*smoothstep(-.3,.6,n.y+.2); }
`;

export const solidVS = /* glsl */`
varying vec3 vW, vN, vL; varying vec2 vUv; varying float vSeed;
#ifdef TREE
uniform float uTime, uPour;
#endif
#ifdef GROUND
attribute vec3 aInfo; attribute vec3 aRun; varying vec3 vInfo; varying vec3 vRun;
#endif
void main(){ mat4 M=modelMatrix;
#ifdef USE_INSTANCING
  M=M*instanceMatrix;
#endif
  mat3 m=mat3(M); vec3 s2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  vN=normalize(m*(normal/s2)); vL=position*sqrt(s2); vUv=uv; vSeed=fract(sin(dot(M[3].xz,vec2(12.98,78.23)))*437.5);
#ifdef GROUND
  vInfo=aInfo; vRun=aRun;
#endif
  vec4 w=M*vec4(position,1.);
#ifdef TREE
  { float tq=floor(uTime*12.)/12., h=max(0.,vL.y), g=.5+.5*sin(tq*.41+M[3].x*.004+M[3].z*.003), b=pow(h/45.,1.6)*(.5+1.6*uPour+.9*g*g);          // the wind in the trees (REHAUL-AUDIT 41): each one bends from its foot, most at the top, in gusts that cross the wood; a held drawing at a time, twelve a second
    w.x+=b*(1.1+.5*sin(tq*2.3+vSeed*40.)); w.z+=b*.45*sin(tq*1.7+vSeed*23.); }
#endif
  vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

const surfaces = {
GROUND: /* glsl */`
  float far=length(fwidth(vW.xz)), shore=vInfo.x, path=1.-smoothstep(6.4,7.3,vInfo.y+(n2(vW.xz*.4)-.5)*2.2), rockN=fbm2(vW.xz*.045), id, id2;
  float rocky=max(smoothstep(.80,.66,n.y+rockN*.12-.06), smoothstep(.50,.60,rockN+shore*.22)*step(.001,shore));
  // the beach: wet sand, with shingle thrown over it in drifts. Four sizes, from cobbles down to grit.
  float near=1.-smoothstep(.12,.45,far), drift=smoothstep(.36,.62,fbm2(vW.xz*.11+12.)+(n2(vW.xz*.55)-.5)*.22); vec2 bp=vW.xz+(vec2(n2(vW.xz*.9),n2(vW.xz*.9+20.))-.5)*.3;
  vec3 sh=wetSand(vW.xz,near), lean=vec3(0.); vec4 pb; float lift=0.;
  pb=pebbles(bp*9.5,mix(.22,.85,drift)); { float v=1.-smoothstep(.05,.16,far); sh*=1.+.45*min(pb.z,0.)*v; float on=step(.001,pb.z); sh=mix(sh,pebbleTint(pb.w)*(.72+.4*pb.z),on*mix(.35,1.,v)); lean=mix(lean,vec3(pb.x,0.,pb.y)*.7*v,on); }
  pb=pebbles(bp*4.1+9.,mix(.14,.78,drift)); { float v=1.-smoothstep(.10,.34,far); sh*=1.+.62*min(pb.z,0.)*v; float on=step(.001,pb.z); sh=mix(sh,pebbleTint(pb.w)*(.60+.5*pb.z)*(.88+.24*n2(bp*17.)),on*mix(.45,1.,v)); lean=mix(lean,vec3(pb.x,0.,pb.y)*.95*v,on); }
  pb=pebbles(bp*1.7+31.,mix(.05,.50,drift)); { float v=1.-smoothstep(.2,.8,far); sh*=1.+.70*min(pb.z,0.)*v; float on=step(.001,pb.z), vein=step(abs(n2(bp*vec2(2.3,3.1)+pb.w*50.)-.5),.018); vec3 t=pebbleTint(pb.w)*(.56+.52*pb.z)*(.80+.40*fbm2(bp*6.+pb.w*9.)); t=mix(t,vec3(.55,.55,.52),vein*step(.6,pb.w)); sh=mix(sh,t,on*mix(.6,1.,v)); lean=mix(lean,vec3(pb.x,0.,pb.y)*1.1*v,on); }
  { vec2 q=vW.xz*2.3,c=floor(q); float k=h21(c+90.); vec2 d=fract(q)-.2-.6*h22(c); float bit=step(.93,k)*step(length(d*vec2(1.,1.8)),.055); sh=mix(sh,vec3(.68,.67,.61),bit*near); }          // broken shell
  sh*=.86+.28*fbm2(vW.xz*.09); vec3 ns=normalize(n+lean);
  // bedrock: cracked and layered
  vec3 q=vW*vec3(.16,.75,.16); float e=.14, r0=fbm3(q); vec3 gr=vec3(fbm3(q+vec3(e,0,0))-r0,fbm3(q+vec3(0,e,0))-r0,fbm3(q+vec3(0,0,e))-r0)/e;
  float idr; vec4 cr=stones(vW.xz*.17+r0*.9,idr); float crack=mix(smoothstep(.0,.045,cr.y),.86,smoothstep(.45,1.,far));          // from far off a crack is thinner than a dot, and would break up into black specks
  vec3 rk=mix(vec3(.20,.225,.235),vec3(.45,.475,.47),mix(smoothstep(.28,.7,r0),.42,smoothstep(.4,2.5,far)*.75))*(.85+.25*idr)*mix(.45,1.,crack);
  vec3 nr=normalize(n-gr*vec3(.5,.35,.5)*(1.-.7*smoothstep(.4,2.5,far)));
  // wet grass above the shore
  float gn=n2(vW.xz*vec2(2.6,5.)+n2(vW.xz*.5)*4.); vec3 gs=mix(vec3(.165,.19,.155),vec3(.325,.35,.285),mix(.5,gn,1.-smoothstep(.15,.6,far)))*(.7+.6*fbm2(vW.xz*.03+3.));
  // it grows in clumps, flattened by the weather, with dark wet earth between them
  float idg; vec4 cl=stones(vW.xz*vec2(.52,.60)+n2(vW.xz*.7)*.9,idg); float nf=1.-smoothstep(.35,1.1,far), clump=smoothstep(.02,.30,cl.y+(gn-.5)*.16), blade=n2(vW.xz*vec2(9.,2.6)+idg*40.); gs*=mix(1.,mix(.46,1.12,clump)*(.78+.42*idg)*(.72+.56*blade),nf); gs=mix(gs,vec3(.36,.325,.25)*(.7+.5*blade),step(.74,idg)*clump*.75); vec3 ng=normalize(n+vec3(cl.z,0.,cl.w)*.9*nf);
  float grass=smoothstep(.35,.75,shore+rockN*.5-.2)*(1.-rocky);
  alb=mix(sh,rk,rocky); nn=normalize(mix(ns,nr,rocky)); alb=mix(alb,gs,grass); nn=normalize(mix(nn,ng,grass));
  // needles and roots under the trees
  float lit=n2(vW.xz*vec2(5.,2.2)); vec3 floorC=mix(vec3(.135,.125,.11),vec3(.265,.235,.195),mix(.45,lit,1.-smoothstep(.15,.6,far)))*(.75+.5*fbm2(vW.xz*.12));
  { // drifts of needles, cushions of moss, fallen twigs, roots, and black hollows where water stands
    float nf2=1.-smoothstep(.35,1.2,far), m1=fbm2(vW.xz*.34+21.), m2=n2(vW.xz*1.9+5.), idl, idm; vec4 lf=stones(vW.xz*3.1,idl), mo=stones(vW.xz*1.15+30.,idm); floorC*=mix(1.,(.62+.75*idl)*mix(.6,1.,smoothstep(.0,.14,lf.y)),1.-smoothstep(.10,.40,far));
    float moss=smoothstep(.50,.545,m1+(m2-.5)*.10); vec3 mc=mix(vec3(.145,.185,.115),vec3(.33,.385,.235),smoothstep(.0,.55,mo.y)*.75+.25*n2(vW.xz*7.))*(.8+.35*idm); floorC=mix(floorC,mc,moss*mix(.8,1.,nf2));
    float hol=smoothstep(.40,.35,m1+(m2-.5)*.12); floorC*=1.-.5*hol;
    float rt=abs(n2(vW.xz*vec2(.42,.30)+50.)-.5)+abs(n2(vW.xz*vec2(.23,.5)+80.)-.5)*.35; float root=step(rt,.045)*nf2; floorC=mix(floorC,vec3(.31,.275,.235)*(.7+.5*lit),root); floorC*=1.-.5*step(.045,rt)*step(rt,.075)*nf2;
    vec2 tc=vW.xz*.62, ti=floor(tc); float ta=h21(ti)*6.28; vec2 tp=fract(tc)-.5; tp=mat2(cos(ta),sin(ta),-sin(ta),cos(ta))*tp; float twig=step(abs(tp.y+sin(tp.x*7.+ta)*.03),.022)*step(abs(tp.x),.36)*step(.45,h21(ti+9.))*(1.-smoothstep(.2,.5,far)); floorC=mix(floorC,vec3(.40,.37,.325),twig); }
  float wood=vInfo.z*(1.-rocky*(.15+.6*smoothstep(.45,.6,fbm2(vW.xz*.07+5.)))); alb=mix(alb,floorC,wood); nn=normalize(mix(nn,n,wood*.7));
  // the paths: pale crushed shell, as on real Maine islands, with a dark edge, two worn ruts, and few puddles
  float edge=(1.-smoothstep(7.3,10.,vInfo.y+(n2(vW.xz*.4)-.5)*2.2))*(1.-path), grit=n2(vW.xz*3.)*.6+n2(vW.xz*9.)*.4, pour=smoothstep(.45,1.,uRain), pool=pools(vW.xz,13.,.75+.75*pour)-.35*smoothstep(3.5,6.6,vInfo.y), pud=step(.3,pool)*step(.5,path), damp0=step(.19,pool)*path;
  alb*=1.-.55*edge; alb=mix(alb,mix(vec3(.265,.275,.262),vec3(.555,.56,.525),mix(.5,grit,1.-smoothstep(.3,1.2,far)))*mix(1.,.72,smoothstep(.45,.65,fbm2(vW.xz*.16+60.)))*(.82+.36*fbm2(vW.xz*.45))*(1.-.30*smoothstep(1.,.45,abs(abs(vRun.y)-2.9))*vRun.z-.14*smoothstep(2.2,.6,abs(vRun.y))*(1.-vRun.z)),path*.97); nn=normalize(mix(nn,vec3(0,1,0),path*.85));
  { // close to, the path is not smooth: gravel and broken shell trodden in, each bit casting its own small shadow, and fine grit between
    float v=path*(1.-smoothstep(.25,.9,far)); vec4 pg=pebbles(vW.xz*2.3+70.,.34); float on=step(.001,pg.z)*v; alb*=1.+.55*min(pg.z,0.)*v; alb=mix(alb,alb*mix(.62,1.12,pg.w)*(.72+.4*pg.z),on*.85); nn=normalize(nn+vec3(pg.x,0.,pg.y)*on);
    vec4 pf=pebbles(vW.xz*5.5+20.,.50); float on2=step(.001,pf.z)*v*(1.-on); alb*=1.+.30*min(pf.z,0.)*v; alb=mix(alb,alb*mix(.8,1.06,pf.w),on2*.5); nn=normalize(nn+vec3(pf.x,0.,pf.y)*on2*.5);
    float g1=n2(vW.xz*8.); vec2 gd=vec2(n2(vW.xz*8.+vec2(.06,0.))-g1,n2(vW.xz*8.+vec2(0.,.06))-g1); nn=normalize(nn-vec3(gd.x,0.,gd.y)*4.*v); alb*=mix(1.,.90+.20*n2(vW.xz*12.),v); }
  // puddles: plain flat pools that grow with the rain, on the path first and then on level ground beside it
  float pool2=pools(vW.xz+50.,30.,.55+.65*pour)-.5*smoothstep(.992,.975,n.y)-.5*smoothstep(13.,8.,vInfo.y)-.4*(1.-smoothstep(.2,.6,pour))-step(vW.y,uTide+1.); pud=max(pud,step(.3,pool2)*(1.-step(.1,path))); damp0=max(damp0,step(.19,pool2)*(1.-path));
  // on a slope, heavy rain trickles down the ruts (or the middle of a footpath): a thin dark thread with a few glints sliding downhill
  float steep=length(n.xz), bend=(n2(vec2(vRun.x*.07,3.))-.5)*1.4, off=abs(mix(vRun.y+bend,abs(vRun.y)-2.9+bend*.3,vRun.z)), thread=step(off,(n2(vec2(vRun.x*.09+sign(vRun.y)*20.,9.))-.36)*(.5+1.1*pour))*step(.5,path)*step(.25,pour)*step(.02,steep)*(1.-pud);
  float lane=vRun.x/3.5-uTime*2.2, glint=thread*step(.80,h21(vec2(floor(lane),sign(vRun.y)+5.)))*step(abs(fract(lane)-.5),.3)*step(off,.16);
  pud=max(pud,thread); alb*=1.-.22*damp0*(1.-pud); alb=mix(alb,vec3(.20,.235,.245),pud); alb=mix(alb,vec3(.60,.67,.67),glint); nn=normalize(mix(nn,vec3(0,1,0),pud));
  if(pud>.5&&thread<.5){ vec3 e=normalize(vW-cameraPosition); alb=mix(alb,sky(vec3(e.x,abs(e.y)+.02,e.z))/max(uAmb,vec3(.09)),.10+.16*pow(1.-abs(e.y),3.)); }          // and barely, the sky in them
  if(pud>.5&&uRain>.2){ vec2 c=vW.xz*.9, id3=floor(c); float t0=uTime*1.6+h21(id3)*7., tt=fract(t0), d3=length(fract(c)-.5-.25*(vec2(h21(id3+floor(t0)),h21(id3+floor(t0)+9.))-.5)); alb+=.30*smoothstep(.07,.02,abs(d3-tt*.42))*(1.-tt)*step(.75-.6*pour,h21(id3+floor(t0)*3.)); }          // rings where drops land
  // the tide's mark: weed, then dark wet stones
  float weed=smoothstep(8.6,6.,vW.y+rockN*4.-2.)*smoothstep(.42,.62,fbm2(vW.xz*.3)+rocky*.18); alb=mix(alb,vec3(.13,.155,.105)*(.7+.7*gn),weed*.85);
  weed*=1.; wet=.55*(1.-grass*.8)*(1.-wood*.7); wet*=1.-pud; float damp=smoothstep(2.2,.2,vW.y-uTide); alb*=1.-.42*damp; wet+=damp*.6;
  // the wash (REHAUL-AUDIT 41): a thin sheet of water running up the sand and stones and drawing back, in from the sea, a held drawing at a time. It reaches further in some places than others; its edge is a line of foam, and it leaves lace behind it as it goes
  { float tq=floor(uTime*12.)/12., hh=vW.y-uTide, reach=.2+.85*(.5+.5*sin(tq*.62+n2(vW.xz*.02)*5.)), over=reach-hh; if(over>0.&&hh>-.3){ float lc=n2(vW.xz*1.3+vec2(tq*.4,0.)); alb*=.78; wet=max(wet,.95); if(over<.07+.09*lc||(over<.5&&lc>.74)) alb=mix(alb,vec3(.60,.66,.64),.85); } }`,
JAG: /* glsl */`
  // ledge broken along its layers: thin beds, sharp edges, white barnacles and black weed below the tide line
  float bed=vL.x*.9+vL.y*.35+fbm3(vL*.5+vSeed*9.)*1.1, lay=floor(bed*2.2), lf=abs(fract(bed*2.2)-.5)*2., g=fbm3(vL*vec3(1.6,.9,1.6)+vSeed*30.);
  alb=mix(vec3(.12,.14,.15),vec3(.37,.40,.40),h11(lay+floor(vSeed*50.))*.55+g*.5)*(lf>.86?.5:1.); nn=normalize(n+vec3(h11(lay+1.)-.5,0.,h11(lay+7.)-.5)*.5);
  alb=mix(alb,vec3(.50,.53,.50),smoothstep(.60,.68,n3(vL*4.5))*smoothstep(8.5,7.,vW.y)*smoothstep(4.,5.5,vW.y)*.8); alb=mix(alb,vec3(.09,.115,.075)*(.6+g),smoothstep(6.8,4.5,vW.y+g*3.-1.5)*smoothstep(-.3,.4,n.y)*.9); wet=.8; alb*=1.-.35*smoothstep(2.,.2,vW.y-uTide);`,
CLIFF: /* glsl */`
  // a sea cliff: tilted beds of hard and soft rock, upright cracks, rust and white streaks, turf hanging over the edge, and a black band of weed where the tide reaches
  float s=uv0.x, v=uv0.y, g=fbm2(vec2(s*.09,v*.13)), bed=v+s*.16+3.*n2(vec2(s*.05,v*.05)), lay=floor(bed/2.1), lf=fract(bed/2.1), cr=abs(fract(s/9.+h11(floor(bed/4.2))+.10*n2(uv0*.5))-.5), f=n2(uv0*vec2(1.1,1.7));
  alb=mix(vec3(.235,.25,.255),vec3(.46,.475,.465),h11(lay)*.6+g*.5)*(.78+.40*f); alb*=mix(1.,.42,step(lf,.14)*step(.3,n2(vec2(s*.2,lay)))); alb*=mix(.4,1.,smoothstep(.0,.035,cr+.02*f));
  float run=fbm2(vec2(s*.42,v*.035)); alb=mix(alb,vec3(.33,.235,.17),smoothstep(.56,.66,run)*.55); alb=mix(alb,vec3(.60,.61,.57),smoothstep(.62,.68,fbm2(vec2(s*.5+40.,v*.06)))*smoothstep(18.,34.,v)*.7);
  alb=mix(alb,vec3(.19,.225,.13)*(.6+.9*f),smoothstep(.44,.60,g+(v-46.)*.022+(n.y)*.25)); alb=mix(alb,vec3(.50,.51,.47),smoothstep(12.,10.5,v+g*3.)*step(.52,n2(uv0*1.3))*.55); alb=mix(alb,vec3(.085,.105,.07)*(.7+.8*f),smoothstep(10.,7.5,v+g*3.)); if(!gl_FrontFacing) nn=-n; wet=.7;`,
SHALE: /* glsl */`
  // gray shale: split along its beds, so the edges are thin ragged leaves and the tops are flat, flaking a layer at a time
  float g=fbm3(vL*1.3+vSeed*30.), leaf=n2(vec2(vL.y*26.+g*3.,vSeed*50.)), top=smoothstep(.55,.85,abs(n.y)), fl=fbm3(vL*vec3(1.7,9.,2.6)+vSeed*12.), st=fract(fl*7.), grain=n3(vL*vec3(16.,30.,22.)); alb=mix(vec3(.25,.262,.268),vec3(.42,.43,.425),h11(floor(vSeed*60.))*.7+(g-.5)*.5+.1); alb*=mix(mix(.42,1.1,leaf),(.84+.05*floor(fl*7.))*mix(.62,1.,smoothstep(.0,.12,st))*(.80+.36*grain),top);
  alb=mix(alb,alb*vec3(1.18,.94,.76),smoothstep(.54,.64,fbm3(vL*2.2+vSeed*70.))*.7); alb=mix(alb,vec3(.50,.52,.46),step(.70,n3(vL*5.5+vSeed*9.)*.6+n3(vL*15.)*.4)*top*.6); wet=.6;`,
BONE: /* glsl */`
  // old bone: stained brown by the ground, cracked along its length, greenish where it has lain wet
  float g=fbm3(vL*4.+vSeed*9.), ck=fbm3(vL*17.+vSeed*3.); alb=mix(vec3(.60,.565,.455),vec3(.30,.255,.185),smoothstep(.34,.66,g)); alb=mix(alb,vec3(.27,.28,.19),smoothstep(.56,.70,fbm3(vL*2.+40.))*.6); alb*=mix(1.,.6,smoothstep(.53,.60,ck)); wet=.3;`,
GRANITE: /* glsl */`
  // coarse gray granite, split clean: fine speckle, long joints, rain streaks, pale lichen, and moss along the top
  float g=fbm3(vL*.28+3.), sp=n3(vL*7.), side=1.-smoothstep(.45,.75,n.y), jt=abs(fract(vL.y*.155+vL.x*.02+g*.35)-.5), jv=abs(fract(vL.x*.095+g*.5)-.5); alb=mix(vec3(.40,.415,.41),vec3(.66,.67,.645),g*.9+.1)*(.80+.40*sp);
  alb*=mix(1.,.34,step(jt,.013)*step(.42,n3(vL*.3+9.))); alb*=mix(1.,.40,step(jv,.010)*step(.5,n3(vL*.22+30.))); float run=fbm3(vec3(vL.x*.75,vL.y*.07,vL.z*.75)); alb*=mix(1.,.58,smoothstep(.50,.62,run)*side);
  float li=n3(vL*1.1+60.)*.6+n3(vL*3.4)*.4; alb=mix(alb,vec3(.62,.65,.55),smoothstep(.66,.69,li)*.8); alb=mix(alb,vec3(.16,.205,.125)*(.65+.8*n3(vL*3.)),smoothstep(.42,.60,n.y*.55+fbm3(vL*.5+4.)*.75-.1)); alb*=mix(.62,1.,smoothstep(0.,3.5,vL.y+g*2.)); nn=normalize(n+(vec3(n3(vL*1.3),n3(vL*1.3+9.),n3(vL*1.3+19.))-.5)*.55); wet=.45;`,
ROCK: /* glsl */`
  vec3 q=vL*vec3(.45,.95,.45)+vSeed*40.; float e=.12, r0=fbm3(q); vec3 gr=vec3(fbm3(q+vec3(e,0,0))-r0,fbm3(q+vec3(0,e,0))-r0,fbm3(q+vec3(0,0,e))-r0)/e;
  vec3 q2=vL*vec3(2.3,3.6,2.3)+vSeed*17.; float e2=.15, r1=fbm3(q2); gr+=vec3(fbm3(q2+vec3(e2,0,0))-r1,fbm3(q2+vec3(0,e2,0))-r1,fbm3(q2+vec3(0,0,e2))-r1)/e2*.8;
  float big=smoothstep(1.2,3.,length(vL)), ck=abs(fbm3(vL*vec3(.32,.6,.32)+vSeed*70.)-.47), crack=mix(1.,smoothstep(.0,.016,ck),big);
  alb=mix(vec3(.17,.195,.205),vec3(.46,.485,.475),smoothstep(.28,.72,r0*.6+r1*.4))*(.8+.35*vSeed)*mix(.42,1.,crack); alb=mix(alb,vec3(.50,.52,.48),smoothstep(.60,.68,r1)*big*.5); nn=normalize(n-gr*.5);
  float weed=smoothstep(8.2,5.2,vW.y+r0*3.-1.5)*smoothstep(-.1,.5,n.y+r0-.4); alb=mix(alb,vec3(.125,.15,.10)*(.6+r0),weed*.9);
  wet=.6; alb*=1.-.35*smoothstep(2.,.2,vW.y-uTide);`,
HULL: /* glsl */`
  // uv.x: feet from the bow, uv.y: feet above the keel. Planked, painted, and torn open at the fish hold.
  float pl=uv0.y/.62, row=floor(pl), side=step(0.,vL.z);
  float jag=(h11(row+3.)-.5)*5., edge=length(vec2((uv0.x-33.+jag*.45)/(6.6+jag*.35),(uv0.y-2.6)/2.9)); if(side>.5&&edge<1.) discard;
  float seam=smoothstep(.0,.14,abs(fract(pl)-.5)*2.>.86?0.:.14), g=fbm2(vec2(uv0.x*.5,uv0.y*3.)), streak=fbm2(vec2(uv0.x*1.9,uv0.y*.16+3.));
  vec3 top=vec3(.17,.26,.245), low=vec3(.31,.155,.12); float wl=uv0.y-5.1; alb=mix(low,top,smoothstep(-.05,.05,wl));
  alb=mix(alb,vec3(.60,.63,.60),smoothstep(.22,.16,abs(wl-.2)));
  float ink=1.; { float fu=clamp(uv0.x/60.,0.,1.), dk=9.3+2.6*pow(clamp(1.-fu/.4,0.,1.),1.7); vec2 q=vec2(uv0.x-2.7,uv0.y-dk+1.55)/1.18; if(side<.5) q.x=5.52-q.x; if(gl_FrontFacing&&q.x>-.3&&q.x<5.8&&q.y>-.3&&q.y<1.3) { float on=step(mariah(q),0.); alb=mix(alb,vec3(.70,.69,.60)*(.85+.3*g),on*smoothstep(.80,.72,g)); ink=1.-.6*on; } }          // her name, on both bows
  alb=mix(alb,vec3(.30,.285,.265),smoothstep(.54,.63,g)*.8*ink); alb=mix(alb,vec3(.30,.195,.15),smoothstep(.55,.72,streak)*smoothstep(1.,6.,wl+3.)*.75*ink);
  alb=mix(alb,vec3(.15,.175,.12),smoothstep(.2,-2.8,wl+g*3.-1.5)*.7); alb*=mix(.5,1.,seam)*(.8+.4*g);
  alb=mix(alb,vec3(.42,.35,.28),side*smoothstep(1.16,1.04,edge)); if(!gl_FrontFacing){ nn=-n; if(uv0.y>9.25){ alb=mix(vec3(.385,.395,.36),vec3(.27,.25,.22),smoothstep(.50,.62,g))*mix(.55,1.,seam)*(.75+.4*fbm2(uv0*vec2(1.,4.))); alb=mix(alb,vec3(.26,.17,.12),smoothstep(.60,.74,streak)*.7); } else alb*=.16; } wet=gl_FrontFacing||uv0.y>9.25?.5:0.;`,
WOOD: /* glsl */`
  // old timber: long wandering grain, knots, splits, and gray where the weather reached it. uv: feet along the grain, feet across it.
  float w=boards>.5?.62:9., pl=floor(uv0.y/w), id=h11(pl+floor(vSeed*97.)*13.), u=uv0.x+id*31., v=uv0.y, fw=length(fwidth(uv0)), fine=1.-smoothstep(.05,.22,fw);
  float bend=fbm2(vec2(u*.45,v*1.1+id*9.)), line=fbm2(vec2(u*.55,v*8.+bend*5.+id*20.)), thread=n2(vec2(u*1.6,v*34.+bend*14.)); vec2 kc=vec2(u/3.7,v*1.3+id*5.), ki=floor(kc), kd=(fract(kc)-.5-.3*(h22(ki)-.5))*vec2(3.7,.8); float kn=length(kd*vec2(1.,1.6)), knot=step(.62,h21(ki+3.));
  alb=tint*(.80+.36*id)*mix(1.,.62+.80*line,.35+.65*fine)*mix(1.,.80+.40*thread,fine); alb=mix(alb,alb*.40,knot*smoothstep(.17,.07,kn)*fine); alb*=1.-.28*knot*step(abs(fract(kn*9.)-.5),.16)*step(kn,.36)*fine;
  alb=mix(alb,vec3(dot(alb,vec3(.34)))*vec3(.98,1.02,1.03),.55*smoothstep(.42,.66,bend)); alb*=mix(1.,.62,smoothstep(.56,.70,fbm2(vec2(u*.23,v*.35+id*3.)))); alb*=1.-.55*step(abs(line-.47),.012)*step(.5,bend)*fine;
  if(boards>.5){ float e=abs(fract(v/w)-.5)*2., gap=smoothstep(1.-max(.07,fw*1.6),1.,e), len=8.5+3.*id, b=abs(fract(u/len)-.5)*2.*len*.5; alb*=1.-mix(.30,.62,fine)*gap; b=len*.5-b; alb*=1.-.55*step(b,.035)*fine; alb*=1.-.6*step(length(vec2(b-.22,(abs(fract(v/w)-.5)-.28)*w)),.035)*fine; } wet=.4;`,
PLASTER: /* glsl */`
  // an old painted wall: distemper above, darker paint or narrow boards below, and everything the damp has done to it since. uv: feet, with the floor at 30.
  float x=uv0.x, y=uv0.y-30., g=fbm2(uv0*.8), f=fbm2(uv0*3.1+7.), br=n2(vec2(x*9.,y*.8)), low=dado>.1?smoothstep(dado+.03,dado-.03,y):0.; alb=mix(tint,tint2,low)*(.80+.34*g)*(.93+.14*br);
  float damp=smoothstep(.46,.68,fbm2(vec2(x*.42,y*.10+3.))+(y-dado)*.018); alb*=mix(1.,.66,damp*(1.-low)); alb=mix(alb,vec3(.33,.29,.205),(1.-low)*smoothstep(.0,.03,damp-.35)*smoothstep(.09,.03,damp-.35)*.6);
  if(boards>.5){ float e=abs(fract(x/.42)-.5)*2.; alb*=mix(1.,mix(1.,.50,smoothstep(.80,.97,e))*(.9+.2*h11(floor(x/.42+.5))),low); }
  if(dado>.1){ float r=y-dado; alb=mix(alb,tint2*.62,step(abs(r-.10),.15)); alb*=1.-.5*step(abs(r+.09),.035); }
  // where it has flaked, the brick shows
  float pk=f*.55+g*.45+.05*smoothstep(2.5,.0,y)+.04*damp, hole=smoothstep(.625,.635,pk)*(1.-low*boards), cs=floor(y/.27), bx=x/.82+.5*mod(cs,2.); vec2 j=vec2(abs(fract(bx)-.5)*2.,abs(fract(y/.27)-.5)*2.); vec3 brick=mix(vec3(.27,.185,.15),vec3(.37,.27,.215),h21(vec2(floor(bx),cs)))*(.7+.6*f); brick=mix(brick,vec3(.36,.35,.32),max(step(.93,j.x),step(.80,j.y))*.8); alb=mix(alb,brick,hole); alb*=1.-.45*smoothstep(.600,.626,pk)*(1.-hole)*(1.-low*boards);
  float ck=abs(fbm2(uv0*.55+vec2(0.,9.))-.5); alb*=1.-.45*step(ck,.0045)*(1.-low*boards); alb*=mix(.60,1.,smoothstep(.0,1.1,y+g)); wet=.12;`,
BOARD: /* glsl */`
  // the same name on a painted board. uv: feet
  alb=mix(vec3(.15,.235,.215),vec3(.27,.23,.19),smoothstep(.55,.68,fbm2(uv0*vec2(1.4,5.)))*.7)*(.8+.4*n2(uv0*9.)); alb=mix(alb,vec3(.74,.72,.60),step(mariah((uv0-vec2(-2.21,-.40))/.80),0.)); wet=.4;`,
PAINT: /* glsl */`
  float g=fbm3(vL*vec3(.9,2.4,.9)+vSeed*9.), s=fbm3(vL*vec3(2.2,.22,2.2)+5.), bd=abs(fract((vL.x+vL.z)/.8)-.5)*2.;
  alb=tint*(.82+.3*g)*(bd>.9?.78:1.); alb=mix(alb,vec3(.30,.265,.23),smoothstep(.56,.66,g)); alb=mix(alb,vec3(.36,.21,.14),smoothstep(.55,.75,s)*.65); wet=.4;`,
TREE: /* glsl */`
  // uv.x runs out along a branch, uv.y across it; bark has uv.x below zero
  if(vUv.x<-3.2){ alb=mix(vec3(.205,.19,.175),vec3(.315,.31,.295),n2(vL.xz*1.3+vL.y*.7+vSeed*30.))*(.75+.5*n2(vL.xz*5.+vL.y*3.)); wet=.1; }          // dead limbs: darker than the trunk, and dull
  else if(vUv.x<-2.5){ float ta=atan(vL.x,vL.z)*2.4+vL.y*.10, g=fbm3(vL*vec3(3.,.35,3.)), ck=abs(n2(vec2(ta*3.,vL.y*.22+vSeed*30.))-.5), px=fwidth(vL.y)+fwidth(vL.x); alb=vec3(.50,.51,.495)*(.56+.72*g); alb*=mix(1.,.82+.34*n2(vec2(ta*11.,vL.y*.6)),smoothstep(.16,.04,px)); alb*=mix(mix(.36,.8,smoothstep(.05,.2,px)),1.,smoothstep(.0,.035,ck)); alb=mix(alb,vec3(.20,.175,.15)*(.6+.8*g),smoothstep(.65,.71,fbm3(vL*vec3(.7,.28,.7)+vSeed*40.))*.8); wet=.3; }          // silver wood, checked along a slow twist, with the last of the bark still on in patches
  else if(vUv.x<-1.5){ float mk=step(.66,n2(vec2(vL.y*2.6,atan(vL.x,vL.z)*1.6+vSeed*20.))); alb=mix(vec3(.66,.68,.64)*(.8+.3*fbm3(vL*2.)),vec3(.10,.10,.10),mk*.9); if(vUv.x<-2.2) alb=vec3(.235,.195,.185)*(.7+.6*n2(vL.xz*2.+vL.y)); wet=.2; }
  else if(vUv.x<0.){ alb=vec3(.215,.20,.185)*(.5+.8*fbm3(vL*vec3(2.5,.5,2.5))); wet=.3; }
  else { float w=1.-vUv.x*.8, v=abs(vUv.y-.5)*2., nd=n2(vec2(vUv.x*13.+vSeed*50.+vL.y,vL.y*1.7+vL.x)); if(v>w*(.35+.85*nd)||n2(vL.xz*3.1+vL.y*vec2(2.3,-1.7))>.80-.28*vUv.x) discard;
    alb=mix(vec3(.085,.125,.105),vec3(.20,.26,.205),vUv.x*.6+nd*.4)*(.75+.5*vSeed); nn=n; wet=.12;
    // near enough to touch, a bough is a brown stem with twigs swept forward on both sides, and short needles all along them
    float q=vUv.x*15.+(vUv.y>.5?.5:0.)+.5*n2(vec2(vUv.x*6.,vSeed*30.))-v*2.1, px=fwidth(vUv.x)*15.+fwidth(vUv.y)*4.; if(px<.62){ float f=abs(fract(q)-.5)*2., nl=fract(v*19.+f*1.7+h11(floor(q)+vSeed*70.)), fine=1.-smoothstep(.20,.62,px), open2=.38+.60*step(.42,nl)*(.7+.5*h11(floor(q)*3.1)+.3*(1.-vUv.x)); float stem=step(v,.055*(1.3-vUv.x));
      if(stem<.5&&f>mix(1.2,open2,fine)) discard; vec3 nc=mix(vec3(.10,.135,.10),vec3(.27,.325,.245),smoothstep(.15,.95,f)*.6+.5*h11(floor(q)+9.)*vUv.x); nc=mix(nc,vec3(.175,.135,.105),step(f,.13)); nc=mix(nc,vec3(.21,.165,.13),stem); alb=mix(alb,nc*(.72+.5*vSeed)*(.8+.4*nd),fine); } }`,
IRON: /* glsl */`
  // forged and cast iron left in salt air: black scale, brown rust creeping over it, orange where water sits, and runs below
  float k=vSeed*20., g=fbm3(vL*.8+k), f=fbm3(vL*2.6+k), s1=fbm3(vL*vec3(3.,.5,3.)+k), fine=1.-smoothstep(.05,.16,length(fwidth(vL))), p=mix(.5,n3(vL*9.+k),fine);
  float r=g*.66+f*.34+.16*(s1-.5)+.04*(1.-abs(n.y)); alb=mix(vec3(.118,.135,.142),vec3(.175,.185,.182),f)*(.88+.24*p);
  alb=mix(alb,vec3(.205,.145,.112)*(.74+.5*f),smoothstep(.46,.53,r)); alb=mix(alb,vec3(.315,.185,.112)*(.80+.4*p),smoothstep(.565,.61,r)); alb=mix(alb,vec3(.40,.26,.16),smoothstep(.655,.68,r)*.7);
  alb*=1.-.35*smoothstep(.64,.72,p)*step(.46,r); wet=.6;`,
TOWER: /* glsl */`
  // uv.x: feet around, uv.y: feet up. Granite blocks in courses.
  float cs=floor(uv0.y/1.55), x=uv0.x/3.1+.5*mod(cs,2.), id=h21(vec2(floor(x),cs)); vec2 j=vec2(abs(fract(x)-.5)*2.,abs(fract(uv0.y/1.55)-.5)*2.);
  float m=max(smoothstep(.93,.98,j.x),smoothstep(.86,.95,j.y)), st=fbm2(vec2(uv0.x*.33,uv0.y*.05)), g=fbm2(uv0*.9);
  alb=mix(vec3(.335,.36,.36),vec3(.455,.475,.465),id)*(.75+.5*g); alb*=1.-.4*m; alb*=mix(1.,.5,smoothstep(.42,.72,st)); alb=mix(alb,vec3(.20,.24,.17),smoothstep(16.,0.,uv0.y+g*14.-5.)*.6)*(.80+.16*n2(uv0*6.))*.90; wet=.15;`,
RUIN: /* glsl */`
  // the same granite after a hundred winters with no roof: paler where the rain runs, lichen on the faces, moss along the beds
  float cs=floor(uv0.y/1.55), x=uv0.x/3.1+.5*mod(cs,2.), id=h21(vec2(floor(x),cs)); vec2 j=vec2(abs(fract(x)-.5)*2.,abs(fract(uv0.y/1.55)-.5)*2.);
  float m=max(smoothstep(.93,.98,j.x),smoothstep(.86,.95,j.y)), st=fbm2(vec2(uv0.x*.33,uv0.y*.05)), g=fbm2(uv0*.9);
  alb=mix(vec3(.335,.36,.36),vec3(.455,.475,.465),id)*(.75+.5*g); alb*=1.-.4*m; alb*=mix(1.12,.74,smoothstep(.42,.72,st)); alb=mix(alb,vec3(.40,.44,.38),step(.62,n2(uv0*2.3+id*9.))*.35); alb=mix(alb,vec3(.185,.245,.15),clamp(m*.7+smoothstep(.50,.66,g)*.75,0.,.85)); alb*=vec3(.94,1.04,1.03)*(.84+.3*n2(uv0*6.)); wet=.15;`,
NET: /* glsl */`
  vec2 p=vUv*vec2(26.,17.); p+=(vec2(n2(p*.35),n2(p*.35+9.))-.5)*2.2; vec2 d=abs(fract(vec2(p.x+p.y,p.x-p.y)*.5)-.5); if(min(d.x,d.y)<.40&&max(d.x,d.y)<.42) discard;
  if(fbm2(vUv*5.)<.27) discard; alb=vec3(.27,.27,.21)*(.6+.7*n2(p*2.)); if(!gl_FrontFacing) nn=-n; wet=.3;`,
FLAT: /* glsl */`
  // plain things are never clean: blotches, damp streaks, and scuffs
  float g=fbm3(vL*2.2+vSeed*9.), f=fbm3(vL*8.+3.+vSeed*5.), st=fbm3(vL*vec3(7.,.9,7.)+8.); float fine=1.-smoothstep(.05,.18,length(fwidth(vL))); alb=tint*(.74+.40*g); alb*=mix(1.,.82,smoothstep(.50,.64,f)*fine); alb*=mix(1.,.82,smoothstep(.50,.64,st)*fine); alb*=1.+.14*smoothstep(.40,.33,f)*fine; if(!gl_FrontFacing) nn=-n; wet=.12;`,
BRASS: /* glsl */`
  // brass that nobody has polished: brown, pitted black, green where the salt sits, and bright only where hands have worn it
float k=vSeed*9., fine=1.-smoothstep(.04,.14,length(fwidth(vL))), g=fbm3(vL*1.5+k), f=mix(.5,fbm3(vL*5.+k),fine), w=fbm3(vL*vec3(4.,.5,4.)+k); alb=mix(vec3(.335,.265,.155),vec3(.205,.165,.112),smoothstep(.40,.66,g))*(.84+.32*f); alb*=1.-.30*smoothstep(.52,.64,w);
  alb=mix(alb,vec3(.150,.205,.178),smoothstep(.575,.64,g*.6+f*.4)*.85); alb=mix(alb,vec3(.10,.085,.065),smoothstep(.66,.72,f)*.7); alb*=1.+.22*smoothstep(.42,.34,g); alb*=tint/.4; wet=.35;`,
BLOCK: /* glsl */`
  // rough granite, laid in courses and limewashed long ago. Most of the lime has come away. uv0 is in feet.
  vec2 q=uv0+(vec2(n2(uv0*1.7),n2(uv0*1.7+9.))-.5)*.16; float cs=floor(q.y/1.3), wd=2.1+1.1*h11(cs+3.), bx=q.x/wd+h11(cs)*7., id=h21(vec2(floor(bx),cs)); vec2 j=vec2((.5-abs(fract(bx)-.5))*wd,(.5-abs(fract(q.y/1.3)-.5))*1.3); float e=min(j.x,j.y), g=fbm2(uv0*1.3), sp=n2(uv0*9.), f=fbm2(uv0*3.3+id*9.);
  alb=tint*mix(.66,1.02,id)*(.66+.62*g)*(.84+.32*sp)*(.85+.3*f); alb=mix(alb,alb*vec3(1.13,.97,.82),step(.66,h11(id*71.))*.8); alb*=mix(.50,1.,smoothstep(.02,.075,e)); alb*=1.+.16*smoothstep(.06,.10,j.y)*smoothstep(.24,.12,j.y)*step(.5,fract(q.y/1.3));
  float lime=smoothstep(.50,.56,fbm2(uv0*.55+4.)*.65+f*.35); alb=mix(alb,(tint+.12)*vec3(1.04,1.,.92)*(.78+.34*g),lime*.62); alb*=mix(1.,.55,smoothstep(.5,.72,fbm2(vec2(uv0.x*.4,uv0.y*.07)))); alb=mix(alb,vec3(.17,.205,.14)*(.7+.6*f),smoothstep(.60,.72,g+.16*smoothstep(33.,30.,uv0.y))*.6); wet=.14;`,
CAVE: /* glsl */`
  // broken bedrock: flat faces where it split, beds of darker stone, water running down it, and weed up to where the tide reaches
  vec3 fn=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(fn,cameraPosition-vW)<0.) fn=-fn; nn=normalize(fn+.35*(vec3(n2(vW.yz*2.3),n2(vW.xz*2.3),n2(vW.xy*2.3))-.5)); vec3 q=vW+vec3(fbm3(vW*.5)*1.6); float bed=fract(q.y*.34+q.x*.07), bi=floor(q.y*.34+q.x*.07), g=fbm3(vW*.9), f=fbm3(vW*3.1+9.), sp=n2(vW.xy*7.+vW.z*9.);
  alb=mix(vec3(.225,.235,.23),vec3(.40,.395,.36),h11(bi+4.)*.55+g*.45)*(.62+.55*f)*(.86+.28*sp); alb*=mix(.50,1.,smoothstep(.0,.07,bed)); float k=abs(fbm3(vW*.42+14.)-.5); alb*=mix(.48,1.,smoothstep(.0,.010,k)); float run=smoothstep(.50,.66,fbm3(vec3(vW.x*.9,vW.y*.10,vW.z*.9)+5.)); alb*=1.-.42*run*(1.-abs(nn.y));
  float tide=smoothstep(5.6,4.2,vW.y+g*1.6)*step(-1.,vW.y)*step(vW.y,40.); alb=mix(alb,mix(vec3(.085,.105,.06),vec3(.17,.185,.10),f),tide*smoothstep(.36,.52,f+.2*tide)*.9); alb=mix(alb,vec3(.46,.46,.42),tide*step(.80,n2(vW.xz*5.+vW.y*6.))*.5*(1.-.85*smoothstep(.5,.9,nn.y))); if(dado>.0) alb=mix(alb,vec3(dot(alb,vec3(.333)))*vec3(1.06,1.03,.94),.5)*dado; wet=.25+.9*run+.6*tide;`,
MARK: /* glsl */`
  // the mark: a diamond with an eye in it, an arrow over it, and three lines under
  vec2 p=(vUv-.5)*vec2(2.8,4.2), w=p+(vec2(n2(p*3.+vSeed*9.),n2(p*3.+7.))-.5)*.07; w.x=abs(w.x); float d=9.; vec2 A,B2,e,l;
  #define SEG(a,b) A=a; B2=b; e=w-A; l=B2-A; d=min(d,length(e-l*clamp(dot(e,l)/dot(l,l),0.,1.)))
  SEG(vec2(0.,.62),vec2(1.,0.)); SEG(vec2(1.,0.),vec2(0.,-.62)); SEG(vec2(0.,.62),vec2(0.,1.5)); SEG(vec2(.5,1.1),vec2(0.,1.5)); SEG(vec2(.45,-.9),vec2(.45,-1.6)); SEG(vec2(0.,-.62),vec2(0.,-1.8)); d=min(d,max(0.,length(w)-.12));
  float g=fbm2(p*2.4+vSeed*7.), ww=.062+.035*(g-.5), cut=smoothstep(ww+.012,ww-.012,d), lip=step(d,ww+.05+.05*n2(p*9.))*(1.-cut); if(cut<.5&&(lip<.5||n2(p*7.+3.)<.42)) discard; alb=cut>.5?tint*(.16+.22*smoothstep(0.,ww,d)+.12*g):tint*(1.05+.5*g); if(!gl_FrontFacing) nn=-n; wet=.2;`,
CARVING: /* glsl */`
  // the map from carving.js, cut into the rock: uArt is white where the stone is cut away. Old, worn smooth in places, and green where the sea reaches
  vec2 p=vec2(vUv.x*7.,vUv.y*3.4), px=vec2(1./560.,1./272.), uv=vUv+(vec2(n2(p*3.1),n2(p*3.1+7.))-.5)*.0025; float ed=min(min(p.x,7.-p.x),min(p.y,3.4-p.y))+(fbm2(p*1.6)-.5)*1.1; if(ed<.10) discard;
  float c0=texture2D(uArt,uv).r, cx=texture2D(uArt,uv+vec2(px.x*1.5,0.)).r-texture2D(uArt,uv-vec2(px.x*1.5,0.)).r, cy=texture2D(uArt,uv+vec2(0.,px.y*1.5)).r-texture2D(uArt,uv-vec2(0.,px.y*1.5)).r, ring=max(max(texture2D(uArt,uv+vec2(px.x*3.,0.)).r,texture2D(uArt,uv-vec2(px.x*3.,0.)).r),max(texture2D(uArt,uv+vec2(0.,px.y*3.)).r,texture2D(uArt,uv-vec2(0.,px.y*3.)).r));
  float g=fbm2(p*1.3), f=n2(p*8.), worn=.55+.45*smoothstep(.66,.42,fbm2(p*.9+4.)), cut=c0*worn, lip=max(0.,ring-c0)*worn;
  alb=mix(vec3(.29,.30,.285),vec3(.44,.435,.395),g)*(.72+.45*f); alb*=1.-.78*cut; alb+=.12*lip; alb=mix(alb,vec3(.10,.125,.07),smoothstep(1.10,.40,p.y+g*.6)*.65); alb*=mix(1.,.6,smoothstep(.10,.28,.40-ed)); nn=normalize(n+vec3(cx,cy,0.)*-1.6*worn); wet=.5;`,
STAIN: /* glsl */`
  // something spilled, and what ran from it. tint: its color. boards: 1 if it ran down a wall
  vec2 q=vUv-.5; float g=fbm2(vUv*4.+vSeed*40.), b=boards>.5?smoothstep(.0,.75,vUv.y)*(.35+n2(vec2(vUv.x*15.+vSeed*30.,vUv.y*.8)))-.45*abs(q.x)*2.:1.-length(q)*2.1; float a=b+(g-.5)*1.1; if(a<.34) discard; alb=tint*(.55+.7*g)*mix(1.,.6,smoothstep(.34,.40,a)*step(a,.46)); if(!gl_FrontFacing) nn=-n; wet=.6;`,
RUNS: /* glsl */`
  // blood that ran down a stone face long ago and dried there: a thin crust along the top edge, then separate runs, some short, some long
  float w=vUv.x*tint2.x+.35*n2(vec2(vUv.x*3.,vUv.y*4.+vSeed*9.)), id=floor(w), h=h11(id+vSeed*70.), up=1.-vUv.y, len=.10+.95*h*h*h+.10*n2(vec2(id*3.,2.)), x=abs(fract(w)-.5+.22*(h11(id+5.)-.5)), wide=mix(.40,.16,smoothstep(0.,len,up))*(.5+.6*h11(id+8.)), crust=tint2.y*(.5+.9*n2(vec2(vUv.x*9.,vSeed*20.)));
  if(!(up<crust||(up<len&&x<wide))||n2(vUv*vec2(40.,26.))<.20) discard; alb=tint*(.70+.6*n2(vUv*vec2(30.,9.)))*mix(1.,.72,smoothstep(.0,wide,wide-x)); if(!gl_FrontFacing) nn=-n; wet=.25;`,
IVY: /* glsl */`
  vec2 q=vUv*tint.xy; float id; vec4 l=stones(q*2.2,id); if(l.x>.46||fbm2(q*.35+vSeed*20.)<.36+.16*vUv.y) discard; alb=mix(vec3(.11,.15,.09),vec3(.27,.31,.20),id)*(1.2-l.x); if(!gl_FrontFacing) nn=-n; wet=.25;`,
POOL: /* glsl */`
  float w=fbm2(vW.xz*.6+uTime*.12); alb=vec3(.020,.034,.038)+.018*step(.6,w);          /* black water, as in a sea cave (Dallin) */ nn=normalize(vec3((w-.5)*.6,1.,(fbm2(vW.zx*.7-uTime*.1)-.5)*.6)); wet=.75; vec2 gq=vW.xz*vec2(1.1,3.2)+vec2(w*3.,uTime*.25); float near=1.-smoothstep(9.,20.,distance(vW,cameraPosition)), gl=n2(gq), patch_=step(.48,n2(gq*.31+9.)), rp=n2(vW.xz*vec2(2.6,8.5)+vec2(w*5.,uTime*.5)), fine=n2(vW.xz*vec2(6.,17.)+vec2(uTime*.4,w*7.));
  alb+=vec3(.085,.11,.11)*step(.71,gl)*patch_*(1.-near); alb+=near*vec3(.012,.018,.018)*(step(.52,rp)-step(rp,.30)); alb+=near*vec3(.075,.095,.09)*step(.64,gl)*patch_*step(.60,rp)*step(.42,fine);      // far off a glint is one fleck. Close by, it breaks up along the ripples.
  alb+=vec3(.02,.028,.028)*(1.-near)*step(abs(fract(vW.x*.16+vW.z*.42+w*2.6-uTime*.05)-.5),.055);`,
FIRE: /* glsl */`
  // burning wood: separate tongues that climb, lean, split, and tear loose at the top, rooted raggedly in the logs. Each sheet has its own seed in tint.x; tint.y is 1 if it throws sparks.
  // uKindle runs 0 to 1 as a new fire takes: one small flame low in the kindling, then wider and taller.
  float sd=tint.x*37., t12=floor(uTime*12.+.01)/12., t=t12+sd, y=vUv.y, kd=uKindle, x=(vUv.x-.5)*2./(.24+.76*smoothstep(.04,.85,kd)), heat=0.; vec2 fp=fwidth(vUv);          // held twelve frames a second
  x+=(n2(vec2(y*2.4-t*1.9,sd))-.5)*.8*y+(n2(vec2(y*6.-t*3.6,sd+9.))-.5)*.26*y;
  float pk=n2(vec2(x*2.7+sd,t*.8)), pk2=n2(vec2(x*6.8-sd,t*1.9)), tall=(.24+.76*smoothstep(.05,1.,kd))*(.20+1.0*pk*(.45+.85*pk2))*(1.-pow(min(abs(x),1.),2.2));
  // the grain of it runs upward and is carried up, shouldered sideways by slower eddies, and folds into filaments: so tongues split and tear, they don't wobble
  float ed=(n2(vec2(x*1.8+sd,y*1.6-t*1.3))-.5)*.9, q=fbm2(vec2(x*4.4+sd+ed,y*2.3-t*2.7)), lick=1.-abs(2.*n2(vec2(x*5.2-sd+ed*1.6,y*2.6-t*2.1))-1.);
  heat=1.-y/max(tall,.001); heat+=((q-.5)*1.9+(lick*lick-.35)*.45)*smoothstep(.0,.32,y); heat*=smoothstep(1.,.55,abs(x)); heat*=smoothstep(-.005,.07+.10*n2(vec2(x*8.+sd,t*.6)),y);
  heat+=(h21(floor(gl_FragCoord.xy))-.5)*.07;
  vec3 fc=heat>.84?vec3(1.,.95,.76):heat>.70?vec3(1.,.87,.52):heat>.56?vec3(.99,.74,.32):heat>.43?vec3(.95,.57,.18):heat>.31?vec3(.86,.41,.11):heat>.21?vec3(.68,.27,.08):heat>.13?vec3(.46,.16,.06):vec3(.27,.09,.05);
  bool on=heat>.08&&y<.97; if(tint.y>.5&&kd>.6) for(int i=0;i<7;i++){ float j=float(i), life=fract(t12*(.28+.13*h11(j+3.))+h11(j+7.)), run=floor(t12*(.28+.13*h11(j+3.))+h11(j+7.)); vec2 at=vec2(.5+(h11(j+run*3.1)-.5)*.5+.10*sin(life*9.+j*2.)*life,.25+life*.74); if(abs(vUv.x-at.x)<fp.x*.6&&abs(vUv.y-at.y)<fp.y*.6&&h11(run+j*5.)>.35){ on=true; fc=life<.5?vec3(.99,.74,.34):vec3(.80,.34,.10); } }
  if(!on) discard; over=fc; wet=0.;`,
EMBER: /* glsl */`
  // wood burned to charcoal: black, split into small blocks, gray ash on top, and red heat breathing in the cracks
  float id; vec4 k=stones(vUv*vec2(9.,8.)*tint.x+vSeed*7.,id); float hot=fbm3(vW*1.5+vec3(0.,-uTime*.22,uTime*.13)), ash=smoothstep(.1,.8,n.y)*smoothstep(.35,.6,fbm3(vL*5.+4.)); alb=mix(vec3(.065,.06,.06)*(.7+.8*id),vec3(.36,.35,.34),ash*.75); alb=mix(vec3(.20,.155,.11)*(.65+.7*id),alb,smoothstep(.2,.95,uKindle)); wet=0.;
  float e=(1.-smoothstep(.02,.13,k.y))*smoothstep(.40,.72,hot+.14*tint.y)*(.5+.5*smoothstep(.5,-.4,n.y)+.4*tint.y)+tint.y*.42*smoothstep(.40,.66,hot)*step(.35,id); e*=(1.-.6*ash)*smoothstep(.3,1.,uKindle); if(e>.22) over=e>.80?vec3(.98,.68,.28):e>.56?vec3(.86,.38,.11):e>.36?vec3(.58,.18,.07):vec3(.30,.09,.05);`,
GLOW: /* glsl */`
  over=tint; wet=0.;`,
SAND: /* glsl */`
  alb=wetSand(vW.xz,1.)*1.04; vec4 pb=pebbles(vW.xz*8.,.10); alb*=1.+.4*min(pb.z,0.); alb=mix(alb,pebbleTint(pb.w)*(.7+.4*pb.z),step(.001,pb.z)); wet=.5;`,
FISH: /* glsl */`
  // a herring: blue-black along the back, silver below, and raw where it has been bitten (tint.x is how much)
  float up=n.y, g=n3(vL*26.+vSeed*9.), raw=fbm3(vL*5.5+vSeed*40.); alb=mix(vec3(.60,.64,.63),vec3(.16,.22,.24),smoothstep(.05,.55,vL.y*3.+g*.16)); alb*=.84+.3*g; alb=mix(alb,vec3(.34,.055,.045)*(.6+.8*g),step(1.-tint.x,raw)); wet=.9;`,
COD: /* glsl */`
  // the head of a cod, cut off behind the gills. uv is the side view, snout at +x. Olive and spotted above, pale below, the eye gone cloudy, and raw at the neck. uv.x below -1 is the neck itself, uv.y out from the backbone.
  vec2 p=vUv; float g=n3(vL*21.+vSeed*9.), b=n3(vL*7.+vSeed*30.); 
  if(p.x<-1.){ float r=p.y; alb=mix(vec3(.36,.075,.06),vec3(.17,.035,.035),b)*(.65+.7*g); alb=mix(alb,vec3(.58,.50,.42),step(r,.17)); alb=mix(alb,vec3(.13,.03,.03),step(r,.07)); wet=.8; }
  else { vec3 back=mix(vec3(.27,.275,.215),vec3(.40,.395,.30),b), pale=vec3(.66,.65,.58)*(.86+.22*g); alb=mix(pale,back,smoothstep(-.10,.12,p.y+(b-.5)*.14)); alb=mix(alb,alb*.62,step(.66,n3(vL*24.+vSeed*17.))*step(.0,p.y));
    float gill=length((p-vec2(.10,-.06))*vec2(1.,.86)), inn=length((p-vec2(.16,-.07))*vec2(1.,.9)); alb*=mix(1.,.30,step(abs(gill-.42),.020)*step(p.x,-.02)); alb*=mix(1.,.55,step(abs(inn-.29),.014)*step(p.x,.02)); alb*=mix(1.,.72,step(.44,gill)*step(p.x,-.05));
    float lip=abs(p.y+.115+.16*(.62-p.x)); alb=mix(alb,vec3(.50,.43,.36),step(lip,.030)*step(.22,p.x)*.7);
    float e=length((p-vec2(.285,.135))*vec2(1.,1.1)); alb=mix(alb,alb*.5,step(e,.108)); alb=mix(alb,vec3(.40,.375,.27),step(e,.092)); alb=mix(alb,mix(vec3(.20,.23,.235),vec3(.44,.48,.47),step(.0,p.y-.135+(b-.5)*.1)),step(length(p-vec2(.29,.137)),.066));
    float raw=step(p.x,-.40+.16*(n2(vec2(p.y*15.,vSeed*40.))-.4)); alb=mix(alb,vec3(.33,.065,.05)*(.6+.8*g),raw); alb=mix(alb,alb*vec3(.78,.36,.32),step(.60,n3(vL*6.+vSeed*50.))*step(p.x,-.02)*.7); wet=.75; }`,
MOUTH: /* glsl */`
  // the inside of a fish's mouth
  alb=mix(vec3(.30,.16,.14),vec3(.07,.035,.035),smoothstep(.45,.0,vUv.x)); wet=.5;`,
BLOOD: /* glsl */`
  // spilled blood, thinned by rain: thick and dark in the middle, broken at the edges
  vec2 q=vUv*2.-1.; float g=fbm2(vUv*4.5+vSeed*30.), e=length(q)+(g-.5)*1.5; if(e>.82) discard; alb=mix(vec3(.11,.022,.02),vec3(.20,.065,.055),smoothstep(.35,.82,e)); if(e>.6&&n2(vW.xz*9.)>.55) discard; wet=.55;`,
PAPER: /* glsl */`
  // old rag paper: browned at the edges, one damp stain, and lines of faded ink
  vec2 q=vUv; float g=n2(q*vec2(5.,6.)+vSeed*20.), e=min(min(q.x,1.-q.x),min(q.y,1.-q.y)), st=length(q-vec2(.7,.3)+(g-.5)*.2); alb=tint*(.86+.2*n2(q*40.)); alb=mix(alb,tint*vec3(.62,.52,.42),smoothstep(.16,.0,e+(g-.5)*.12)); alb*=mix(1.,.84,smoothstep(.27,.25,st)); alb*=mix(1.,.80,smoothstep(.02,.0,abs(st-.26)));
  float ly=q.y*13., row=floor(ly), word=step(.34,n2(vec2(q.x*22.,row*7.+vSeed*50.))), len=.60+.28*h11(row+floor(vSeed*30.)); alb=mix(alb,vec3(.17,.15,.14),step(.30,fract(ly))*step(fract(ly),.62)*word*step(.12,q.x)*step(q.x,len)*step(1.,row)*step(row,11.)*.72); if(!gl_FrontFacing) nn=-n; wet=.05;`,
HIDE: /* glsl */`
  // sea-soaked leather: near black where it is wet, gray and cracked where it has bent, with salt drying in the creases
  float g=fbm3(vL*2.6+vSeed*9.), ck=abs(fbm3(vL*vec3(5.,12.,5.)+vSeed*4.)-.5), sc=fbm3(vL*9.+30.); alb=tint*(.60+.75*g); alb*=mix(.50,1.,smoothstep(.0,.035,ck)); alb=mix(alb,vec3(.37,.355,.32),smoothstep(.60,.70,sc)*.55); if(!gl_FrontFacing){ nn=-n; alb*=.35; } wet=.85;`,
TORN: /* glsl */`
  // the back of the skipper's oilskin. u goes around him, 0.5 down the spine. v is 0 at the hem and 1 at the collar.
  vec2 p=vec2((vUv.x-.5)*6.4,vUv.y*4.2); float g=fbm3(vL*1.7), fo=fbm3(vec3(p.x*2.6+p.y*.5,p.y*.9,3.)); alb=tint*(.62+.6*g)*mix(.74,1.15,smoothstep(.34,.64,fo)); float seam=min(abs(p.x),abs(p.y-3.25-.10*cos(p.x*2.))); alb*=mix(.45,1.,smoothstep(.015,.05,seam)); alb+=.045*smoothstep(.10,.06,seam)*smoothstep(.04,.07,seam);
  float run=0., wetb=0.;
  for(int i=0;i<4;i++){ float fi=float(i), t=clamp((3.35-.12*fi-p.y)/(1.95-.16*abs(fi-1.5)),0.,1.), mid=-1.0+fi*.50+t*.42+.05*sin(t*9.+fi*2.)+.05*(n2(vec2(p.y*5.,fi*7.))-.5), w=.20*pow(sin(3.1416*pow(t,.75)),.6)*(1.-.12*abs(fi-1.5))+.035*(n2(vec2(p.y*13.,fi*3.))-.5), d=abs(p.x-mid); if(t<=0.||t>=1.) w=-1.;
    float side=sign(p.x-mid); if(d<w+.075&&w>0.){ alb=side>0.?tint*2.6+vec3(.05,.045,.03):tint*.35; }
    if(d<w){ float k=d/w, m=n2(vec2(p.x*16.,p.y*22.)); alb=mix(vec3(.46,.075,.055),vec3(.17,.025,.022),smoothstep(.25,.75,k+.45*(m-.5))); if(k<.35&&m>.62) alb=vec3(.60,.25,.19); if(side<0.&&k>.55) alb=vec3(.035,.012,.012); }
    float ey=3.35-.12*fi-1.95+.16*abs(fi-1.5), ex=-1.0+fi*.50+.42, dx=abs(p.x-ex-.05*sin(p.y*5.+fi)), drip=step(p.y,ey+.15)*smoothstep(.075,.02,dx+.02*n2(vec2(p.y*9.,fi)))*step(ey-1.0-.5*h11(fi+3.),p.y); run=max(run,drip); wetb=max(wetb,smoothstep(.34,.0,d-w)*step(0.,w)*.6); }
  alb=mix(alb,vec3(.19,.04,.032),max(run*.9,wetb*smoothstep(.40,.62,fbm2(p*3.)+.1))); if(!gl_FrontFacing){ nn=-n; alb*=.4; } wet=.7;`,
ROPE: /* glsl */`
  // laid rope: three strands twisted together. uv: once along, once round
  float tw=abs(fract(uv0.x*18.+uv0.y*1.5)-.5)*2., f=n2(vL.xy*26.+vL.z*19.); alb=tint*mix(.42,1.12,smoothstep(.05,.55,tw))*(.78+.4*f); wet=.45;`,
RAG: /* glsl */`
  // a rug braided out of old clothes, coiled from the middle and gray with boots
  vec2 p=vL.xy; float r=length(p)*2.9, k=floor(r), t=fract(r), a=atan(p.y,p.x)/6.2832+.5, s=h11(k*7.3+1.7); alb=s<.34?vec3(.36,.315,.26):s<.58?vec3(.30,.16,.135):s<.80?vec3(.205,.235,.24):vec3(.43,.405,.34);
  float br=abs(fract(a*floor((k+.5)*9.)+t*.7)-.5)*2.; alb*=(.80+.26*smoothstep(.15,.5,br))*(1.-.34*smoothstep(.74,1.,abs(t-.5)*2.)); float g=fbm2(p*1.1+4.); alb=mix(alb,vec3(.22,.20,.17),.15+.5*smoothstep(.47,.64,g));`,
PHOTO: /* glsl */`
  // a snapshot off a box camera, gone brown: a woman in a pale summer dress and a straw hat on a lawn, squinting into the sun, with a small dog on a lead. Faded at the edges, with a thumb's grease on one corner.
  vec2 p=(floor(vUv*vec2(54.,76.))+.5)/vec2(54.,76.); p.x*=.71; float g=h21(p*91.), l; float tr=fbm2(p*vec2(9.,7.)+3.);
  l=p.y>.60+.02*n2(vec2(p.x*9.,1.))?mix(.10,.28,smoothstep(.40,.64,tr)):.40+.16*(n2(p*vec2(60.,26.))-.5)-.10*smoothstep(.30,.0,p.y);          // a hedge, out of focus, and mown grass
  if(p.y>.79+.10*sin(p.x*7.+1.)+.07*tr) l=.84; if(p.x>.50&&p.y>.53&&p.y<.88-.5*(p.x-.50)){ l=.68-.12*step(.6,fract(p.y*26.)); if(abs(p.x-.61)<.035&&p.y>.62&&p.y<.76) l=abs(p.x-.61)<.005||abs(p.y-.69)<.006?.74:.22; }          // the corner of a clapboard house
  vec2 w=p-vec2(.31,.0); float sh=step(length((p-vec2(.44,.135))*vec2(.5,3.2)),.062); l=mix(l,.16,sh);
  float y=w.y, hw=y<.14?0.:y<.44?mix(.094,.045,(y-.14)/.30):y<.64?mix(.045,.064,(y-.44)/.20):0.; if(y>.60) hw*=sqrt(max(0.,1.-pow((y-.60)/.045,2.)));
  if(abs(abs(w.x)-.026)<.013&&y>.085&&y<.15) l=.22; if(abs(abs(w.x-.004)-.030)<.018&&y>.075&&y<.097) l=.13;          // dark stockings and shoes
  if(abs(w.x)<hw){ float fold=sin(w.x*(y<.44?150.:90.)+y*9.); l=.98-.20*smoothstep(-.01,.06,w.x)-(y<.44?.13*step(.45,fold):0.); if(abs(y-.43)<.012) l=.40; if(y<.16) l-=.06; }
  { vec2 a=w-vec2(-.075,.50); float d=abs(a.x+.12*(a.y)); if(d<.017&&a.y>-.13&&a.y<.10) l=a.y<-.02?.72:.80; a=w-vec2(.078,.52); d=abs(a.x-.10*(.08-a.y)); if(d<.017&&a.y>-.15&&a.y<.08) l=a.y<-.04?.62:.70; }
  if(abs(w.x)<.015&&y>.63&&y<.67) l=.60; { vec2 h=(w-vec2(0.,.705))/vec2(.036,.047); if(length(h)<1.) l=h.y>.15?.42:.76-.16*step(.2,h.x); if(length(h-vec2(0.,.1))<1.15&&abs(h.x)>.72&&h.y<.5) l=.20; if(abs(h.y+.02)<.12&&abs(abs(h.x)-.38)<.17) l=.26; if(abs(h.y+.55)<.09&&abs(h.x)<.28) l=.34; }
  { vec2 b=(w-vec2(0.,.738))/vec2(.086,.014); if(length(b)<1.) l=b.y<-.2?.34:.80; b=(w-vec2(0.,.757))/vec2(.041,.034); if(length(b)<1.&&b.y>-.3) l=b.y<.12?.16:.84-.12*step(.2,b.x); }          // the hat and its band
  { vec2 d=p-vec2(.50,.135); if(length(d/vec2(.052,.026))<1.) l=d.y>.004?.80:.60; if(d.x<-.012&&d.x>-.05&&d.y>-.01&&d.y<.03) l=.22; if(length((d-vec2(-.052,.032))/vec2(.026,.022))<1.) l=d.x<-.055?.78:.20; if(length(d-vec2(-.077,.026))<.011) l=.10; if((abs(d.x+.035)<.008||abs(d.x-.033)<.008||abs(d.x+.016)<.006)&&d.y<-.01&&d.y>-.056) l=.74; if(abs(d.x-.055-.3*d.y)<.008&&d.y>.005&&d.y<.052) l=.80; }          // a terrier, one ear up
  { vec2 q=p-vec2(.40,.37); float t=clamp((p.x-.395)/.055,0.,1.); if(p.x>.395&&p.x<.45&&abs(p.y-mix(.37,.165,t*t*.5+t*.5))<.007) l=.16; }
  l=mix(.50,l,.98)+(g-.5)*.05; float e=min(min(p.x,.71-p.x),min(p.y,1.-p.y)); l=mix(l,.70,.45*smoothstep(.10,.0,e+.05*tr)); l=mix(l,.36,.45*step(length((p-vec2(.65,.07))*vec2(1.2,1.)),.085)*step(.25,fract(length(p-vec2(.66,.05))*55.)));
  alb=e<.022?vec3(.62,.575,.47):mix(vec3(.085,.062,.045),vec3(.92,.83,.65),clamp(l,0.,1.)); wet=.1;`,
PLAQUE: /* glsl */`
  // an engraved brass plate: hands have polished the high metal, and the cut lines hold the dirt. Verdigris creeps in from the edges, and the engraving is nearly rubbed away in places.
  vec2 q=vUv*vec2(6.5,1.), e=min(q,vec2(6.5,1.)-q); float f=fbm2(q*3.+3.), g=fbm2(q*9.+8.), scr=step(.80,n2(vec2(q.x*2.+q.y*5.,q.y*60.+q.x*9.))), a=texture2D(uArt,vUv).r*(1.-.55*smoothstep(.55,.70,fbm2(q*1.3+21.))), hi=texture2D(uArt,vUv+vec2(-1./260.,1./40.)).r;
  float close=1.-smoothstep(.0065,.011,fwidth(vUv.x)); a*=mix(.35,1.,close); alb=mix(vec3(.80,.62,.33),vec3(.50,.385,.22),smoothstep(.38,.62,f))*(.84+.32*g); alb*=1.+.14*scr; alb=mix(alb,vec3(.27,.35,.285),smoothstep(.50,.34,f*.5+min(e.x,e.y)*1.5+.06)*.75); alb=mix(alb,alb*1.45,hi*(1.-a)*.5); alb=mix(alb,vec3(.06,.05,.038),a*.9); wet=.35;`,
PICT: /* glsl */`
  // a pixel-art picture made from a real reference (art/*.py), lying in the scene and lit like everything else: clear where the picture is
  vec4 t=texture2D(uArt,vUv); if(t.a<.5) discard; alb=t.rgb*tint; wet=0.;`,
NOTED: /* glsl */`
  // brown backing card with somebody's handwriting on it, in ink that's gone rusty
  float f=fbm2(vUv*vec2(7.,10.)+4.), k=fbm2(vUv*vec2(60.,22.)); alb=tint*(.78+.30*f)*(.90+.20*k); alb=mix(alb,vec3(.085,.06,.05),step(.4,texture2D(uArt,vUv).r)*.92);`,
SCRIBED: /* glsl */`
  // a brass disc with the wheel marked out on it: rings, a line for every tooth, and a punch mark where each gap starts. Turned on a lathe, then handled with wet fingers.
  vec2 k=vUv*2.-1.; float r=length(k), a=atan(k.y,k.x)/6.2832*48., f=fbm2(k*2.6+5.), t=abs(fract(a)-.5); alb=tint*(.72+.5*f)*(.90+.16*step(.5,fract(r*21.+f*.6))); alb=mix(alb,vec3(.20,.27,.21),.5*smoothstep(.58,.66,fbm2(k*4.+9.)));
  float ln=step(abs(r-.80),.014)+step(abs(r-.955),.010)+step(abs(r-.28),.014)+step(t,.07)*step(.80,r)*step(r,.955); alb=mix(alb,vec3(.085,.065,.05),min(ln,1.)*.85); alb=mix(alb,tint*2.1,step(abs(r-.822),.010)*.5); if(r<.115) alb=vec3(.02); else if(r<.145) alb=tint*1.9; wet=.45;`,
CHAR: /* glsl */`
  // where lightning burned a tree hollow: a torn black split, a lip of checked charcoal, and scorching that runs up the grain
  float x=(vUv.x-.5)*2., y=vUv.y, gr=n2(vec2(x*9.,y*2.2)), rg=n2(vec2(x*3.,y*9.)), mid=(n2(vec2(y*4.,3.))-.5)*.34, w=.36*pow(max(0.,sin(3.1416*clamp((y-.05)/.70,0.,1.))),.6)*(.72+.6*n2(vec2(y*11.,7.))), d=abs(x-mid)-w;
  float scorch=d-.16-.34*gr*(1.-y*.5)-.10*rg; if(scorch>0.||y>.97-.25*gr) discard; if(scorch>-.10&&fract((floor(gl_FragCoord.x)+floor(gl_FragCoord.y))*.5)<.25) discard;
  float ck=max(step(.82,fract(x*11.+rg*.6)),step(.84,fract(y*34.+gr*1.5))); alb=mix(vec3(.17,.155,.14),vec3(.075,.07,.068),smoothstep(.0,-.16,scorch))*(.7+.6*gr); alb=mix(alb,vec3(.05,.047,.045),ck*step(d,.16)); if(d<.0) alb=vec3(.016,.014,.014)+vec3(.045,.038,.032)*step(.70,n2(vec2(x*14.,y*5.)))*step(-.10,d); if(abs(d)<.022&&gr>.45) alb=vec3(.25,.235,.21); wet=.2;`,
EARTH: /* glsl */`
  // torn-up ground: black peat over gray clay, small stones, threads of root, and on the side that was the forest floor, moss and needles
  float g=fbm3(vL*.55+3.), f=fbm3(vL*2.6), st=n2(vL.xy*3.1+vL.z*2.), th=abs(fbm3(vec3(vL.x*2.2,vL.y*.5,vL.z*2.2)+9.)-.5); alb=mix(vec3(.085,.072,.058),vec3(.205,.165,.125),smoothstep(.38,.66,g+.25*(f-.5))); alb=mix(alb,vec3(.235,.235,.22),smoothstep(.60,.68,fbm3(vL*.8+20.))*.8); alb*=.65+.7*f; alb=mix(alb,vec3(.36,.365,.35)*(.7+.5*f),step(.80,st)); alb=mix(alb,vec3(.27,.20,.14),step(th,.018)*.8);
  float top=smoothstep(.25,1.2,vL.z+(g-.5)*2.)*dado; alb=mix(alb,mix(vec3(.12,.15,.07),vec3(.235,.265,.13),f)*(.75+.5*st),top); wet=.35;`,
// a drawing in brown ink and wash: every tone between paper and ink, on foxed paper
WASH: /* glsl */`
  float f=fbm2(vUv*vec2(5.,4.)+tint.r*90.), k=fbm2(vUv*vec2(60.,44.)), a=texture2D(uArt,vUv).r; alb=tint*(.84+.20*f)*(.94+.12*k); alb*=1.-.22*smoothstep(.60,.74,fbm2(vUv*vec2(7.,5.)+31.)); vec2 e=min(vUv,1.-vUv); alb*=.80+.20*smoothstep(0.,.05,min(e.x,e.y)); alb=mix(alb,vec3(.075,.050,.036),a*.95);`,
SKETCH: /* glsl */`
  // a naturalist's drawing in brown ink: a fish seen from the side, a few notes under it, the paper foxed and curling
  vec2 q=(vUv-.5)*vec2(2.,2.), o; float id=fract(vSeed*37.7); q.x*=id>.5?1.:-1.; float w=.62, bx=q.x/w, body=.30*sqrt(max(1.-bx*bx,0.))*(.75+.45*id)*(1.-.35*bx), y=q.y-.18, ink=0., in1=step(abs(y),body)*step(abs(bx),1.);
  ink=max(ink,step(abs(abs(y)-body),.035)*step(abs(bx),1.)); float tx=q.x-w*.93; ink=max(ink,step(0.,tx)*step(tx,.24)*step(abs(abs(y)-tx*(.8+.5*id)),.035)); ink=max(ink,step(abs(tx-.24),.02)*step(abs(y),.24*(.8+.5*id))); ink=max(ink,step(length(vec2(q.x+w*.72,y-.05)),.05));
  ink=max(ink,in1*step(.1,q.x+w*.5)*step(.80,fract(q.x*11.+abs(y)*5.))*step(y,.03)*.7); ink=max(ink,step(abs(q.x+w*.42-.12*y),.022)*step(abs(y),body*.7)); ink=max(ink,step(abs(y-body-.11+.5*abs(q.x)*.4),.022)*step(abs(q.x),.28));
  float ln=floor((q.y+.95)/.15); ink=max(ink,step(q.y,-.42)*step(-.9,q.y)*step(.6,fract((q.y+.95)/.15))*step(abs(q.x),.6+.2*h11(ln+id*9.))*step(.28,h21(vec2(floor(q.x*14.),ln))));
  if(boards>.5){ vec2 c=(vUv-.5)*vec2(2.6,1.9)+vec2(.42,0.); float r=length(c), t=atan(c.y,c.x), tooth=.62+.05*sign(sin(t*24.)); ink=step(abs(r-tooth),.022); ink=max(ink,step(abs(abs(sin(t*24.)))*r,.03)*step(abs(r-.62),.06)); ink=max(ink,step(abs(r-.47),.016)); ink=max(ink,step(abs(r-.13),.018)); ink=max(ink,step(abs(abs(sin(t*2.5))*r-.07),.014)*step(.13,r)*step(r,.47));
    ink=max(ink,step(abs(c.y),.008)*step(abs(c.x),.8)*step(.3,fract(c.x*9.))); vec2 m=c-vec2(1.12,0.); float l=floor(m.y/.17); ink=max(ink,step(abs(m.x),.34)*step(abs(m.y),.6)*step(.55,fract(m.y/.17))*step(.3,h21(vec2(floor(m.x*22.),l)))); q=(vUv-.5)*2.; }          // the gear, with its measurements
  float f=fbm2(vUv*4.+id*9.), e=max(abs(q.x),abs(q.y)); alb=tint*(.85+.3*f); alb=mix(alb,vec3(.30,.215,.13),.6*smoothstep(.56,.70,f)+.45*smoothstep(.80,1.,e+.25*(f-.5))); alb=mix(alb,vec3(.115,.085,.06),ink*.9);`,
BARK: /* glsl */`
  // split spruce and birch for the fire: bark in long cracked plates, with lichen on it
  float a0=atan(vL.z,vL.x), r=fbm2(vec2(a0*2.6+vSeed*7.,vL.y*.9)), k=abs(fbm2(vec2(a0*4.2+vSeed*3.,vL.y*1.5+r))-.5), g=n2(vec2(a0*9.,vL.y*7.)); alb=mix(vec3(.17,.135,.105),vec3(.34,.28,.22),r)*(.75+.45*g); alb*=mix(.35,1.,smoothstep(.015,.07,k)); alb=mix(alb,vec3(.34,.36,.28),step(.64,fbm2(vec2(a0*2.,vL.y*2.2)+vSeed*5.))*.7); nn=normalize(n+.5*(vec3(r,g,k)-.5)); wet=0.;`,
CANVAS: /* glsl */`
  // sail canvas left out for weeks: seams, rust round the grommets, mildew low down, and rain soaked into the folds
  float g=fbm2(uv0*1.7+vSeed*9.), f=fbm3(vL*2.6), seam=abs(fract(uv0.x*.95)-.5); alb=tint*(.80+.34*g); alb*=1.-.34*step(seam,.022); alb*=1.+.12*step(.022,seam)*step(seam,.05); alb=mix(alb,vec3(.185,.205,.155),smoothstep(.42,.62,f+.22*smoothstep(3.,.0,vL.y)-.06)*.75); alb=mix(alb,vec3(.30,.20,.13),step(.69,g)*.6); if(!gl_FrontFacing){ nn=-n; alb*=.42; } wet=.35;`,
PUDDLE: /* glsl */`
  // rainwater blown in over the boards: dark and shining, with a ragged edge, and the wood soaked around it
  vec2 q=(vUv-.5)*2.; float g=fbm2(vUv*3.+vSeed*30.), f=n2(vUv*vec2(26.,9.)), a=1.-length(q)+(g-.5)*1.3+.10*(f-.5); if(a<.10) discard; float w=step(.24,a); if(w<.5&&fract((gl_FragCoord.x+gl_FragCoord.y)*.5)<.25) discard;
  float sh=smoothstep(.50,.62,n2(vW.xz*vec2(.9,2.4)+3.+uTime*.05)); alb=mix(vec3(.105,.10,.09)*(.8+.4*f),vec3(.085,.105,.112)+vec3(.15,.175,.18)*sh,w); if(w>.5&&a<.29) alb=vec3(.23,.26,.26); wet=1.;`,
OILPOOL: /* glsl */`
  // lamp oil and old rust, soaked into the flagstones: almost black, with a slow shine on it
  vec2 q=(vUv-.5)*2.; float g=fbm2(vUv*2.6+vSeed*30.), f=n2(vUv*vec2(22.,14.)), a=1.-length(q)+(g-.5)*1.5+.08*(f-.5); if(a<.12) discard; float w=step(.25,a); if(w<.5&&fract((gl_FragCoord.x+gl_FragCoord.y)*.5)<.25) discard;
  float sh=smoothstep(.60,.70,n2(vW.xz*vec2(1.6,3.6)+7.)); alb=mix(vec3(.085,.070,.052)*(.8+.4*f),vec3(.030,.029,.028)+vec3(.13,.115,.085)*sh,w); if(w>.5&&a<.30) alb=vec3(.17,.14,.095); wet=1.;`,
FLAKED: /* glsl */`
  // painted iron by the sea: chalky paint, grime run down it, and rust lifting it off in scabs. dado: soot, thickest at the middle
  float k=vSeed*20., g=fbm3(vL*.8+k), f=fbm3(vL*3.4+k), s=fbm3(vL*vec3(3.6,.45,3.6)+k), ch=g*.58+f*.42; alb=tint*(.82+.30*f)*(1.-.34*smoothstep(.47,.64,s)); alb=mix(alb,vec3(.33,.24,.16)*(.8+.4*f),.55*smoothstep(.50,.62,s)*smoothstep(.46,.55,ch));
  alb*=1.-.45*smoothstep(.030,.0,abs(ch-.575)); alb=mix(alb,vec3(.235,.150,.108)*(.62+.8*f),step(.585,ch)); if(dado>.5) alb*=mix(.20,1.,smoothstep(1.2,6.6,length(vL.xz)+2.*(f-.5))); wet=.3;`,
PLATES: /* glsl */`
  // iron deck plates laid in rings round the lens: raised tread, rivets at the seams, rust, and a bright path worn by one man's feet
  vec2 p=dado>.5?vL.xz:vL.xy; float r=length(p), a=atan(p.y,p.x)/6.2832, ring=floor((r-2.6)/2.15), n0=r<2.6?1.:(8.+4.*ring), cell=fract(a*n0+.5*mod(ring,2.)), er=abs(fract((r-2.6)/2.15)-.5)*2., ea=abs(cell-.5)*2., seam=max(smoothstep(.955,.985,er),smoothstep(1.-.16/max(r*6.2832/n0,.1),1.,ea));
  float g=fbm2(p*.55+3.), f=fbm2(p*2.3), fine=1.-smoothstep(.05,.16,length(fwidth(p))); vec2 t=mat2(.707,.707,-.707,.707)*p*2.6, ti=floor(t), tf=fract(t)-.5; float od=mod(ti.x+ti.y,2.), bar=od>.5?max(abs(tf.x)*3.6,abs(tf.y)):max(abs(tf.y)*3.6,abs(tf.x)); float tread=step(bar,.36)*step(3.,r);
  alb=mix(vec3(.135,.150,.155),vec3(.20,.21,.205),f)*(1.+.42*tread*fine); alb=mix(alb,vec3(.215,.145,.108)*(.75+.5*f),smoothstep(.49,.58,g*.7+f*.3)); float path=smoothstep(1.3,.2,abs(r-5.4-.6*sin(a*12.)))*smoothstep(.35,.55,f+.15); alb=mix(alb,vec3(.30,.31,.30),.42*path); alb*=1.-.62*seam; vec2 rv=vec2(fract(r*1.6)-.5,(ea-(1.-.42/max(r*6.2832/n0,.1)))*r*3.); alb*=1.+.5*step(length(rv),.17)*fine*step(2.6,r); wet=.55;`,
OILSKIN: /* glsl */`
  // cotton boiled in linseed oil: shiny where it bends, cracked to the cloth along the folds, black with tar and dirt low down
  float g=fbm3(vL*1.6+vSeed*9.), fo=fbm3(vL*vec3(6.,.8,6.)+vSeed*5.), ck=abs(fbm3(vL*vec3(3.,9.,3.)+vSeed*3.)-.5); alb=tint*(.60+.62*g)*mix(.62,1.18,smoothstep(.36,.62,fo)); alb=mix(alb,tint*1.5+.06,smoothstep(.016,.0,ck)*smoothstep(.45,.6,g)*.7); alb*=mix(1.,.45,smoothstep(.52,.68,fbm3(vL*2.6+20.)+.05*smoothstep(-2.5,-4.2,vL.y))); if(!gl_FrontFacing){ nn=-n; alb*=.5; } wet=.5;`,
WEB: /* glsl */`
  vec2 q=vUv*vec2(1.,1.); float a=atan(q.y,q.x)*7., r=length(q)+.02*cos(a*6.283); if(r>1.||(abs(fract(a)-.5)<.5-.035/max(r,.05)*.6&&abs(fract(r*9.+.3*n2(q*6.))-.5)<.44)||fbm2(q*4.+vSeed*9.)<.36) discard; alb=vec3(.42,.43,.41)*(.6+.6*n2(q*30.)); if(!gl_FrontFacing) nn=-n; wet=.05;`,
FLAGS: /* glsl */`
  // worn flagstones, uneven and damp, with black dirt in the joints
  float id; vec2 w=vW.xz+(n2(vW.xz*.8)-.5)*.35; vec4 s=stones(w*vec2(.40,.46),id); float g=fbm2(vW.xz*1.7+id*30.), j=smoothstep(.015,.075,s.y); alb=mix(vec3(.27,.28,.27),vec3(.46,.46,.43),id*.6+g*.5)*(.82+.3*n2(vW.xz*9.)); alb*=mix(.28,1.,j)*mix(1.,.70,smoothstep(.52,.62,fbm2(vW.xz*.45+9.))); alb*=mix(1.,.55,step(abs(g-.5),.012)*step(.5,id)); alb=mix(alb,vec3(.19,.22,.15),smoothstep(.58,.68,fbm2(vW.xz*.9+40.))*(1.-j*.5)*.8); nn=normalize(n+vec3(s.z,0.,s.w)*.22*step(.5,n.y)); wet=.35;`,
LENS: /* glsl */`
  // thick old glass: clear and even, with salt and soot caught on it in places
  float g=fbm3(vL*1.1+vSeed*9.); alb=mix(tint,vec3(.19,.185,.16),smoothstep(.50,.66,g)*.7); wet=.75;`,
GLASS: /* glsl */`
  alb=vec3(.035,.05,.055); wet=1.1;`,
// The wheelhouse's side window from a distance: the painted close-up, cropped to the glass
CAPTAIN: /* glsl */`
  vec2 cp=vec2(mix(20.,460.,vUv.x)/480.,1.-mix(250.,18.,vUv.y)/270.); over=byLantern(texture2D(uArt,cp).rgb,cp); wet=0.;`,
};
const NAME = /* glsl */`
float sg(vec2 p, vec2 a, vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
float stem(vec2 p, float x){ return min(sg(p,vec2(x,0.),vec2(x,1.))-.095,min(sg(p,vec2(x-.15,0.),vec2(x+.15,0.)),sg(p,vec2(x-.15,1.),vec2(x+.15,1.)))-.05); }
float letA(vec2 p){ return min(min(sg(p,vec2(.08,0.),vec2(.42,1.))-.06,sg(p,vec2(.42,1.),vec2(.78,0.))-.095),min(sg(p,vec2(.22,.33),vec2(.64,.33))-.05,min(sg(p,vec2(-.02,0.),vec2(.18,0.)),sg(p,vec2(.64,0.),vec2(.92,0.)))-.05)); }
// MARIAH, as a sign painter would letter it. One unit high and 5.52 long. Below zero is paint.
float mariah(vec2 p){ float d=min(min(stem(p,.15),stem(p,.95)),min(sg(p,vec2(.15,1.),vec2(.55,.14)),sg(p,vec2(.55,.14),vec2(.95,1.)))-.07);
  d=min(d,min(letA(p-vec2(1.30,0.)),letA(p-vec2(3.70,0.)))); vec2 r=p-vec2(2.36,0.); d=min(d,min(stem(r,.13),sg(r,vec2(.40,.48),vec2(.74,0.))-.085)); d=min(d,min(sg(r,vec2(.13,1.),vec2(.40,1.)),sg(r,vec2(.13,.48),vec2(.40,.48)))-.055); if(r.x>.40) d=min(d,abs(length(r-vec2(.40,.74))-.26)-.075);
  return min(d,min(stem(p,3.42),min(min(stem(p,4.80),stem(p,5.38)),sg(p,vec2(4.80,.5),vec2(5.38,.5))-.055))); }`;
const heads = { HULL: NAME, BOARD: NAME, CAPTAIN: 'uniform sampler2D uArt;', PLAQUE: 'uniform sampler2D uArt;', CARVING: 'uniform sampler2D uArt;', NOTED: 'uniform sampler2D uArt;', PICT: 'uniform sampler2D uArt;', WASH: 'uniform sampler2D uArt;' };
// hand-painted close-ups: drawn pixel for pixel over the scene, dimmed in steps with the daylight
export const artVS = /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const artFS = common + /* glsl */`uniform sampler2D uArt; uniform float uFall, uPane; varying vec2 vUv; void main(){ vec3 pic=texture2D(uArt,vUv).rgb; float lr=length((vUv-vec2(.58,.24))*vec2(1.5,1.)), lk=ceil(max(0.,1.-lr/.95)*6.)/6.; vec3 c=mix(uPane>.5?byLantern(pic,vUv):pic*(paintLight()+uLampC[0]*lk*.42),uHor*.8,uPour*.22);          // a lantern held over it lights the middle
 if(uFall>.5){ vec2 p=floor(vUv*vec2(320.,180.)); for(float k=0.;k<2.;k++){ float len=7.+5.*k, sp=150.+90.*k, x=p.x+floor(p.y*.22)+k*37., col=h11(x*1.7+k*91.), run=p.y+uTime*sp+col*700., cell=floor(run/64.); if(h21(vec2(x,cell))<(.05+.05*k)*uRain*1.6&&mod(run,64.)<len) c=mix(c,uHor*.85,.30+.12*k); } float t=floor(uTime*11.); if(p.y<118.&&h21(p+t*7.)>1.-.0022*uRain) c=mix(c,uHor,.55); } gl_FragColor=vec4(c,0.); }`;
export const solidFS = (kind) => common + /* glsl */`
varying vec3 vW, vN, vL; varying vec2 vUv; varying float vSeed; uniform vec3 tint, tint2; uniform float boards, dado;
#ifdef GROUND
varying vec3 vInfo; varying vec3 vRun;
#endif
${heads[kind]||''}
void main(){ vec3 n=normalize(vN), nn=n, alb=vec3(.4), over=vec3(-1.); float wet=.3; vec2 uv0=vUv;
${surfaces[kind]}
  vec3 c=light(alb,nn,vW,wet*(.35+.65*uRain)); if(over.x>=0.) c=over;
  float dist=length(vW-cameraPosition); // raindrops bursting on anything that faces up
  if(n.y>.55&&dist<70.&&over.x<0.&&!(length(vW.xz-uDry.xy)<uDry.z&&vW.y>uDry.w)){ vec2 g=floor(vW.xz*mix(16.,7.,smoothstep(12.,50.,dist))); float t=floor(uTime*14.); if(h21(g+t*17.13)>1.-.007*uRain-.07*uPour) c+=(uAmb+uKey)*(.22+.1*uPour); }
  gl_FragColor=vec4(fogged(c,vW),over.x>=0.?0.:1.); }`;      // zero alpha tells the last pass these pixels are already painted

export const skyVS = /* glsl */`varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
export const skyFS = common + /* glsl */`varying vec3 vD; void main(){ gl_FragColor=vec4(sky(normalize(vD)),1.); }`;

// a short, steep, confused sea: four trains of waves crossing, each with a sharp crest and a broad trough, up to about five feet from trough to crest
const chopGL = /* glsl */`float crest(float x){ float c=1.-abs(sin(x*.5)); return c*c*(1.6-.6*c); }
uniform vec2 uWay; vec2 ashore(vec2 p){ return vec2(dot(p,uWay),p.y*uWay.x-p.x*uWay.y); }          // uWay points out to sea from the coast in view, so every train of waves rolls in toward it
float waves(vec2 p){ p=ashore(p); p+=14.*(vec2(n2(p*.021+uTime*.02),n2(p*.021+9.))-.5); float gust=.55+.9*n2(p*.0065+uTime*.015); return (2.2*crest(dot(p,vec2(.085,.034))+uTime*1.15)+1.5*crest(dot(p,vec2(.118,-.094))+uTime*1.45+1.)+.9*crest(dot(p,vec2(.21,.19))+uTime*2.+2.)+.5*crest(dot(p,vec2(.24,.44))+uTime*2.6))*gust-1.5; }
`;
// the title's breaking seas, on top of the great swells: each one a separate steep wave with its own torn crest, coming down on us. Gives the height, how far down the breaking face we are (0 at the crest, 1 at the foot, less than 0 behind it), how big the wave is, and a number for the wave
const cragGL = /* glsl */`
vec4 crag1(vec2 p, vec2 d, float L, float c, float A, float seed){ p-=uRun; vec2 a=vec2(-d.y,d.x); float s=dot(p,a), u=(dot(p,d)-c*uTime+(n2(p*.011+seed)-.5)*L*1.3+(n2(p*.045+seed)-.5)*L*.28)/L, id=floor(u), x=u-id, k=s/(L*1.15)+h11(id*7.3+seed)*40., env=smoothstep(.30,.72,n2(vec2(k,id*5.7+seed))), jag=n2(vec2(s*.11,id*3.1+seed))*.6+n2(vec2(s*.33,id*9.7))*.4;
  const float C=.70; float h=x<C?pow(x/C,2.6):pow(max(1.-(x-C)/(1.-C),0.),1.5); return vec4(A*env*(.40+1.05*jag)*h,(x-C)/(1.-C),env,id+seed*13.); }
vec4 crag(vec2 p){ vec4 a=crag1(p,vec2(.985,.174),92.,20.,12.,3.), b=crag1(p,vec2(.90,-.436),57.,16.,7.,17.); float h=a.x+b.x; return a.x>b.x?vec4(h,a.yzw):vec4(h,b.yzw); }`;
export const seaVS = common + cragGL + chopGL + /* glsl */`
uniform sampler2D uLand; uniform vec4 uLandBox; varying vec3 vW; varying float vH; float landAt(vec2 q){ vec2 u=(q-uLandBox.xy)/uLandBox.zw; float e=min(min(u.x,1.-u.x),min(u.y,1.-u.y)); return mix(-40.,texture2D(uLand,u).r,smoothstep(-.03,0.,e)); }          /* past the edge of the measured coast it is open sea, so the sea never changes at a line */
void main(){ vec3 p=position; p.xz+=uSwell.yz; float land=landAt(p.xz), deep=smoothstep(0.,16.,uTide-land); float a=mix(.16,1.35+.6*uPour,deep);
  float s=uSwell.x>0.?sin(p.x*.085+p.z*.021+uTime*.95)+.6*sin(p.x*.05-p.z*.052+uTime*.7+1.3)+.4*sin(p.x*.17+p.z*.11+uTime*1.5):waves(p.xz)*2.; vH=s*.5; p.y=uTide+s*.5*a; if(uSwell.x>0.) p.y+=(swell(p.xz)+crag(p.xz).x*(uZoom>1.?.15:1.)*smoothstep(26.,70.,length(p.xz-cameraPosition.xz)))*smoothstep(0.,34.,uTide-land); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const seaFS = common + cragGL + chopGL + /* glsl */`
uniform sampler2D uLand; uniform vec4 uLandBox; uniform mat4 uBoat;  varying vec3 vW; varying float vH; float landAt(vec2 q){ vec2 u=(q-uLandBox.xy)/uLandBox.zw; float e=min(min(u.x,1.-u.x),min(u.y,1.-u.y)); return mix(-40.,texture2D(uLand,u).r,smoothstep(-.03,0.,e)); }          /* past the edge of the measured coast it is open sea, so the sea never changes at a line */
float chop(vec2 p){ p=ashore(p); return fbm2(p*vec2(.16,.075)+uTime*vec2(.22,.03))*1.5+fbm2(p*vec2(.5,.27)-uTime*vec2(-.35,.12))*.55; }
void main(){ vec3 v=cameraPosition-vW; float dist=length(v); v/=dist; dist*=uZoom;          /* through the spyglass, far water shows its detail as if it were near */ float land=landAt(vW.xz), deep=vW.y-land;
  // the trawler: water stays outside her planking (the torn hold still floods, below the deck) and breaks white along it
  vec3 bp=(uBoat*vec4(vW,1.)).xyz; float bu=(bp.x+30.)/60., hug=0.; if(bu>-.06&&bu<1.06&&bp.y<14.){ float uu=clamp(bu,0.,1.), hw=uu<.4?8.6*pow(max(1.-pow(1.-uu/.4,2.1),0.),.85):8.6-2.6*pow((uu-.4)/.6,2.4), dk=9.3+2.6*pow(clamp(1.-uu/.4,0.,1.),1.7)+.7*pow(clamp((uu-.7)/.3,0.,1.),2.);
    if(bp.y>dk-.9&&bu>0.&&bu<1.&&abs(bp.z)<hw*1.03) discard; float lev=clamp(bp.y/dk,0.,1.), side=abs(bp.z)-hw*pow(lev,.35); hug=smoothstep(2.6,.2,max(side,max(-bu,bu-1.)*60.)+sin(uTime*1.3+bp.x*.35)*.6); }
  float e=.35+dist*.004, c0=chop(vW.xz), f=1./(1.+dist*.004); vec3 n=normalize(vec3(-(chop(vW.xz+vec2(e,0))-c0)/e*1.5*f,1.,-(chop(vW.xz+vec2(0,e))-c0)/e*1.5*f));
  if(uSwell.x>0.){          // at the title the waves are painted in a few flat tones: great dark hills, smaller waves running over them, and thin curved streaks of foam lying along their faces
    vec2 w=vW.xz, m=w-uRun; float h0=swell(w), hi=h0/uSwell.x, B=uSwell.w, E=1.6+dist*.006, far=smoothstep(260.,1200.,dist); vec4 K=crag(w)*(uZoom>1.?.15:1.);          /* through the glass, long rolling seas, not crags */ float H0=h0+K.x;
    vec2 g=vec2(swell(w+vec2(E,0))+crag(w+vec2(E,0)).x-H0,swell(w+vec2(0,E))+crag(w+vec2(0,E)).x-H0)/E; vec3 N=normalize(vec3(-g.x,1.,-g.y)); float gl=pow(1.-clamp(dot(N,v),0.,1.),3.), front=smoothstep(.10,.65,dot(normalize(v.xz),-g));
    float chip=n2(m*vec2(.07,.15))*.7+n2(m*vec2(.22,.50)+uTime*.5)*.3, cut=step(.5,fract(chip*2.2+K.x*.16));          // hard-edged facets, like water hacked with an ax
    float tone=.75+2.3*gl*(1.-front)+.65*hi+(chip-.5)*1.5+cut*.8*(1.-far); tone=mix(tone,tone*.30+K.x*.10+cut*.5,front); tone=mix(tone,1.2+.8*hi+1.1*gl,far*.7)+1.5*B;
    // foam dragged down the faces in torn threads
    float vein=abs(n2(m*vec2(.06,.21)+n2(m*.05)*3.)-.5), vw=fwidth(vein); if(vein<.010+vw*.4&&vw<.12&&n2(m*vec2(.03,.05)+40.)>.55) tone=max(tone,2.6+1.4*B);
    // every separate wave breaks along its top: a jagged white lip, teeth of foam spilling down the front, and a rag of it blown off behind
    float s=m.y*.94+m.x*.15, big=smoothstep(.12,.55,K.z), tooth=n2(vec2(s*.30,K.w*3.7))*.55+abs(fract(s*.115+K.w*.37+n2(vec2(s*.06,K.w))*2.)-.5)*.9, lace=n2(m*vec2(.7,1.5)+vec2(0,uTime*1.5));
    float d=K.y, down=d>=0.?big*(.10+.70*tooth*tooth)-d:big*(.10+.16*tooth)+d*1.5; if(big>.05&&down>0.){ float hard=down/(.16+.10*tooth); tone=max(tone,(hard>1.?6.6:hard>.45?5.6:4.5)-step(.60,lace)*(hard>1.?.7:1.6)+1.2*B); }
    float spill=big*(.30+.6*tooth)-d; if(d>=0.&&spill>0.&&lace>.70) tone=max(tone,4.2+1.4*B);
    { float top=hi+n2(m*vec2(.05,.04))*.9+n2(m*vec2(.22,.13)+9.)*.5-2.02-.25*smoothstep(160.,40.,dist); if(top>0.&&lace>.30) tone=max(tone,3.6+step(.10,top)*1.2+step(.28,top)*step(.42,lace)*1.4+1.3*B); }          // and the great swells break too, where they stand highest
    float i=clamp(floor(tone),0.,7.); vec3 t=i<1.?vec3(.016,.030,.040):i<2.?vec3(.040,.070,.084):i<3.?vec3(.075,.115,.132):i<4.?vec3(.114,.165,.184):i<5.?vec3(.161,.216,.235):i<6.?vec3(.263,.333,.353):i<7.?vec3(.498,.573,.576):vec3(.702,.757,.745);
    gl_FragColor=vec4(t,0.); return; }
  float big=smoothstep(1.,16.,deep), wh=waves(vW.xz), ff=1./(1.+dist*.0016), we=1.2+dist*.006; n=normalize(n+vec3(-(waves(vW.xz+vec2(we,0))-wh),0.,-(waves(vW.xz+vec2(0,we))-wh))/we*2.1*big*ff);
  float fr=.03+.85*pow(1.-max(dot(n,v),0.),4.); vec3 r=reflect(-v,n); r.y=abs(r.y)+.03; vec3 L=uAmb+uKey*.6;
  vec3 body=mix(vec3(.15,.225,.205),vec3(.055,.105,.105),smoothstep(0.,14.,deep))*L*(1.+vH*.35); vec3 c=mix(body,skyBase(normalize(r)),clamp(fr,0.,.85)); c*=mix(1.,clamp(.70+.30*wh,.50,1.35),big*(.45+.55*ff));          // dark troughs and paler tops
  // surf: lines that roll in, broken up by noise, and a ragged lip at the water's edge
  float nz=fbm2(vW.xz*.35+uTime*.12), nb=fbm2(vW.xz*.07), w=sin(deep*1.05+nb*7.+uTime*.95); float shal=smoothstep(7.5,.6,deep);
  float foam=smoothstep(.52,.66,nz+w*.17*shal-.10+.16*shal)*shal; float lace=smoothstep(.40,.56,fbm2(vW.xz*.9+vec2(uTime*.25,nz*3.))); foam*=.35+.65*lace; foam=max(foam,smoothstep(.75,.1,deep+nz*1.3-.45)*mix(lace,1.,smoothstep(.35,.05,deep))); foam=max(foam,smoothstep(.69,.74,nz+vH*.13)*.55*smoothstep(400.,60.,dist));
  { vec2 q=ashore(vW.xz)+vec2(uTime*1.2,uTime*.5); float torn=n2(q*vec2(.30,.11))*.8+n2(q*vec2(.9,.5))*.55, cap=wh+torn-(2.15-.5*uPour); foam=max(foam,big*smoothstep(0.,.10,cap)*(.55+.45*step(.35,cap))*smoothstep(2600.,500.,dist)); float web=abs(n2(q*vec2(.10,.15)+n2(q*.2)*1.5)-.5); foam=max(foam,.38*big*step(web,.030)*step(.1,wh)*smoothstep(420.,90.,dist)); }          // whitecaps torn off the tops, and the streaks they leave
  foam=max(foam,hug*smoothstep(.36,.52,fbm2(vW.xz*1.1+uTime*.3))); c=mix(c,vec3(.74,.79,.77)*L*.85,foam*.85); if(dist<90.){ vec2 g=floor(vW.xz*mix(9.,3.,smoothstep(10.,35.,dist))); if(h21(g+floor(uTime*12.)*11.7)>1.-.014*uRain-.13*uPour) c+=L*(.13+.16*uPour); }
  gl_FragColor=vec4(fogged(c,vW),clamp(max(smoothstep(-.05,2.6,deep)*.96,foam),0.,1.)); }`;

export const rainVS = common + /* glsl */`
attribute vec4 aSeed; uniform vec3 uWind; varying float vA; const vec3 B=vec3(90.,46.,90.);
void main(){ vec3 v=uWind*(.8+.4*aSeed.w); vec3 p=aSeed.xyz*B+v*uTime; vec3 o=cameraPosition-B*.5; p=mod(p-o,B)+o; float d=length(p.xz-cameraPosition.xz);
  float q=fract(aSeed.w*71.3); p+=v*position.x*(uSwell.x>0.?.018:mix(.034,.085,uPour)); vA=(q<uRain*.22+uPour*.78?1.:0.)*smoothstep(2.5,7.,d)*mix(.34+.12*uPour,.12+.16*uPour,smoothstep(8.,45.,d)); if(length(p.xz-uDry.xy)<uDry.z) vA=0.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const rainFS = common + /* glsl */`varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(uHor*1.15+uAmb*.25+.02,vA); }`;

export const postVS = /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const postFS = (count) => /* glsl */`
precision highp float; uniform sampler2D tCol,tDep; uniform vec2 uSize; uniform float uFog,uPunch; uniform mat4 uInv,uProj; uniform vec3 uPal[${count}]; uniform bool uOn; varying vec2 vUv;
vec3 view(vec2 uv){ vec4 p=uInv*vec4(vec3(uv,texture2D(tDep,uv).r)*2.-1.,1.); return p.xyz/p.w; }
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.y*4+i.x])+.5)/16.; }
float gap(vec3 a, vec3 b){ vec3 d=(a-b); float l=dot(d,vec3(.30,.59,.11)); vec3 c=d-l; return l*l*2.2+dot(c,c)*5.; }
void main(){ vec2 px=1./uSize; vec4 src=texture2D(tCol,vUv); bool painted=src.a<.5; vec3 c=src.rgb, P=view(vUv); float z=-P.z, b=bayer(gl_FragCoord.xy);
  bool solid=texture2D(tDep,vUv).r<.99999; if(solid&&!painted){
    // soft contact shadow where things meet
    vec3 l=view(vUv-vec2(px.x,0)),r=view(vUv+vec2(px.x,0)),d=view(vUv-vec2(0,px.y)),u=view(vUv+vec2(0,px.y));
    vec3 dx=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l, dy=abs(u.z-P.z)<abs(P.z-d.z)?u-P:P-d, N=normalize(cross(dx,dy)); float R=clamp(z*.05,.8,5.), o=0.;
    for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., a=float(i)*2.4+b*6.283; vec2 s=vec2(cos(a),sin(a))*sqrt(f)*R*uProj[1][1]/z*.5; s.x*=uSize.y/uSize.x; vec3 q=view(vUv+s)-P; float len=length(q)+1e-4; o+=max(dot(q/len,N)-.12,0.)*smoothstep(R*2.,R*.5,len); }
    float far=exp(-z*.0022-pow(z*uFog,1.25)*1.6); c*=1.-floor(clamp(o/14.*1.9,0.,.72)*6.+.5)/6.*far;
    // a dark line where a nearer shape crosses a farther one
    // pull detail out of the murk: each spot is pushed away from the tone around it
    float y0=dot(c,vec3(.30,.59,.11)), bl=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; vec2 s=vec2(cos(a),sin(a))*(i%2==0?3.:7.)*px; bl+=dot(texture2D(tCol,vUv+s).rgb,vec3(.30,.59,.11)); } bl/=8.; c*=clamp(1.+uPunch*(y0-bl)/(bl+.03),.62,mix(1.7,1.06,smoothstep(150.,600.,z)));          // but the sea a long way off, seen between dark boughs, never outshines the sky
    // light catches the top and near edges of things
    float rim=max(smoothstep(.03,.12,(-u.z-z)/z),.6*max(smoothstep(.04,.14,(-l.z-z)/z),smoothstep(.04,.14,(-r.z-z)/z))); if(uOn) c*=1.+uPunch*.75*rim*far;
    float nearest=min(min(-l.z,-r.z),min(-d.z,-u.z)); if(uOn) c*=1.-.42*smoothstep(.06,.16,(z-nearest)/z-.02)*far;
  }
  if(!painted&&uPunch>.7){ float y=dot(c,vec3(.30,.59,.11)); c/=1.+.75*max(y-.22,0.); }          // indoors, no wall ever glares
  // a cold, worn grade. Only flame keeps its full color.
  if(!painted){ float y=dot(c,vec3(.30,.59,.11)), keep=smoothstep(.62,.80,max(c.r,max(c.g,c.b))-.25*y)*step(c.b,c.r*.8); c=mix(mix(vec3(y),c,.66)*.90,c,keep); c=mix(c,c*c*(3.-2.*c),.22); }
  if(!painted) c*=1.-.28*pow(length((vUv-.5)*vec2(1.15,1.)),2.2)*1.6;
  if(uOn&&!painted){ int k=0;                                  // paintings already have their own few colors
 float m=9.; for(int i=0;i<${count};i++){ float e=gap(c,uPal[i]); if(e<m){ m=e; k=i; } }
    // find the second color that, mixed with the first, comes closest, and dither between them
    vec3 A=uPal[k], Z=A; float best=m, mixv=0.; for(int i=0;i<${count};i++){ vec3 d=uPal[i]-A; float q=dot(d,d); if(i==k||q>.02) continue; float t=clamp(dot(c-A,d)/q,0.,.5); vec3 h=d-dot(d,vec3(.30,.59,.11)); float e=gap(c,A+d*t)+q*.012+dot(h,h)*.45; if(e<best){ best=e; Z=uPal[i]; mixv=t; } }
    // dither only in a thin band where two tones meet, and leave the rest as clean flat shapes
    float lo=solid?.40:.30; mixv=smoothstep(lo,.5,mixv)*.5; c=!painted&&mixv>b?Z:A; }
  gl_FragColor=vec4(c,1.); }`;
