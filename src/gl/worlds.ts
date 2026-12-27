import { MASK_L, RIDE_GLSL } from './ride'
// Sixteen original environments. Each is a fragment shader exposing world(uv, p):
// uv is 0..1 across the screen, p is centred with y in -1..1 and x scaled by aspect.
const HEAD = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes; uniform float uTime, uP; uniform vec2 uMouse; uniform vec3 uAudio;
uniform vec3 uDisc; uniform vec4 uAnchor; uniform float uReveal, uSpin, uN;
uniform sampler2D uTex; uniform sampler2D uMask;
#define PI 3.14159265
#define TAU 6.2831853
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
`
const TAIL = /* glsl */ `
void main(){vec2 p=(vUv-.5)*2.;p.x*=uRes.x/uRes.y;gl_FragColor=vec4(world(vUv,p),1.);}
`

const groove = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float k=sm(0.,1.,uP);
  float z=pow(95.,pow(k,1.35));
  float R=uDisc.z;
  vec2 f=vec2(0.,-(floor(uN*.62)+.25)/uN);
  vec2 fs=mix(uDisc.xy+f*R,vec2(0.),sm(0.,.7,k));
  vec2 q=(p-fs)/(R*z)+f;
  // a finger on the record: the groove bends around the pointer
  vec2 m=(uMouse-uDisc.xy)/R; vec2 d=q-m; float md=length(d);
  q+=normalize(d+1e-4)*exp(-md*md*22.)*sin(md*38.-uTime*5.)*.012*(1.-k);
  float r=length(q), a=atan(q.y,q.x);
  float spin=fract(uSpin/TAU)*(1.-sm(0.,.35,k));
  float g=r*uN-a/TAU+spin;
  float turn=floor(g); float rc=(turn+.5+a/TAU-spin)/uN;
  vec2 sp=vec2(cos(a),sin(a))*rc;
  float lum=texture2D(uTex,sp*.5+.5).r;
  lum=pow(lum,1.35);
  float rim=sm(1.,.8,rc);
  float th=mix(.045,.46,lum)*mix(.35,1.,rim);
  th=mix(th,.2,sm(.4,.7,k)); th=mix(th,.004,sm(.7,1.,k));
  th*=1.+uAudio.x*.5*sin(a*40.+uTime*9.);
  float e=abs(fract(g)-.5); float aa=clamp(uN/(R*z)*2./uRes.y*1.2,.002,.5);
  float ln=1.-sm(th-aa,th+aa,e);
  // cut from the rim inwards
  float cut=1.-uReveal*1.04; float s=(turn+a/TAU+.5)/uN;
  float shown=sm(cut-.002,cut+.004,s);
  float head=exp(-abs(s-cut)*uN*.9)*step(.001,cut)*exp(-pow(abs(fract(a/TAU-uTime*.9)-.5)*7.,2.));
  float disc=1.-sm(1.-.004,1.,r); disc=mix(disc,1.,sm(.2,.5,k));
  float smoke=fbm(p*1.1+vec2(uTime*.02,-uTime*.03)+fbm(p*1.7-uTime*.02)*1.4);
  vec3 bg=mix(vec3(.028,.036,.055),vec3(.075,.105,.15),smoke*smoke*1.5);
  bg+=vec3(.42,.2,.07)*exp(-length(p-uDisc.xy-vec2(R*.9,R*.7))*1.6)*(.45+.25*smoke);
  float sheen=pow(abs(cos(a*1.-.6+uMouse.x*.25)),14.)*sm(1.,.1,abs(r-.55)*1.6);
  vec3 vinyl=vec3(.018,.02,.028)+vec3(.09,.095,.11)*sheen;
  vec3 ink=mix(vec3(.96,.89,.76),vec3(1.,.78,.5),sm(.4,1.,q.x*.5+q.y*.7+.2)*.7);
  vec3 col=mix(bg,mix(vinyl,vec3(.035,.045,.066),sm(.3,.8,k)),disc);
  col=mix(col,ink*(.72+.4*lum),ln*disc*shown*step(rc,1.));
  col+=vec3(1.,.72,.38)*head*disc*.9;
  return col;
}`

const home = /* glsl */ `
float ridge(float x,float s,float h){return h+.16*sin(x*1.3+s)+.09*sin(x*2.9+s*2.1)+.035*noise(vec2(x*9.+s*5.,s));}
vec3 world(vec2 uv, vec2 p){
  float y=p.y-uP*.25;
  vec3 col=mix(vec3(.98,.68,.16),vec3(.17,.12,.16),sm(-.35,.75,y));
  col=mix(col,vec3(.03,.035,.06),sm(.35,1.35,y));
  float cl=fbm(vec2(p.x*.9+uTime*.012,y*3.4));
  col=mix(col,vec3(.93,.42,.13),sm(.48,.8,cl)*sm(.9,-.1,y)*.7);
  for(int i=0;i<4;i++){float fi=float(i);
    float par=uMouse.x*.02*(fi+1.)+uP*.1*fi;
    float h=ridge(p.x*(1.+fi*.12)+par,fi*2.7,.02-fi*.2);
    float m=sm(.004,-.004,y-h);
    vec3 c=mix(vec3(.34,.17,.1),vec3(.028,.026,.032),(fi+1.)/4.);
    col=mix(col,c,m);
    vec2 g=vec2(p.x+par,y)*vec2(46.,38.)+fi*13.; vec2 id=floor(g); float on=step(.93,hash(id))*step(y,h-.02)*step(h-.26,y);
    float tw=.6+.4*sin(uTime*(1.+hash(id+3.)*2.)+hash(id)*40.);
    col+=vec3(1.,.72,.25)*on*sm(.3,.0,length(fract(g)-.5))*tw*(fi+1.)*.24;
  }
  float w=sm(-.62,-.66,y);
  vec2 rp=vec2(p.x*3.+sin(y*30.+uTime)*.12,y*26.-uTime*.35);
  float gl=sm(.62,.9,noise(rp))*sm(1.4,.0,abs(p.x));
  col=mix(col,vec3(.02,.022,.034)+vec3(1.,.66,.2)*gl*.5,w);
  return col;
}`

const kids = /* glsl */ `
float dots(vec2 p,float ang,float s,float v){vec2 q=rot(ang)*p*s;vec2 c=fract(q)-.5;return 1.-sm(-.06,.06,length(c)-sqrt(clamp(v,0.,1.))*.72);}
vec3 world(vec2 uv, vec2 p){
  vec3 paper=vec3(1.,.79,.13)-.035*noise(p*180.);
  vec2 c=vec2(.55*uRes.x/uRes.y,-.75+uP*.3); vec2 mis=vec2(.012,-.009)+uMouse*.008;
  vec2 q=p-c; float a=atan(q.y,q.x), r=length(q);
  float ray=sm(-.1,.1,sin(a*17.+sin(uTime*.12)*.6+uP*2.4));
  float sun=1.-sm(.42,.43,r+.012*noise(vec2(a*14.,2.)));
  float red=dots(p+mis,.4,30.,ray*sm(2.7,.2,r)*.62);
  red=max(red,sun);
  float cx=p.x+uTime*.02+uP*.4;
  float cloud=fbm(vec2(cx*1.1,p.y*2.1)+3.)-.12*abs(p.y-.55);
  float cs=sm(.5,.52,cloud);
  float blue=dots(p-mis,1.1,24.,cs*sm(.45,.75,cloud)*1.1+cs*.12);
  float grass=sm(.0,-.01,p.y+.72+.05*sin(p.x*3.+1.)+.05*pow(noise(vec2(p.x*46.,1.)),2.)-uP*.12);
  vec3 col=paper;
  col=mix(col,paper*vec3(.98,.3,.17),red*.94);
  col=mix(col,col*vec3(.2,.27,.86)+vec3(0.,0.,.05),blue);
  col=mix(col,vec3(.13,.17,.6),grass);
  col=mix(col,paper,step(.985,noise(p*310.))*.6);
  return col;
}`

const bsp = RIDE_GLSL + /* glsl */ `
vec3 autumn(float h){vec3 c=mix(vec3(.86,.33,.1),vec3(.95,.66,.14),fract(h*3.7)); if(h<.26)c=vec3(.2,.41,.24); if(h>.86)c=vec3(.72,.17,.12); return c;}
float leafD(vec2 q){float a=atan(q.y,q.x);return length(q)-.44*(.5+.5*abs(cos(a*2.5)))*(1.+.12*cos(a*15.));}
// leaves cut from paper. k is how much of the picture they cover.
vec3 leaves(vec3 col,vec2 p,float k,float fall){
  col=mix(col,vec3(.62,.27,.08)*(.8+.3*noise(p*9.)),sm(.55,.95,k));
  for(int i=0;i<8;i++){float fi=float(i);float sc=3.3-fi*.22;vec2 q=rot(fi*.7)*p*sc+vec2(fi*3.7,fi*5.1);
    q+=rot(fi*.7)*vec2(sin(uTime*.7+fi)*.12,fall*(1.+.25*fi)); vec2 id=floor(q);float h=hash(id+fi*17.);
    if(h<k){vec2 l=fract(q)-.5;float h2=hash(id+3.1+fi);vec2 r=rot(h2*TAU+uTime*.35*(h2-.5))*l;float d=leafD(r);
      col*=1.-.35*sm(.09,-.04,leafD(r+vec2(.04,.05)));
      vec3 c=autumn(.3+.7*h2)*(.86+.2*noise(p*80.)); c*=1.-.28*sm(.025,.0,abs(r.y))*step(r.x,.36);
      col=mix(col,c,sm(.012,-.012,d));}}
  return col;}
// a tree in three layers of card. o is where the trunk meets the ground, s the size.
vec3 treeAt(vec3 col,vec2 p,vec2 o,float s,float h,float haze){
  vec2 q=(p-o)/s; if(abs(q.x)>1.45||q.y>3.3||q.y<-.1) return col;
  vec3 c=autumn(h),fog=vec3(.8,.82,.74); float g=.88+.18*noise(p*60.);
  float tr=abs(q.x+.04*sin(q.y*4.))-.1*(1.-.2*q.y); col=mix(col,mix(vec3(.3,.18,.12),fog,haze)*g,sm(.02,-.02,max(tr,q.y-1.4)));
  vec2 b=q-vec2(0.,1.95); float n=.2*noise(b*3.2+h*40.)+.08*noise(b*9.+h*9.);
  float d=length(b*vec2(1.,.92))-1.08+n; col*=1.-.3*(1.-haze)*sm(.16,-.1,length((b+vec2(-.09,.1))*vec2(1.,.92))-1.08+n);
  col=mix(col,mix(c*.8,fog,haze)*g,sm(.02,-.02,d));
  float d2=length((b-vec2(-.12,.16)))-.76+.26*noise(b*4.+h*70.); col=mix(col,mix(c,fog,haze)*g*1.04,sm(.02,-.02,d2));
  float d3=length((b-vec2(-.24,.34)))-.42+.26*noise(b*5.+h*20.); return mix(col,mix(c*1.16+.03,fog,haze)*g,sm(.02,-.02,d3));}
vec3 world(vec2 uv, vec2 p0){
  float asp=uRes.x/uRes.y,s=uRide.x,hz=uRide.y,vel=uRide2.x,hor=hz+uRide2.y; vec2 p=rot(uRide.w)*p0; vec3 col;
  if(uRide2.z>.5){ // flat on your back in the leaves, looking up
    col=mix(vec3(.66,.83,.88),vec3(.36,.64,.86),sm(-1.,1.,p0.y+.25*p0.x))*(.97+.06*noise(p0*70.));
    for(int i=0;i<3;i++){float fi=float(i);vec2 c=vec2(mod(fi*1.37*asp+uTime*.008*(1.+fi)+asp,asp*2.6)-asp*1.3,.62-.42*fi);vec2 q=p0-c;float d=min(length(q*vec2(.55,1.))-.12,length((q-vec2(.16,-.02))*vec2(.6,1.))-.08);col=mix(col,vec3(.97,.95,.88),sm(.01,-.01,d+.03*noise(q*9.))*.85);}
    for(int i=0;i<15;i++){float fi=float(i);float a=fi/15.*TAU+.2;float h=hash(vec2(fi,4.));vec2 e=vec2(cos(a)*(asp+.12),sin(a)*1.14);
      vec2 q=(p0-e-uMouse*.02*(1.+mod(fi,3.)))/((.3+.2*h)*min(1.,.4+.45*asp));float n=.24*noise(q*3.+fi)+.1*noise(q*8.+fi);float d=length(q)-1.05+n;
      col*=1.-.2*sm(.2,-.1,length(q+vec2(.1,.12))-1.05+n); vec3 c=autumn(h)*(.9+.14*noise(p0*60.)); col=mix(col,c*.86,sm(.02,-.02,d)); col=mix(col,c*1.08,sm(.02,-.02,length(q-normalize(e)*.3)-.8+n*1.4));}
    return leaves(col,p0,max(uRide2.w,.035),uTime*.16+uRide2.w*2.);
  }
  // sky, a paper sun, and the neighbourhood at the foot of the hill
  float grain=noise(p*vec2(70.,64.)); float fx=p.x+bend1(s)*1.05;
  col=mix(vec3(.98,.88,.68),vec3(.47,.73,.87),sm(hor-.05,hor+.95,p.y))*(.96+.07*grain);
  float sun=length(p-vec2(.42*asp-bend1(s)*.9,hor+.34)); col=mix(col,vec3(1.,.95,.78),sm(.3,.296,sun)*.55); col=mix(col,vec3(1.,.8,.33),sm(.2,.196,sun));
  for(int i=0;i<3;i++){float fi=float(i);float r=hor+.13-.055*fi+.1*(noise(vec2(fx*(1.1+fi*.6)+fi*9.,1.))-.5)+.02*noise(vec2(fx*9.,fi)); col*=1.-.16*sm(.05,.0,p.y-r)*step(r,p.y);
    col=mix(col,mix(vec3(.55,.66,.7),vec3(.56,.62,.36),fi*.5)*(.93+.12*grain),sm(.004,-.004,p.y-r));}
  for(int i=0;i<5;i++){float k=float(i)/4.;float y0=mix(hor+.005,hz+.0,k*k*.9+.1*k),sz=mix(.055,.16,k);float cx=(fx+k*uMouse.x*.01)/sz+float(i)*3.7;float id=floor(cx);
    col=mix(col,mix(vec3(.63,.69,.42),vec3(.42,.58,.28),k)*(.92+.14*grain),sm(.004,-.004,p.y-y0+.012*sin(fx*3.+k*9.)));
    for(int j=-1;j<=1;j++){float c=id+float(j);float h=hash(vec2(c,float(i)*7.+2.));vec2 l=vec2(cx-c-.5-.3*(h-.5),(p.y-y0)/sz);
      if(h>.74){ // a house
        float bd=max(abs(l.x)-.34,abs(l.y-.2)-.32),rf=max(abs(l.x)*.8+l.y-.95,.5-l.y); col=mix(col,mix(vec3(.93,.87,.76),vec3(.74,.36,.27),step(.87,h)),sm(.05,-.03,bd)); col=mix(col,vec3(.33,.22,.22),sm(.05,-.03,rf)); col=mix(col,vec3(1.,.79,.34),sm(.04,-.02,max(abs(abs(l.x)-.15)-.06,abs(l.y-.24)-.09)));}
      else if(h>.2){float r=.4+.2*h;float d=length(l-vec2(0.,r*.7))-r+.14*noise(l*5.+c); col*=1.-.2*sm(.12,-.05,d+.05)*(1.-sm(.05,-.04,d)); col=mix(col,mix(autumn(fract(h*9.1)),vec3(.8,.78,.66),.42*(1.-k)),sm(.05,-.04,d));}}}
  // the hillside
  if(p.y<hz-.004){
    float z=CAMH/(hz-p.y),Z=s+z,X=p.x*z-lateral(Z); float aa=z*.0045+.002; float near=exp(-z*.16); float zz=z*z*.006;
    vec2 g=vec2(X,Z); vec3 grass=mix(vec3(.5,.6,.33),vec3(.24,.45,.2),near)*(.84+.3*mix(.5,noise(g*vec2(24.,9.)),near)+.12*fbm(g*1.3));
    vec2 lq=g*3.2;vec2 lid=floor(lq);float lh=hash(lid);if(lh>.62)grass=mix(grass,autumn(.3+.7*fract(lh*31.)),sm(.03+zz,-.03,leafD(rot(lh*50.)*(fract(lq)-.5))*1.25)*near);
    float ax=abs(X); float run=step(Z,SLIDE_END+.4); 
    vec2 cp=g*vec2(1.,.8); float cem=mix(.36,fbm(cp*5.)*.55+noise(cp*46.)*.22,near);
    vec3 blue=mix(vec3(.05,.31,.8),vec3(.17,.52,.97),sm(.95,.0,ax))*(.76+.5*cem); blue=mix(blue,vec3(.3,.56,.86),1.-exp(-z*.07));
    blue+=.16*vel*(noise(vec2(X*34.,Z*.55))-.45)*near; blue+=vec3(.12,.14,.1)*sm(.5,.0,abs(X+.25-.1*sin(Z)))*(.35+.4*near);
    float jt=abs(fract(Z/2.6)-.5)*2.6; blue*=1.-.3*sm(aa*2.+.012,.0,abs(jt-1.3))*near;
    float worn=sm(.655,.7,fbm(cp*vec2(1.7,1.1)+4.)+.06*noise(cp*22.));
    float rub=texture2D(uMask,vec2(X*.5+.5,1.-Z/${MASK_L.toFixed(1)})).r*step(ax,1.);
    float chip=sm(.3,.52,rub+(.34*(noise(cp*20.)-.5)+.14*(noise(cp*70.)-.5))*sm(0.,.25,rub));
    vec3 red=vec3(.82,.18,.1)*(.72+.52*cem); blue=mix(blue,red,clamp(worn*.8+chip,0.,1.)); blue*=1.-.42*sm(.74,1.,ax);
    float ld=0.;lq=g*2.1+7.;lid=floor(lq);lh=hash(lid);if(lh>.86){vec2 l=rot(lh*70.)*(fract(lq)-.5);blue*=1.-.35*sm(.1,-.05,leafD(l*1.5+vec2(.05,.05)))*near;blue=mix(blue,autumn(.3+.7*fract(lh*77.)),sm(.03+zz,-.03,leafD(l*1.5)));}
    vec3 curb=vec3(.4,.66,.95)*(.84+.3*cem); 
    vec3 gnd=grass*(1.-.45*sm(1.42,1.12,ax)*run); gnd=mix(gnd,mix(curb,blue,sm(1.+aa,1.-aa,ax)),sm(1.15+aa,1.15-aa,ax)*run); col=gnd;
  }
  float pz=SLIDE_END-s;
  for(int i=0;i<13;i++){
    float id=floor(s/1.05)+13.-float(i),Zi=id*1.05,z=Zi-s; if(z<.3) continue;
    float h=hash(vec2(id,1.7)),sd=mod(id,2.)*2.-1.; vec2 o=vec2((sd*(2.5+1.9*hash(vec2(id,9.)))+lateral(Zi))/z,hz-CAMH/z);
    col=treeAt(col,p,o,(.62+.4*h)/z*sm(13.6,11.6,z),fract(h*7.3),sm(3.,14.,z)*.5);
  }
  if(pz<14.){ // the pile somebody raked at the bottom
    float z=max(pz,.12);vec2 q=(p-vec2(lateral(SLIDE_END)/z,hz-CAMH/z))*z; float r=length(q*vec2(.62,1.))-.95+.12*noise(q*5.);
    if(r<.12&&q.y>-.35){col*=1.-.3*sm(.12,.0,r);vec3 c=leaves(vec3(.6,.26,.08),q*1.25,.93,0.);col=mix(col,c*(.72+.4*sm(-.2,.9,q.y)),sm(.02,-.01,r));}
  }
  if(uRide2.w>.003) col=leaves(col,p0*(1.25-.25*uRide2.w),uRide2.w,-uRide2.w*1.6);
  return col;
}`

const macadelic = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  vec2 m=uMouse*vec2(1.,1.); float t=uTime*.1;
  vec2 q=p-m*.18; float md=length(p-m); q+=normalize(p-m+1e-4)*.16*exp(-md*2.6)*(1.+uAudio.x*1.5);
  float n1=fbm(q*1.15+t), n2=fbm(q*1.6-t+n1*2.);
  q+=(vec2(n1,n2)-.5)*(.7+uP*.7);
  float r=length(q),a=atan(q.y,q.x);
  a=abs(mod(a+t*.7+r*(.9-uP*1.6),TAU/6.)-TAU/12.);
  float v=sin(log(r+.05)*15.-uTime*.7-uP*110.+cos(a*6.)*3.+n2*8.);
  float aa=.08+fwidth(v); float b=sm(-aa,aa,v);
  vec3 bone=vec3(.93,.9,.97), ink=vec3(.045,.02,.09);
  vec3 col=mix(ink,bone,b);
  float edge=1.-sm(.0,.34,abs(v));
  vec3 hot=mix(vec3(.45,.1,1.),vec3(.78,1.,.14),sm(.35,.65,n2+.2*sin(r*4.-uTime*.4)));
  col=mix(col,hot,edge*.92);
  col=mix(col,vec3(.31,.08,.66),(1.-b)*sm(.45,.75,n1)*.8);
  col*=mix(.35,1.,sm(.0,.32,r));
  return col;
}`

const movies = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  vec2 c=uAnchor.xy; float tt=floor(uTime*2.2); float f=mix(hash(vec2(tt,1.)),hash(vec2(tt+1.,1.)),sm(.6,1.,fract(uTime*2.2)));
  float cut=floor(uTime*.23); vec3 tone=mix(vec3(.35,.55,.85),vec3(.85,.62,.4),step(.55,hash(vec2(cut,7.))));
  tone=mix(tone,vec3(.45,.75,.62),step(.8,hash(vec2(cut,9.))));
  float d=length((p-c)*vec2(.75,1.)); float glow=exp(-d*1.5)*(.36+.34*f);
  float paperw=.5+.5*sin(p.x*36.); float wall=.82+.18*sm(.2,.6,paperw)+.1*fbm(p*3.);
  vec2 g=vec2(p.x*36./TAU,p.y*3.2); float mot=sm(.33,.28,length((fract(g+vec2(0.,mod(floor(g.x),2.)*.5))-.5)*vec2(1.,1.9)));
  vec3 col=vec3(.022,.024,.034)+tone*glow*wall*(.72+.28*mot);
  float floorl=sm(-.62,-.64,p.y); col=mix(col,vec3(.012)+tone*glow*.6*sm(-1.3,-.6,p.y)*(.7+.3*noise(p*vec2(3.,60.))),floorl);
  // the back of a sofa, closer than the picture
  float sofa=-.93+.1*sm(1.5,.6,abs(p.x-c.x))+.035*sm(.5,.42,abs(abs(p.x-c.x)-.55));
  col=mix(col,vec3(.006,.007,.01),sm(.01,-.01,p.y-sofa));
  float dust=sm(.985,1.,noise(p*32.+vec2(uTime*.12,uTime*.07))); col+=tone*dust*glow*.6;
  return col;
}`

const studio = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  vec2 g=p*5.2+vec2(0.,uP*1.2); vec2 id=floor(g); vec2 q=fract(g)-.5; float flip=mod(id.x+id.y,2.);
  if(flip>.5)q=q.yx;
  float w=abs(fract(q.x*4.)-.5)*2.; float slope=sign(fract(q.x*4.)-.5);
  vec2 L=vec2(-.6*uRes.x/uRes.y,.7)+uMouse*.08; float d=length(p-L);
  float lit=exp(-d*1.05)*(1.1+.05*sin(uTime*7.)*noise(vec2(uTime*3.,1.)))+uAudio.x*.25*exp(-d*.6);
  vec2 dir=normalize(L-p); float n=flip>.5?dir.y:dir.x; float sh=.38+.62*w*(.6+.4*slope*n);
  float gap=sm(.5,.47,max(abs(fract(g.x)-.5),abs(fract(g.y)-.5)));
  vec3 col=vec3(.03,.006,.008)+vec3(.95,.13,.07)*lit*sh*gap*.8+vec3(1.,.42,.16)*pow(lit,3.)*.5;
  col+=vec3(.5,.05,.03)*exp(-length(p-vec2(.8*uRes.x/uRes.y,-.6))*1.4)*sh*.28;
  return col;
}`

const faces = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float fib=noise(p*vec2(190.,60.))*.5+noise(p*vec2(40.,240.))*.5;
  vec3 paper=vec3(.905,.895,.87)-.05*fib-.05*fbm(p*2.);
  float asp=uRes.x/uRes.y; float grow=uP;
  float w=fbm(p*2.2+3.+uTime*.012)+.45*fbm(p*7.)-.2;
  float edge=max(abs(p.x)/asp,abs(p.y)); float b=w*.55+sm(.72-grow*.12,1.25,edge)*.75;
  float ink=sm(.62,.64,b); float wash=sm(.44,.62,b);
  vec3 col=mix(paper,paper*vec3(.72,.73,.79),wash*.7);
  col=mix(col,vec3(.035,.035,.05)+.05*fbm(p*9.),ink);
  float sp=0.; for(int i=0;i<3;i++){float s=9.+float(i)*8.;vec2 g=p*s+float(i)*7.;vec2 id=floor(g);float h=hash(id);
    sp=max(sp,step(.93,h)*sm(.02,-.02,length(fract(g)-.5-.2*(vec2(hash(id+1.),hash(id+2.))-.5))-.22*hash(id+4.)));}
  col=mix(col,vec3(.05,.05,.07),sp*.8*sm(.55,.8,fbm(p*1.3+20.)+.35*sm(.5,1.1,edge)));
  col=mix(col,vec3(.62,.09,.07),ink*sm(.66,.68,fbm(p*3.+8.))*.9);
  return col;
}`

const goodam = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float P=clamp((uP-.52)/.4,0.,1.); float day=sm(.0,.75,P); float sy=mix(-.62,.62,sm(0.,.8,P)); float hor=-.42; float asp=uRes.x/uRes.y;
  vec2 s=vec2(.42*asp,sy); float d=length(p-s);
  vec3 top=mix(vec3(.05,.07,.2),vec3(.42,.68,.9),day), mid=mix(vec3(.55,.2,.33),vec3(.98,.86,.66),day), low=mix(vec3(1.,.42,.16),vec3(1.,.9,.7),day);
  float h=sm(hor,1.1,p.y); vec3 col=mix(low,mid,sm(0.,.35,h)); col=mix(col,top,sm(.2,1.,h));
  float cl=fbm(vec2(p.x*1.1-uTime*.01,p.y*5.)); col=mix(col,mix(vec3(1.,.5,.35),vec3(1.),day),sm(.5,.8,cl)*.55*sm(1.1,.0,h));
  col+=vec3(1.,.6,.25)*exp(-d*2.2)*.5; col=mix(col,vec3(1.,.95,.78),sm(.212,.204,d));
  float r1=hor+.05*sin(p.x*2.)+.03*sin(p.x*5.3+1.); vec3 land=mix(vec3(.1,.07,.14),vec3(.3,.42,.32),day);
  float roof=0.; float cell=floor(p.x*5.); float hx=fract(p.x*5.)-.5; float hh=.05+.07*hash(vec2(cell,2.));
  roof=max(sm(.004,-.004,p.y-(r1+hh+.05*(.5-abs(hx))*step(.3,hash(vec2(cell,5.)))))*step(abs(hx),.42),sm(.004,-.004,p.y-r1));
  vec2 wg=vec2(hx*5.,p.y*26.); float win=step(.62,hash(vec2(cell,floor(wg.y)+floor(wg.x)*3.)))*step(abs(fract(wg.x)-.5),.22)*step(abs(fract(wg.y)-.5),.26)*step(p.y,r1+hh-.01)*step(r1-.15,p.y);
  col=mix(col,land+vec3(1.,.75,.35)*win*(1.-day)*.8,roof);
  col=mix(col,land*mix(.6,1.1,sm(-1.,hor,p.y)),sm(.004,-.004,p.y-(r1-.16-.05*sin(p.x*1.3))));
  // blinds, opening
  float o=sm(.3,.75,P); float sl=fract(p.y*8.+.5); float t=mix(.47,.035,o); float bl=sm(t,t-.03,abs(sl-.5));
  vec3 blc=mix(vec3(.09,.07,.12),vec3(.98,.93,.85),day)*(.75+.35*sl); col=mix(col,blc,bl*(1.-sm(.75,.95,P)));
  return col;
}`

const divine = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float asp=uRes.x/uRes.y; vec2 c=(asp>1.05?vec2(.36*asp,-.08):vec2(0.,.34))+uMouse*.025; vec2 q=p-c; q*=asp>1.05?1.5-uP*.3:2.4-uP*.5;
  vec3 col=mix(vec3(.21,.02,.06),vec3(.4,.05,.09),fbm(p*1.4+uTime*.02));
  float open=.55+.45*sm(0.,.7,uP);
  for(int i=0;i<9;i++){float fi=float(i);float k=1.-fi/9.;
    float rr=(.12+1.5*k)*mix(.55,1.,open);
    float n=5.; float off=fi*2.399+uTime*.02*(mod(fi,2.)*2.-1.)+uP*.5;
    vec2 w=q+.045*vec2(noise(q*3.+fi),noise(q*3.-fi))*(1.+k); float r=length(w), a=atan(w.y,w.x)+off;
    float pet=abs(cos(a*n*.5)); float edge=rr*(.68+.32*pow(pet,.55))+.02*noise(vec2(a*6.,fi));
    float in_=sm(.006,-.006,r-edge); float x=r/edge;
    vec3 base=mix(vec3(.55,.05,.1),vec3(.96,.46,.38),pow(x,2.2)); base=mix(base,vec3(1.,.79,.68),sm(.86,1.,x)*.75);
    base=mix(base,vec3(.8,.12,.2),mod(fi,3.)<1.?.3:0.);
    float vein=.93+.07*sin(a*70.+r*5.); float fold=.72+.28*pet;
    float sh=sm(.0,.16,edge-r);
    col*=1.-.42*sm(.13,.0,r-edge)*(1.-in_);
    col=mix(col,base*vein*fold*(1.06-.16*sh),in_);
  }
  float co=length(q); col=mix(col,vec3(1.,.72,.25),sm(.075,.05,co+.02*noise(q*60.))); 
  col*=mix(1.,.78,sm(.2,-1.,p.x/asp));
  return col;
}`

const swimming = /* glsl */ `
float caus(vec2 p,float t){vec2 i=p;float c=0.;for(int n=0;n<4;n++){float tt=t*(1.-.35/float(n+1));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
  c+=1./length(vec2(p.x/(sin(i.x+tt)/.006),p.y/(cos(i.y+tt)/.006)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
vec3 world(vec2 uv, vec2 p){
  float depth=sin(clamp(uP,0.,1.)*PI*.86)*1.; vec2 m=p-uMouse; p+=.02*normalize(m+1e-4)*sin(length(m)*18.-uTime*3.)*exp(-length(m)*3.);
  vec3 col=mix(vec3(.05,.5,.58),vec3(.012,.1,.2),sm(1.,-1.1,p.y)); col=mix(col,mix(vec3(.02,.17,.3),vec3(.004,.018,.05),sm(.9,-.9,p.y)),depth);
  vec2 s=vec2(-.25,1.75+depth*.7); vec2 d=p-s; float a=atan(d.x,-d.y);
  float ray=0.; ray+=noise(vec2(a*9.+uTime*.07,uTime*.06)); ray+=.6*noise(vec2(a*22.-uTime*.11,3.)); ray=pow(ray/1.6,2.6)*2.2;
  col+=vec3(.42,.86,.82)*ray*sm(3.2,.2,length(d))*(1.-depth*.72);
  float cz=caus(mod(vec2(p.x,p.y*1.8)*2.4+20.,TAU)-250.,uTime*.42);
  col+=vec3(.55,.95,.88)*clamp(cz,0.,1.)*sm(-.1,1.3,p.y)*.34*(1.-depth);
  for(int i=0;i<3;i++){float fi=float(i);float sc=3.+fi*3.;vec2 g=p*sc+vec2(sin(uTime*.5+p.y*3.)*.2,-uTime*(.35+fi*.16)-uP*9.);vec2 id=floor(g);float h=hash(id+fi*9.);
    vec2 o=vec2(hash(id+1.),hash(id+2.))*.6+.2;float rr=.05+.12*hash(id+5.);float dd=length(fract(g)-o);
    float b=step(.86,h)*(sm(rr,rr-.03,dd)-sm(rr-.03,rr-.07,dd)*.8+sm(.03,.0,length(fract(g)-o-vec2(-rr,rr)*.4))*.8);
    col+=vec3(.6,.95,.95)*b*.28*(1.-depth*.5);}
  float sn=sm(.93,1.,noise(p*24.+vec2(uTime*.05,-uTime*.12-uP*30.)));col+=vec3(.4,.7,.75)*sn*.2;
  return col;
}`

const wheel = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  vec2 q=rot(uSpin)*p; float wv=.028*sin(q.x*4.+uTime*.8)+.014*sin(q.x*9.-uTime*1.1);
  float under=sm(.004,-.004,q.y-wv);
  vec3 sky=mix(vec3(.86,.62,.38),vec3(.62,.3,.2),sm(0.,1.5,q.y))+.06*(fbm(q*2.5)-.5);
  sky=mix(sky,vec3(.96,.84,.62),exp(-abs(q.y)*3.)*.55);
  vec3 sea=mix(vec3(.05,.42,.48),vec3(.008,.07,.13),sm(0.,-1.3,q.y));
  float ray=pow(noise(vec2((q.x+q.y*.25)*5.+uTime*.05,uTime*.07)),2.4); sea+=vec3(.3,.7,.66)*ray*sm(-1.2,0.,q.y)*.34;
  vec3 col=mix(sky,sea,under); col+=vec3(1.,.95,.8)*exp(-abs(q.y-wv)*90.)*.5;
  float r=length(p); col*=mix(.55,1.,sm(.0,.9,r)); 
  return col;
}`

const circles = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float asp=uRes.x/uRes.y; vec2 c=vec2(.34*asp,-.02)+uMouse*.02; vec2 q=p-c; float r=length(q),a=atan(q.y,q.x);
  float pap=.94+.06*fbm(p*4.)+.03*noise(p*200.);
  vec3 col=vec3(.9,.8,.64);
  float wob=.02*(fbm(vec2(cos(a),sin(a))*1.5+r*2.)-.5);
  float x=(r+wob)*4.6-uTime*.03-uP*1.1; float id=floor(x), f=fract(x);
  vec3 A=vec3(.78,.42,.24),B=vec3(.89,.66,.33),C=vec3(.49,.55,.45),D=vec3(.9,.79,.61),E=vec3(.42,.24,.2);
  float h=mod(id,5.); vec3 k=h<1.?A:h<2.?D:h<3.?B:h<4.?C:D; if(mod(id,10.)==7.)k=E;
  float dry=fbm(vec2(a*2.6+id*3.,r*22.)); float gap=sm(.03,.07,f)*sm(1.,.95,f);
  // no band ever quite closes, until it does
  float open=sm(.0,.05,abs(fract((a+PI)/TAU+id*.37-uTime*.004*(mod(id,2.)*2.-1.))-.5)-.05*(1.-uP));
  col=mix(col,k,gap*sm(.12,.34,dry+.18)*open*.93);
  float lk=exp(-length(p-vec2(-asp,.9))*1.1); col=mix(col,vec3(1.,.6,.3),lk*.5);
  return col*pap;
}`

const balloon = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float asp=uRes.x/uRes.y; float y=p.y+uP*.5;
  vec3 col=mix(vec3(.93,.56,.47),vec3(.36,.36,.55),sm(-.8,.7,y)); col=mix(col,vec3(.13,.2,.32),sm(.35,1.7,y));
  float st=noise(vec2(p.x*7.+y*5.,(y-p.x*.4)*46.)); float chalk=sm(.35,.8,st)*.09; col+=chalk;
  for(int i=0;i<4;i++){float fi=float(i);float bx=mix(-1.,1.,fract(fi*.38+uTime*.004*(1.+fi*.4)))*asp*1.3;float by=-.75+fi*.33-uP*.2;
    vec2 q=(p-vec2(bx,by))*vec2(1.,2.1);float d=1e3;for(int j=0;j<5;j++){float fj=float(j);d=min(d,length(q-vec2((fj-2.)*.17,.07*sin(fj*2.+fi)))-.17-.07*sin(fj*1.7+fi*2.));}
    float m=sm(.02,-.02,d+.05*(noise(p*26.)-.5));vec3 c=mix(vec3(.97,.82,.7),vec3(.72,.62,.76),fi/3.);col=mix(col,c+.09*(st-.5)-.12*sm(.0,-.5,q.y+.1),m*.8);}
  vec2 mo=p-vec2(-.6*asp,.55); float md=length(mo); col=mix(col,vec3(.98,.93,.78)*(.93+.1*noise(p*30.)),sm(.13,.125,md+.006*noise(p*50.)));
  vec2 g=p*9.;float s=step(.965,hash(floor(g)));vec2 f=fract(g)-.5;float star=sm(.05,.0,min(abs(f.x)+abs(f.y)*.22,abs(f.y)+abs(f.x)*.22)-.03);
  col+=vec3(1.,.92,.75)*s*star*sm(.1,.8,y)*(.6+.4*sin(uTime+hash(floor(g))*30.));
  // painted theatre flats
  float ed=asp-abs(p.x)+.03*sin(p.y*9.+uTime*.3); float cur=sm(.2,.19,ed+.1*sm(-1.,1.,p.y)*-1.); vec3 cc=vec3(.42,.1,.14)*(.6+.55*abs(sin(ed*46.)));
  col=mix(col,cc,cur*sm(700.,1000.,uRes.x));
  return col;
}`

const table = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  vec2 L=vec2(uMouse.x*.5,.35+uMouse.y*.25); float d=length((p-L)*vec2(.62,1.));
  float felt=noise(p*vec2(320.,300.))*.5+noise(p*vec2(120.,130.))*.5; float nap=fbm(p*2.6);
  vec3 col=vec3(.05,.155,.125)*(.78+.3*felt+.25*nap); col*=.4+1.35*exp(-d*d*1.1);
  col+=vec3(.2,.14,.05)*exp(-d*d*2.)*.35; return col;
}`

const quiet = /* glsl */ `
vec3 world(vec2 uv, vec2 p){
  float b=.5+.5*sin(uTime*.55); float d=length(p*vec2(.55,1.6));
  float s=fbm(p*1.2+uTime*.015); vec3 col=vec3(.022,.026,.036)+vec3(.05,.06,.085)*s*s;
  col+=vec3(.62,.35,.14)*exp(-d*2.6)*(.12+.1*b); return col;
}`

export const WORLD_NAMES = ['groove','home','kids','bsp','macadelic','movies','studio','faces','goodam','divine','swimming','wheel','circles','balloonerism','table','quiet'] as const
export type WorldName = typeof WORLD_NAMES[number]
const src: Record<WorldName, string> = { groove, home, kids, bsp, macadelic, movies, studio, faces, goodam, divine, swimming, wheel, circles, balloonerism: balloon, table, quiet }
export const worldShader = (n: WorldName) => HEAD + src[n] + TAIL

export const VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`

// How one world gives way to the next. Every seam is its own piece of film trickery.
export const COMPOSITE = HEAD + /* glsl */ `
uniform sampler2D uA,uB; uniform float uMix; uniform int uKind; uniform float uGrain,uVig;
void main(){
  vec2 uv=vUv; float asp=uRes.x/uRes.y; vec2 p=(uv-.5)*2.;p.x*=asp; float t=uMix; vec3 col;
  if(t<=.0001) col=texture2D(uA,uv).rgb;
  else if(t>=.9999) col=texture2D(uB,uv).rgb;
  else if(uKind==1){ // halftone dots swell into the next print
    vec2 q=rot(.35)*p*16.; float r=length(fract(q)-.5); float th=t*1.5-(1.-uv.y)*.55; float m=1.-sm(-.04,.04,r-th*.85); col=mix(texture2D(uA,uv).rgb,texture2D(uB,uv).rgb,m);
  } else if(uKind==2){ // torn paper
    float e=t*1.3-.15+.05*(fbm(vec2(p.x*3.,1.))-.5)+.018*(noise(vec2(p.x*40.,2.))-.5)+.1*p.x/asp*(1.-t); float d=e-uv.y; vec3 a=texture2D(uA,uv).rgb,b=texture2D(uB,uv).rgb;
    a*=1.-.45*exp(-max(-d,0.)*22.); col=mix(a,vec3(.96,.94,.9)*(.9+.1*noise(p*90.)),sm(-.001,.002,d)); col=mix(col,b,sm(.012,.016,d+.012*(noise(p*vec2(30.,9.))-.5)));
  } else if(uKind==3){ // the picture is stirred
    float r=length(p); float s=sin(t*PI)*5.*exp(-r*.7); vec2 q=rot(s)*p; q.x/=asp; vec2 u=clamp(q*.5+.5,.001,.999); float m=sm(-.25,.25,t*1.9-.45-r*.5+.2*sin(atan(p.y,p.x)*3.+s*2.)); col=mix(texture2D(uA,u).rgb,texture2D(uB,u).rgb,m);
  } else if(uKind==4){ // a set switched off
    float k=sm(0.,.5,t); float h=mix(1.05,.004,k); float w=mix(1.1,.0,sm(.45,.62,t)); vec2 u=vec2(uv.x,.5+(uv.y-.5)/h); float in_=step(abs(uv.y-.5),h*.5)*step(abs(uv.x-.5),w*.5);
    vec3 a=texture2D(uA,clamp(u,0.,1.)).rgb*(1.+k*2.2)+k*.5; col=mix(vec3(.004),a,in_); col=mix(col,texture2D(uB,uv).rgb,sm(.6,1.,t));
  } else if(uKind==5){ // film burn
    float n=fbm(p*2.1+4.)+.35*fbm(p*8.); float m=t*1.75-.2-n; vec3 a=texture2D(uA,uv).rgb,b=texture2D(uB,uv).rgb; a=mix(a,a*vec3(.5,.26,.12),sm(-.25,-.02,m)); col=mix(a,b,sm(.05,.09,m));
    col+=vec3(1.,.5,.12)*sm(-.06,.02,m)*sm(.1,.03,m)*1.6+vec3(1.,.9,.6)*sm(.0,.035,m)*sm(.075,.04,m); 
  } else if(uKind==6){ // ink in water
    vec2 w=p+.35*vec2(fbm(p*2.+t*2.),fbm(p*2.+9.-t*2.)); float n=fbm(w*1.8); float d=t*1.7-.2-n*.9-.12*length(p); float m=sm(-.02,.06,d); vec3 a=texture2D(uA,uv).rgb; a=mix(a,vec3(.03,.02,.04),sm(-.22,-.02,d)); col=mix(a,texture2D(uB,uv).rgb,m);
  } else if(uKind==7){ // light leak
    vec3 a=texture2D(uA,uv).rgb,b=texture2D(uB,uv).rgb; float l=sin(t*PI); float f=exp(-abs(uv.y-t*1.2+.1)*2.2); col=mix(a,b,sm(.15,.85,t+.35*(f-.5)));
    col+=l*(vec3(1.,.45,.12)*f*1.1+vec3(.9,.7,.4)*pow(f,4.)*.7);
  } else if(uKind==8){ // petals
    float a=atan(p.y,p.x),r=length(p); float m=0.; for(int i=0;i<4;i++){float fi=float(i);float e=(t*3.6-fi*.32)*(.62+.38*abs(cos((a+fi*.8+t)*2.5)));m=max(m,sm(.0,.02,e-r)*(fi+1.)/4.);} vec3 A=texture2D(uA,uv).rgb,B=texture2D(uB,uv).rgb; col=m>.99?B:mix(A,mix(vec3(.93,.4,.36),vec3(.45,.04,.1),m),step(.01,m)); 
  } else if(uKind==9){ // water rises
    float lv=t*1.25-.1+.022*sin(p.x*3.+uTime*1.6)+.012*sin(p.x*7.-uTime*2.1); float d=lv-uv.y; vec2 rf=vec2(sin(uv.y*34.+uTime*3.)*.012,0.)*sm(0.,.1,d); vec3 A=texture2D(uA,uv).rgb; vec3 Aw=texture2D(uA,clamp(uv+rf*2.,0.,1.)).rgb*vec3(.2,.6,.7); vec3 B=texture2D(uB,clamp(uv+rf*(1.-t),0.,1.)).rgb;
    col=mix(A,mix(Aw,B,sm(.0,.34,d+t*.4)),sm(-.002,.002,d)); col+=vec3(.7,1.,.95)*exp(-abs(d)*150.)*.7;
  } else if(uKind==10){ // iris
    float r=length(p)/length(vec2(asp,1.)); float e=t*1.1; float m=sm(.004,-.004,r-e); vec2 q=rot((1.-t)*.6)*p; q.x/=asp; vec3 B=texture2D(uB,clamp(q*.5+.5,.001,.999)).rgb; col=mix(texture2D(uA,uv).rgb*(1.-.3*exp(-max(r-e,0.)*16.)),B,m);
  } else if(uKind==11){ // the camera lifts
    float e=t*t*(3.-2.*t); vec3 A=texture2D(uA,clamp(uv+vec2(0.,e*.5),0.,1.)).rgb,B=texture2D(uB,clamp(uv-vec2(0.,(1.-e)*.35),0.,1.)).rgb; float edge=1.-e*1.35+.17; col=mix(A,B,sm(-.18,.18,uv.y-edge+.13*(fbm(p*3.)-.5)));
  } else { // photographic dissolve: bright silver goes first
    vec3 A=texture2D(uA,uv).rgb,B=texture2D(uB,uv).rgb; float l=dot(A,vec3(.3,.6,.1)); float m=sm(-.18,.18,t*1.4-.2-(1.-l)*.45-.35*fbm(p*3.)); col=mix(A,B,m);
  }
  float g=hash(uv*uRes*.5+fract(uTime)*91.)-.5; float lum=dot(col,vec3(.33));
  col+=g*uGrain*(.5+.5*(1.-abs(lum*2.-1.)));
  col*=1.-uVig*pow(length((uv-.5)*1.25),2.6);
  gl_FragColor=vec4(col,1.);
}`
