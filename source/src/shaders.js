// shaders.js: the live model. Same room, sun and measures as the light tracer (studio.glsl); every pixel follows its own ray through plastic, honey and air. Colours leave here as light (HDR); post.js turns them into a photo.
import studio from '../studio.glsl';
const common = `precision highp float;precision highp int;
${studio}
uniform sampler2D uLight,uSunT,uWood,uWear,uProf;uniform vec3 uCamL,uAmb;uniform vec2 uReg;uniform float uTurn,uEmpty,uGloss,uTop,uLip,uOx,uWorn;uniform vec3 uPan; // uWorn: 0 a new, clean jar; 1 finger marks, scratches, dust, honey film, froth, bubbles, uneven wall and paper
const vec2 AT=vec2(512.,384.);
vec3 atlas(vec2 o,vec2 s,vec2 uv){uv=clamp(uv,.5/s,1.-.5/s);return texture(uLight,(o+uv*s)/AT).rgb;}
vec2 warp(vec2 q){return sign(q)*sqrt(abs(q)/200.)*.5+.5;}
/* light on the table round the jar, against the bare table: the room, then the sun (shadow, and the light that comes through the honey) */
vec3 tableR(vec2 q){if(max(abs(q.x),abs(q.y))>198.)return vec3(1);vec2 uv=warp(q);vec3 a=atlas(vec2(0),vec2(192),uv);if(uEmpty>0.)a=mix(a,atlas(vec2(192,0),vec2(192),uv),uEmpty);return a;}
vec3 sunR(vec2 q){vec2 u=(q-uReg)/330.;if(min(u.x,u.y)<.003||max(u.x,u.y)>.997)return vec3(1);vec3 a=textureLod(uSunT,vec2(u.x*.5,u.y),0.).rgb;if(uEmpty>0.)a=mix(a,textureLod(uSunT,vec2(u.x*.5+.5,u.y),0.).rgb,uEmpty);return pow(a,vec3(2.2))*6.;}
vec3 lab_(float k,float a,float y){return atlas(vec2(384.,64.*k),vec2(128,64),vec2(fract(a/(2.*PI)+.5),y/uTop));}
vec3 eLabel(float a,float y){return lab_(0.,a,y)+uSunE/PI*lab_(1.,a,y);}
vec3 eInner(float a,float y){return lab_(2.,a,y)+uSunE/PI*lab_(3.,a,y);}
vec3 eSide(float a,float v){vec2 u=vec2(fract(a/(2.*PI)+.5),v);return atlas(vec2(384,256),vec2(128,16),u)+uSunE/PI*atlas(vec2(384,272),vec2(128,16),u);}
vec3 eTop(vec2 q){return atlas(vec2(384,288),vec2(48),q/70.+.5)+uSunE/PI*atlas(vec2(432,288),vec2(48),q/70.+.5);}
vec2 woodUV(vec2 q){return (mat2(.978,.208,-.208,.978)*q+vec2(560.,415.))/vec2(1000.,700.);}
vec3 tabE(vec2 q){return uAmb*tableR(q)+uSunE*uSunD.y/PI*sunR(q)*pane(q+vec2(uOx,0.));}
vec3 sunS(vec3 d){float s=uSunR.x*uSunR.x+BL*BL*.55;return min(uSunE/(PI*s)*exp(-2.*(1.-dot(d,uSunD))/s),vec3(60.));}
vec3 sky(vec3 d){return env(d)+sunS(d);}
bool toTab(vec3 p,vec3 d,out vec2 q){q=vec2(0);if(d.y>-1e-4)return false;q=p.xz-d.xz*p.y/d.y;return onTab(q+vec2(uOx,0.));}
/* what a matt surface mirrors: the table as one even colour, melting into the room */
vec3 matt(vec3 d){vec3 t=textureLod(uWood,vec2(.5),9.).rgb*(uAmb+uSunE*uSunD.y/PI*.55);return mix(t,sky(normalize(vec3(d.x,max(d.y,.02),d.z))),smoothstep(-.12,.16,d.y));}
/* the soft panels stand on the table next to the jar, so a wall that mirrors slightly downwards still sees them */
const float PANR=240.;
vec4 panel(vec3 p,vec3 d){float a=az(d),h=p.y+d.y/max(length(d.xz),1e-3)*PANR,e=el(d);for(int i=1;i<3;i++){vec4 w=uWin[i];float g=gap(a,w.x),k=smoothstep(w.y,w.y-(i==1?.13:.10),g)*smoothstep(-3.,16.,h)*smoothstep(w.z+w.w,w.z+w.w-.30,e);if(k>0.)return vec4(uPan*(i==1?1.:.42)*(i==1?.82+.36*(a-w.x+w.y)/(2.*w.y):1.),k);}return vec4(0);}
/* the far edge of the table is out of focus, also when it is seen through the jar */
vec3 world_(vec3 p,vec3 d){vec2 q;if(toTab(p,d,q)){vec3 c=textureLod(uWood,woodUV(q+vec2(uOx,0.)),2.5+BL*12.).rgb*tabE(q);if(d.z<0.){float e=smoothstep(0.,.045,p.y/max(p.z-q.y,1.)-p.y/(p.z-TAB.y));if(e<1.)c=mix(sky(d),c,e);}return c;}return sky(d);}
vec3 world(vec3 p,vec3 d){vec4 k=vec4(0);if(d.y<0.)k=panel(p,d);if(k.w>.995)return k.rgb;vec3 c=world_(p,d);return mix(c,k.rgb,k.w);}
float fres(float c,float n1,float n2){float k=1.-n1*n1/(n2*n2)*(1.-c*c);if(k<=0.)return 1.;float t=sqrt(k),a=(n1*c-n2*t)/(n1*c+n2*t),b=(n1*t-n2*c)/(n1*t+n2*c);return .5*(a*a+b*b);}
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec4 finish(vec3 c){return vec4(clamp(c,0.,14.),1.);}
`;
const vert = `in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 vP,vN;out vec2 vU;`;
export const plainVert = `${vert}void main(){vP=position;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`;

/* ---- table and kitchen, one full-screen triangle. The blur of the lens is real: aperture and focus distance, for the wood and for the room ---- */
export const backVert = `in vec3 position;uniform mat4 uInv;out vec4 vQ;void main(){gl_Position=vec4(position.xy,1.,1.);vQ=uInv*vec4(position.xy,1.,1.);}`;
export const backFrag = `${common}in vec4 vQ;out vec4 o;uniform vec3 uCamW,uLidC,uLidC2;uniform sampler2D uLight2,uSunT2,uBack;uniform vec4 uOff;uniform vec2 uOn,uHts,uHt2;uniform vec4 uLens;
vec3 cub(sampler2D s,vec2 u,vec2 z){vec2 f=fract(u-.5),b=u-.5-f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,w3=f*f*f/6.,g0=w0+w1,g1=w2+w3;vec2 h0=b+w1/g0-.5,h1=b+w3/g1+1.5;return g0.y*(g0.x*texture(s,h0/z).rgb+g1.x*texture(s,vec2(h1.x,h0.y)/z).rgb)+g1.y*(g0.x*texture(s,vec2(h0.x,h1.y)/z).rgb+g1.x*texture(s,h1/z).rgb);}
vec3 rat(sampler2D s,vec2 q,float e){if(max(abs(q.x),abs(q.y))>198.)return vec3(1);vec2 uv=clamp(warp(q)*192.,2.,190.);vec3 a=cub(s,uv,AT);if(e>0.)a=mix(a,cub(s,uv+vec2(192,0),AT),e);return a;}
vec3 sunC(sampler2D s,vec2 q,float e){vec2 u=(q-uReg)/330.;if(min(u.x,u.y)<.004||max(u.x,u.y)>.996)return vec3(1);vec3 a=texture(s,vec2(u.x*.5,u.y)).rgb;if(e>0.)a=mix(a,texture(s,vec2(u.x*.5+.5,u.y)).rgb,e);return pow(a,vec3(2.2))*6.;}
vec3 kitchen(vec3 d){float a=az(d);a=a>0.?a-PI:a+PI;vec2 u=vec2(a/radians(100.)+.5,(el(d)+radians(34.))/radians(60.));vec3 c=pow(cub(uBack,clamp(u,.004,.996)*vec2(640.,384.),vec2(640.,384.)),vec3(2.2));return c/max(1.-c,.03);}
/* the jar in the varnish: what colour it has at the height the ray meets it */
vec4 mirror(vec2 q,vec3 R,vec2 h,vec3 lc){vec2 t=normalize(R.xz);float b=dot(-q,t),p2=dot(q,q)-b*b,y=max(b-sqrt(max(1300.-p2,0.)),0.)*R.y/length(R.xz),s=4.+.34*y;float w=smoothstep(36.+s,36.-s,sqrt(max(p2,0.)))*step(0.,b);if(w<=0.)return vec4(0);vec3 c=vec3(.10,.018,.003)+.12*vec3(1.,.36,.05)*smoothstep(12.,0.,y);c=mix(c,vec3(.60,.57,.52)*uAmb*1.25,smoothstep(h.x-s,h.x+s,y));c=mix(c,vec3(.75,.42,.12)*.7,smoothstep(h.y-s,h.y+s,y));c=mix(c,lc*.7,smoothstep(uTop-14.-s,uTop-14.+s,y));return vec4(c,w*smoothstep(uTop+s,uTop-s,y));}
void main(){vec3 d=normalize(vQ.xyz/vQ.w-uCamW);vec3 c=kitchen(d);float se=(TAB.y-uCamW.z)/min(d.z,-1e-3),ye=uCamW.y+d.y*se,ce=uLens.x*abs(1./uLens.y-1./se);
 float t=-uCamW.y/min(d.y,-1e-4);vec2 q=uCamW.xz+d.xz*t;vec2 gx=dFdx(q),gy=dFdy(q);float edge=d.z<0.?smoothstep(.55,-.55,ye/se/ce):1.;
 if(d.y<-1e-4&&edge>0.){float k=max(1.,uLens.x*abs(1./uLens.y-1./t)/uLens.z*.62);vec2 u=woodUV(q);mat2 M=mat2(.978,.208,-.208,.978);vec3 w=textureGrad(uWood,u,M*gx*k/vec2(1000.,700.),M*gy*k/vec2(1000.,700.)).rgb;{vec2 z=mat2(.978,.208,-.208,.978)*q;float px=max(length(gx),length(gy)*.25)*k,m=smoothstep(.45,.12,px);w*=1.+m*(.26*(vns(z*vec2(.55,7.5))-.5)+.16*(vns(z*vec2(1.3,15.)+4.)-.5));}
  vec3 r=mix(vec3(1),rat(uLight,q-uOff.xy,uEmpty),uOn.x)*mix(vec3(1),rat(uLight2,q-uOff.zw,0.),uOn.y),s=mix(vec3(1),sunC(uSunT,q-uOff.xy,uEmpty),uOn.x)*mix(vec3(1),sunC(uSunT2,q-uOff.zw,0.),uOn.y);vec3 g=w*(uAmb*r+uSunE*uSunD.y/PI*s*pane(q));
  float nv=clamp(-d.y,0.,1.),lum=dot(w,vec3(.3,.6,.1))/.27;vec3 R=normalize(vec3(d.x,-d.y+.02*(vns(q*.35)-.5),d.z));float F=(.035+.965*pow(1.-nv,5.))*uGloss*clamp(.45+.6*lum,.4,1.2);BL=.13;vec3 m=min(env(R),vec3(3.))+sunS(R)*.5;BL=0.;
  vec4 j=mirror(q-uOff.xy,R,uHts,uLidC);m=mix(m,j.rgb,j.a*uOn.x);j=mirror(q-uOff.zw,R,uHt2,uLidC2);m=mix(m,j.rgb,j.a*uOn.y);g=g*(1.-F)+m*F;c=mix(c,g,edge);}
 o=finish(c);}`;

/* ---- plastic and honey ---- */
export const glassFrag = `${common}in vec3 vP,vN;in vec2 vU;out vec4 o;uniform vec3 uSig,uLidC;uniform vec2 uLab,uRes;uniform vec3 uBand;uniform float uRL,uHoney,uFloor,uBase,uWallT,uHasLab,uHasLid,uLidY,uLift,uInOn,uBub,uRip,uDisc,uAmt;uniform vec2 uWrap;uniform sampler2D uInner,uArt,uFilm;
uniform vec2 uHaze; // how cloudy the honey is, per millimetre: x the glow of the sun in it, y how fast it hides what is behind
vec4 prof(float y){return texture(uProf,vec2(clamp(y/uLip,.001,.999),.5));}
float hit(vec3 p,vec3 d,int k){float a=max(dot(d.xz,d.xz),1e-5),b=dot(p.xz,d.xz),c=dot(p.xz,p.xz),y=p.y,t=0.;for(int i=0;i<5;i++){vec4 q=prof(y);float R=k==0?q.x:q.z;t=(-b+sqrt(max(b*b-a*(c-R*R),0.)))/a;y=mix(y,clamp(p.y+d.y*t,0.,uLip),i==0?1.:.75);}return t;}
/* the glued face of the label: lit through the honey, and a little through the paper */
vec3 back(vec3 q){float a=atan(q.x,q.z);vec3 art=textureLod(uArt,vec2(fract((a-uTurn)/(2.*PI)+.5),(uLab.y-q.y)/(uLab.y-uLab.x)),4.).rgb;art=mix(vec3(.72),art,uWorn);float g=mix(.89,.78+.44*vns(vec2(a*14.,q.y*.22))*vns(vec2(a*5.+3.,q.y*.5)),uWorn);return .50*g*eInner(a,q.y)*vec3(1.,1.10,1.)+.12*art*eLabel(a,q.y);}
/* how much of a far point is the label: soft edges, because honey and two walls blur what is behind */
float labW(vec3 q){if(uHasLab<.5)return 0.;float a=mod(atan(q.x,q.z)-uTurn+PI,2.*PI)-PI,s=1.7+520.*uHaze.y;return smoothstep(uLab.x-s,uLab.x+s,q.y)*smoothstep(uLab.y+s,uLab.y-s,q.y)*smoothstep(uWrap.x-.03,uWrap.x+.01,a)*smoothstep(uWrap.y+.03,uWrap.y-.01,a);}
bool onLab(vec3 q){if(uHasLab<.5||q.y<uLab.x||q.y>uLab.y)return false;float a=mod(atan(q.x,q.z)-uTurn+PI,2.*PI)-PI;return a>=uWrap.x&&a<=uWrap.y;}
/* the colour thick honey takes from the light around it, with no picture of what is behind */
vec3 body(vec3 p){float y=clamp(p.y,6.,uTop-14.);vec3 s=vec3(0);for(int i=0;i<4;i++){float b=PI*(.25+.5*float(i));s+=eInner(b,y)+eInner(b,mix(y,uTop*.45,.6));}vec2 k=normalize(uSunD.xz);return s/8.*.62*(1.+.45*clamp(dot(p.xz,k)/36.,-1.,1.));}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
/* bubbles against the wall: a dark rim, a bright point, and what is behind upside down */
vec4 bubble(vec3 p){float a=atan(p.x,p.z)-uTurn;const float n=64.;vec2 q=vec2(a/(2.*PI)*n,p.y/3.4),c=floor(q);float r=length(p.xz);vec4 m=vec4(0);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 k=c+vec2(i,j);float w=mod(k.x,n),s=h31(vec3(w,k.y,3.)),den=mix(.10,.62,smoothstep(uHoney-26.,uHoney,k.y*3.4));if(s>den)continue;float R=mix(.10,.50,pow(h31(vec3(w,k.y,7.)),3.));vec2 o=k+vec2(.3+.4*h31(vec3(w,k.y,11.)),.3+.4*h31(vec3(w,k.y,17.)));vec2 d=(q-o)*vec2(2.*PI/n*r,3.4)/R;float l=dot(d,d);if(l<1.2)m=vec4(d,l,1.);}return m;}
/* honey left on the inner wall and froth at the line. x,y: slope, z: thickness */
vec3 film(vec3 q){float h=q.y-uHoney;if(uBub<=0.||h<-7.8||h>13.8)return vec3(0);vec3 t=texture(uFilm,vec2((atan(q.x,q.z)-uTurn)/(2.*PI),(14.-h)/22.)).rgb;vec2 g=(t.gb*2.-1.004);g=clamp(g,-.97,.97);g=.5*log((1.+g)/(1.-g))/.55;return vec3(g,t.r)*uBub*smoothstep(-2.4,-.3,h)*smoothstep(13.8,11.,h);}
/* light the cloudy honey sends to the eye along a stretch of the ray */
vec3 glow(vec3 p,vec3 d,float len,vec3 T){vec3 S=normalize(vec3(uSunD.x,uSunD.y*.62,uSunD.z)),L=vec3(0);float R=36.,sl=length(S.xz),mu=dot(d,S),ph=.40+1.3*pow(max(mu,0.),5.);for(int i=0;i<3;i++){float s=len*(float(i)+.5)/3.;vec3 x=p+d*s;vec2 u=S.xz/sl;float b=dot(x.xz,u),h=b*b-dot(x.xz,x.xz)+R*R,l=(-b+sqrt(max(h,0.)))/sl,y=x.y+S.y*l;float sh=1.;if(uHasLab>.5)sh=mix(.10,1.,max(smoothstep(uLab.x+5.,uLab.x-3.,y),smoothstep(uLab.y-4.,uLab.y+4.,y)));sh*=smoothstep(uHoney+26.,uHoney+4.,y);
  L+=exp(-uSig*s)*(uSunE/(4.*PI)*ph*sh*exp(-(uSig+uHaze.x*.4)*l)+uAmb*.30*exp(-uSig*16.));}return T*L*uHaze.x*len/3.;}
vec3 shade(vec3 P,vec3 N,vec2 fw){vec3 d0=normalize(P-uCamL);float r=length(P.xz),al=atan(P.x,P.z)-uTurn;vec4 pf=prof(P.y);if(P.y>1.2&&P.y<uLip-1.&&abs(r-pf.x)<.35)N=normalize(vec3(P.x/r,-pf.y,P.z/r));if(P.y>uLip-10.5&&P.y<uLip-1.&&uDisc<.5){float h=(P.y-uLip+9.6)/3.7-(atan(P.x,P.z)-uTurn)/(2.*PI),k=(fract(h)-.5)*3.7,m=smoothstep(uLip-10.5,uLip-9.,P.y)*smoothstep(uLip-1.,uLip-2.2,P.y);N=normalize(N+vec3(0,k*2.1*exp(-k*k*2.6)*m,0));}
 vec3 wr=vec3(0);if(uDisc<.5){N=bend(N,al,P.y,smoothstep(1.,5.,P.y));wr=uWorn*texture(uWear,vec2(al/PI,P.y/113.+.13)).rgb*smoothstep(.5,3.,P.y);}
 if(dot(N,d0)>-.02)N=normalize(N-(dot(N,d0)+.02)*d0);
 float c0=-dot(d0,N),F=fres(c0,1.,1.5);
 vec3 R=reflect(d0,normalize(N+.10*wr.g*vec3(N.z,.6,-N.x)));BL=clamp(fw.x*.7,.15,.30)+.10*wr.r*wr.r;/* the grain of the table is not mirrored line by line */vec3 refl=world(P,R);BL=0.;if(uHasLid>.5&&R.y>0.){float t=(uLidY+uLift-P.y)/max(R.y,1e-3);vec2 e=P.xz+R.xz*t;refl*=mix(.12,1.,smoothstep(32.,35.,length(e))*step(0.,t)+step(t,0.));}
 vec3 d1=refract(d0,N,1./1.5);vec3 p=P+d1*uWallT/max(-dot(d1,N),.3),d=d1,T=vec3(1),L=vec3(0);float hs=uHoney+.5;bool honey=p.y<hs&&P.y<hs+.2&&uDisc<.5;bool first=!honey;vec3 tx=vec3(P.z/r,0,-P.x/r);
 if(uDisc>.5){p=P;d=d0;F=0.;refl=vec3(0);}
 else{vec3 fm=film(p);
  if(first){vec3 n1=normalize(N+(tx*fm.x+vec3(0,fm.y,0))*.30);d=normalize(d0-(tx*fm.x+vec3(0,fm.y,0))*.13);p=P+d1*uWallT/max(-dot(d1,N),.22);F=2.*F/(1.+F);if(fm.z>.01){float fz=min(fm.z*1.3,1.);BL=.02;L+=fz*.045*world(P,reflect(d0,n1));BL=0.;T*=exp(-uSig*fm.z*8.);L+=T*fz*.06*(uAmb*.7+uSunE/PI*.35)*vec3(1.,.72,.34);T*=1.-.22*fz;}}
  else{if(fm.z>.01)d=normalize(d-(tx*fm.x+vec3(0,fm.y,0))*.045);
   if(uBub>0.&&p.y>7.&&p.y<uHoney-.4){vec4 b=bubble(p);if(b.w>.5){float l=min(b.z,1.);d=normalize(d+(tx*b.x+vec3(0,b.y,0))*-.9*sqrt(l));T*=mix(1.,.42,smoothstep(.55,1.,l)*(1.-smoothstep(1.,1.2,b.z)));L+=vec3(1.,.9,.75)*.40*exp(-dot(b.xy-vec2(-.4,.45),b.xy-vec2(-.4,.45))*26.)*dot(eLabel(atan(P.x,P.z),P.y),vec3(.33));}}}}
 for(int i=0;i<7;i++){
  if(honey){float t=hit(p,d,0);vec3 q=p+d*t;int e=0;if(d.y>0.){float s=(uHoney-p.y)/d.y;if(s>.0&&s<t&&length((p+d*s).xz)<prof(uHoney).z+.4){t=s;e=1;}}else if(d.y<0.){float s=(uBase-p.y)/d.y;if(s<t){t=max(s,0.);e=2;}}q=p+d*t;float len=max(t-(e==0?uWallT/max(dot(d,normalize(vec3(q.x,0,q.z))),.3):0.)-(d.y<0.&&e==2?max(uFloor-uBase,0.)/max(-d.y,.2):0.),0.)*uAmt;L+=glow(p,d,len,T);T*=exp(-(uSig+uHaze.x*.45)*len);if(uHaze.y>0.){float w=1.-exp(-uHaze.y*len);L+=T*w*body(p+d*len*.5);T*=1.-w;}
   if(e==1){float c=d.y,f=fres(c,1.5,1.);if(f>.5){d.y=-d.y;p=q-vec3(0,.02,0);T*=f;}else{T*=1.-f;d=refract(d,vec3(0,-1,0),1.5);p=q+vec3(0,.02,0);honey=false;}continue;}
   if(e==2){L+=T*textureLod(uWood,woodUV(q.xz+vec2(uOx,0.)),6.).rgb*tabE(q.xz)*.6;break;}
   float lw=labW(q);if(lw>.004){L+=T*back(vec3(q.x,clamp(q.y,uLab.x+.4,uLab.y-.4),q.z))*lw;T*=1.-lw;if(lw>.98)break;}
   vec4 k=prof(q.y);vec3 n=normalize(vec3(q.x,-k.y*length(q.xz),q.z));n=bend(n,atan(q.x,q.z)-uTurn,q.y,1.);vec3 fm=film(q);if(fm.z>.01)n=normalize(n+(vec3(n.z,0,-n.x)*fm.x+vec3(0,fm.y,0))*.05);float c=dot(d,n),f=fres(max(c,0.),1.5,1.);if(f>.55){d=reflect(d,n);p=q-n*.02;T*=f;}else{vec3 u=refract(d,-n,1.5);BL=.30;L+=T*(1.-f)*world(q,u);BL=0.;break;}}
  else{float t=hit(p,d,1);int e=0;if(d.y<0.){float s=(uHoney-p.y)/d.y;if(s<t){t=max(s,0.);e=1;}}else{float s=(uLip+1.-p.y)/max(d.y,1e-4);if(s<t){t=s;e=2;}}vec3 q=p+d*t;
   if(e==1){float w=length(q.xz);if(uHoney<=uFloor+.2){float f=fres(-d.y,1.,1.5);L+=T*(world(q,d)*(1.-f)*.94);break;}float la=atan(q.x,q.z)-uTurn;vec3 n=normalize(vec3(0,1,0)+uRip*vec3(q.x,0,q.z)/max(w,.1)*sin(w*1.4-uRip*90.)*exp(-w*.12)+vec3(texture(uWav,q.xz/90.).rg*.018*uWorn,0.).xzy);float men=smoothstep(2.2,0.,prof(uHoney).z-w);n=normalize(n-vec3(q.x,0,q.z)/max(w,.1)*men*.55);
    float fr=uBub*smoothstep(.50,.95,vns(q.xz*.42+3.)*.45+vns(q.xz*1.7)*.18+vns(q.xz*5.5)*.22+.30*smoothstep(9.,.5,prof(uHoney).z-w));float f=fres(max(-dot(d,n),.0),1.,1.5);vec3 u=reflect(d,n);u.y=abs(u.y);float s=(uLip-q.y)/max(u.y,1e-3);vec2 z=q.xz+u.xz*s;vec3 up;if(uHasLid>.5&&uLift<4.&&length(z)<30.)up=uLidC*.05;else{float cv=uHasLid>.5&&length(z)<31.?.25:1.;up=world(q,u)*cv;}L+=T*f*up;T*=1.-f;L+=T*fr*.22*(uAmb*.8+uSunE/PI*.25)*vec3(1.,.62,.22);T*=1.-.35*fr;d=refract(d,n,1./1.5);p=q-vec3(0,.05,0);honey=true;continue;}
   if(e==2){L+=T*(uHasLid>.5&&uLift<14.?uLidC*.09:world(q,d));break;}
   if(uHasLid>.5&&q.y>uLidY+uLift&&uLift<14.){L+=T*uLidC*(.10*uAmb+.12*uSunE/PI*smoothstep(0.,.9,dot(normalize(q.xz),-normalize(uSunD.xz))));break;}
   if(uBand.z>.5&&q.y>uBand.x&&q.y<uBand.y){L+=T*uLidC*(.22*uAmb+.10*uSunE/PI*smoothstep(-.2,.9,dot(normalize(q.xz),-normalize(uSunD.xz))));break;}
   vec3 fm=film(q);if(onLab(q)){float a=atan(q.x,q.z);L+=T*(vec3(.80,.78,.74)*.55*uAmb*(.6+.4*uEmpty)+.12*eLabel(a,q.y));break;}
   vec4 k=prof(q.y);vec3 n=normalize(vec3(q.x,-k.w*length(q.xz),q.z)),u=d;vec3 tb=vec3(n.z,0,-n.x);{vec2 w=wave(atan(q.x,q.z)-uTurn,q.y);u=normalize(d+(tb*w.x+vec3(0,w.y,0))*.6);}if(fm.z>.01){float fz=min(fm.z*1.3,1.);u=normalize(u+(tb*fm.x+vec3(0,fm.y,0))*.14);T*=exp(-uSig*fm.z*9.);L+=T*fz*.075*(uAmb*.6+uSunE/PI*.6*smoothstep(-.3,.5,dot(n,uSunD)))*vec3(1.,.72,.32);T*=1.-.2*fz;}
   float c=max(dot(d,n),0.),f=fres(c,1.,1.5);f=2.*f/(1.+f);BL=.03;L+=T*f*world(q,reflect(d,n))*.8;BL=.012;L+=T*(1.-f)*world(q,u);BL=0.;break;}
 }
 if(first&&uInOn>.5){vec4 s=texture(uInner,gl_FragCoord.xy/uRes);L=mix(L,s.rgb/max(s.a,.001),s.a);}
 vec3 c=refl*F+(1.-F)*L;if(uDisc<.5){vec3 E=eLabel(atan(N.x,N.z),P.y);float g=1.+2.*pow(1.-c0,3.);c=mix(c,E*vec3(.62,.60,.56),clamp(wr.r*.035*g+wr.b*.22+wr.g*.10*g,0.,.5));}
 return min(c,vec3(24.));}
uniform int uSS;
void main(){WV=uWorn;vec3 N=normalize(vN),px=dFdx(vP),py=dFdy(vP),nx=dFdx(vN),ny=dFdy(vN);vec2 fw=vec2(length(fwidth(N)),0.);vec4 c=vec4(0);for(int i=0;i<uSS;i++){vec2 k=uSS<2?vec2(0):uSS<3?(i==0?vec2(.25,.25):vec2(-.25)):vec2(float(i)*.25-.375,fract(float(i)*.5+.125*float(i/2))-.40625);vec3 s=shade(vP+px*k.x+py*k.y,normalize(vN+nx*k.x+ny*k.y),fw);float w=1./(1.+max(s.r,max(s.g,s.b))*.6);c+=vec4(s*w,w);}
 o=finish(c.rgb/c.w);}`;

/* ---- the label: wraps round the jar, or opens flat. Stuck by hand: it climbs a little and its ends do not meet ---- */
export const labelVert = `in vec3 position;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uCurl,uRL,uTurn,uWorn;uniform vec2 uWrap;uniform vec2 uLab;out vec3 vP,vN;out vec2 vU;out float vA;const float PI=3.14159265;
void main(){float a=(uv.x*2.-1.)*PI,R=uRL+.16+.10*smoothstep(2.6,PI,a);vec2 p;float h;if(a>=uWrap.x&&a<=uWrap.y){h=a;p=R*vec2(sin(a),cos(a));}else{float s=a>uWrap.y?1.:-1.,w=s>0.?uWrap.y:uWrap.x,l=(a-w)*R,c=uCurl/R;h=w+l*c;p=R*vec2(sin(w),cos(w));if(c>1e-6)p+=vec2(sin(h)-sin(w),cos(h)-cos(w))/c;else p+=l*vec2(cos(w),-sin(w));}
 float t=uTurn,C=cos(t),S=sin(t);vec3 n=vec3(sin(h),0.,cos(h));vP=vec3(p.x*C+p.y*S,mix(uLab.x,uLab.y,uv.y)+.55*uWorn*a/PI,p.y*C-p.x*S);vN=vec3(n.x*C+n.z*S,0.,n.z*C-n.x*S);vU=vec2(uv.x,1.-uv.y);vA=a;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(vP,1.);}`;
export const labelFrag = `${common}in vec3 vP,vN;in vec2 vU;in float vA;out vec4 o;uniform sampler2D uArt;uniform float uRL,uThru;uniform vec2 uLab;
void main(){vec3 d=normalize(vP-uCamL),N=normalize(vN);bool bk=dot(N,d)>0.;if(bk)N=-N;vec3 a=bk?vec3(.80):texture(uArt,vU).rgb;vec3 w=uWorn*texture(uWear,vec2(vU.x*2.,vU.y*.45)+.31).rgb;
 float g=noise(floor(vU*vec2(2900.,640.))),fb=vns(vU*vec2(900.,60.))*.5+vns(vU*vec2(260.,200.))*.5;a=min(a,vec3(.94))*vec3(.965,.950,.915)*(.975+.03*g+.03*fb);a=mix(a,vec3(.74,.71,.65),w.g*.16+w.b*.10);
 vec2 cr=uWorn*(texture(uWav,vU*vec2(3.,.8)+.21).rg*.009+texture(uWav,vU*vec2(11.,2.6)+.6).rg*.006);vec3 tx=vec3(N.z,0.,-N.x);vec3 M=normalize(N+tx*cr.x+vec3(0,cr.y,0));
 float th=atan(N.x,N.z);vec3 E=eLabel(th+cr.x*2.4,vP.y+cr.y*30.)*(1.+cr.y*1.6);float nv=max(-dot(M,d),.02);vec3 R=reflect(d,M);BL=.20+.14*w.r;vec3 s=matt(R);BL=0.;float F=.030+.965*pow(1.-nv,5.)*.42;
 float e=min(min(vU.y,1.-vU.y)*(uLab.y-uLab.x),min(vU.x,1.-vU.x)*6.2832*uRL);vec3 c=a*E*(1.-F)+s*F*(1.-.3*w.r);if(!bk){c*=mix(.72,1.,smoothstep(0.,.20,e));vec3 th3=(eInner(th-.12,vP.y+3.)+eInner(th+.12,vP.y+3.)+eInner(th-.12,vP.y-3.)+eInner(th+.12,vP.y-3.)+eInner(th-.3,vP.y)+eInner(th+.3,vP.y))/6.;c+=uThru*a*a*th3*vec3(1.,1.25,1.1)*.050*smoothstep(0.,1.4,e);}o=finish(c);}`;

/* ---- lid and band ---- */
export const lidFrag = `${common}in vec3 vP,vN;in vec2 vU;out vec4 o;uniform vec3 uLidC;uniform float uLidR,uLidM,uLidY,uLift,uTurnL,uSpin;uniform vec4 uRib;uniform float uRibA;uniform vec3 uTeeth;
vec3 rot(vec3 v,float t){float c=cos(t),s=sin(t);return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
void main(){float th=atan(vP.x,vP.z);if(uTeeth.z>0.){float t=sin(th*uTeeth.z+.7);if(vP.y>uTeeth.y-1.15&&t<0.)discard;}
 vec3 N=normalize(vN),p=rot(vP,uTurnL);float ao=1.;float r=length(vP.xz),up=smoothstep(.7,.95,N.y)*step(uTeeth.z,0.);vec3 w=uWorn*(up>.5?texture(uWear,vP.xz/100.+vec2(.40,.36)).rgb:texture(uWear,vec2(th/PI,vP.y/113.+.55)).rgb);
 if(uTeeth.z<=0.&&abs(r-uRib.y)<1.2&&abs(N.y)<.5){float m=smoothstep(uRib.z-.6,uRib.z+.5,vP.y)*(1.-smoothstep(uRib.w-.6,uRib.w+.4,vP.y)),ph=th*uRib.x,c=.5+.5*cos(ph),px=fwidth(ph),k=1.-smoothstep(1.2,3.,px);float x=clamp((c-.15)/.7,0.,1.),dh=6.*x*(1.-x)/.7*(-.5*sin(ph))*uRib.x*uRibA*m/uRib.y;vec3 er=vec3(vP.x/r,0,vP.z/r),et=vec3(vP.z/r,0,-vP.x/r);N=normalize(er+et*dh*k+vec3(0,N.y,0));ao=mix(1.-.3*m,mix(1.,.50,m*x),k);}
 /* the mark of the mould in the centre, and a top that is not flat */
 if(up>.5){vec2 g=vP.xz/max(r,.01)*(exp(-pow((r-2.6)/.35,2.))*.30-exp(-pow((r-3.3)/.35,2.))*.30+exp(-pow((r-24.)/.8,2.))*.05)+uWorn*texture(uWav,vP.xz/80.).rg*.016;N=normalize(N+vec3(g.x,0,g.y));}
 N=normalize(N+vec3(noise(vP.xy*31.)-.5,noise(vP.yz*37.)-.5,noise(vP.zx*41.)-.5)*(.016+.30*w.g));
 N=rot(N,uTurnL);vec3 cam=uCamL-vec3(0,uLift,0),d=normalize(p-cam);if(!gl_FrontFacing)N=-N;float nv=max(-dot(N,d),.03);
 float az0=atan(N.x,N.z),v=clamp((p.y-uLidY)/(uTop-uLidY),0.,1.);vec3 E=mix(eSide(az0,v),eTop(p.xz),smoothstep(.15,.9,N.y));if(uTeeth.z>0.)E=eLabel(az0,p.y);if(N.y<-.3||!gl_FrontFacing)E*=.25;
 float mo=vns(vec2(th*9.,vP.y*.35))*.5+vns(vP.xz*.5)*.5;vec3 K=uLidC*mix(1.,.93+.14*mo,uWorn);vec3 R=reflect(d,N);BL=uLidR*(.36+.62*w.r);vec3 s=(world(p+vec3(0,uLift,0),R)-sunS(R))*(1.-.22*w.r)+min(sunS(R),vec3(12.));BL=0.;
 vec3 F=vec3(.045+.955*pow(1.-nv,5.)*.5);F=mix(F,uLidC*.9+.1*F,uLidM);float sk=smoothstep(uLidY,uLidY+1.2,vP.y);vec3 c=(K*(1.-uLidM*.7)*(1.-F)*E*ao+F*s*mix(.4,1.,ao));c+=w.g*.22*E*mix(uLidC,vec3(1.),.4);c=mix(c,E*vec3(.70,.66,.58),clamp(w.b*mix(.10,.55,up)+w.r*.03,0.,.7));o=finish(c*mix(.75,1.,sk));}`;

/* ---- what moves inside and above the jar: the falling honey and the wooden dipper ---- */
export const streamVert = `in vec3 position;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec4 uS;uniform float uTime,uFl;out vec3 vP,vN;out vec2 vU;
void main(){float y=mix(uS.x,uS.y,uv.y),h=y-uS.x,g=uS.y-y,e=exp(-h/1.7),f=exp(-g/3.2),r=uS.z*(1.+.55*smoothstep(0.,120.,h))+uS.w*e+uFl*f,dr=-uS.w/1.7*e+uFl/3.2*f;float a=uv.x*6.2831853;vec3 n=vec3(sin(a),0,cos(a));vec2 w=vec2(sin(y*.09+uTime*5.),cos(y*.07+uTime*4.))*.16*smoothstep(0.,25.,h)*smoothstep(0.,20.,g);
 r+=.025*uS.z*sin(y*.35+uTime*9.)*smoothstep(4.,30.,h);vP=vec3(n.x*r+w.x,y,n.z*r+w.y);vN=normalize(vec3(n.x,-dr,n.z));vU=vec2(r,h);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(vP,1.);}`;
export const streamFrag = `${common}in vec3 vP,vN;in vec2 vU;out vec4 o;uniform vec3 uSig;uniform float uHoney,uRaw;
void main(){if(vP.y<uHoney-.3)discard;vec3 d=normalize(vP-uCamL),N=normalize(vN);float nv=max(-dot(N,d),.02);vec3 R=reflect(d,N);BL=.03;vec3 s=world(vP,R);BL=0.;vec3 u=refract(d,N,1./1.5);float th=2.*vU.x*max(-dot(u,N),.12);
 BL=.10;vec3 b=mix(world(vP,d),sky(normalize(d-N*.9)),.45*(1.-nv))+.12*eLabel(atan(N.x,N.z),clamp(vP.y,2.,uTop-2.))+.13*uSunE/PI;BL=0.;vec3 T=exp(-uSig*(7.+th*8.));float F=fres(nv,1.,1.5);vec3 c=mix(b*T*mix(.5,1.05,smoothstep(.05,.75,nv)),s,F);o=finish(c);}`;
const envl = `float envl(float y){return 9.9*sqrt(max(1.-pow((y-15.)/16.8,2.),0.));}`;
export const dipVert = `in vec3 position;in vec3 normal;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float uDipY,uDipA,uCoat;out vec3 vP,vN,vQ;out float vC;${envl}
void main(){float c=cos(uDipA),s=sin(uDipA);vec3 p=position,n=normal;float a=atan(p.x,p.z),r=length(p.xz),e=envl(p.y);vC=smoothstep(uCoat+1.2,uCoat-1.2,p.y+1.6*sin(a*3.)+.8*sin(a*7.))*step(p.y,31.)*step(.01,r);if(vC>0.){float k=mix(r,max(r,e)+.35,vC*(.62+.2*sin(a*2.+p.y*.4)));p.xz*=k/max(r,.01);n=normalize(mix(n,normalize(vec3(sin(a),(p.y-15.)*.045,cos(a))),vC*.72));}vQ=position;
 vP=vec3(p.x*c+p.z*s,p.y+uDipY,p.z*c-p.x*s);vN=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(vP,1.);}`;
export const dipFrag = `${common}in vec3 vP,vN,vQ;in float vC;out vec4 o;uniform vec3 uSig;uniform float uHoney,uRaw;${envl}
void main(){if(vP.y<uHoney-.3)discard;vec3 d=normalize(vP-uCamL),N=normalize(vN);if(dot(N,d)>-.03)N=normalize(N-(dot(N,d)+.03)*d);vec3 wood=texture(uWood,vec2(vQ.y*1.15+80.,(atan(vQ.x,vQ.z)*3.+vQ.x*.6)*1.8+235.)/vec2(1000.,700.)).rgb*vec3(.92,.80,.66);
 vec3 E=mix(eLabel(atan(N.x,N.z),clamp(vP.y,5.,uTop-2.)),eTop(vec2(0)),smoothstep(-.1,1.,N.y)*.8);float r=length(vQ.xz),dep=max((vQ.y<31.?envl(vQ.y):3.)-r,0.),nv=max(-dot(N,d),.03);vec3 R=reflect(d,N);BL=mix(.35,.03,vC);vec3 s=world(vP,R);BL=0.;float F=fres(nv,1.,1.5);vec3 T=mix(vec3(1),1.35*exp(-uSig*(9.+dep*9.)),vC);float sh=1.-.55*smoothstep(0.,3.,dep)*(1.-vC*.6);
 vec3 c=wood*E*T*sh*(1.-F)+s*F*mix(.35,1.1,vC);o=finish(c);}`;

/* ---- helpers: the room picture back to light values, and the lens ---- */
export const quadVert = `in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const roomFrag = `precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uT;void main(){vec3 c=pow(texture(uT,vU).rgb,vec3(2.2));o=vec4(min(c/max(1.-c,.02),vec3(40.)),1.);}`;
export const downFrag = `precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;vec3 s(float x,float y){vec3 c=texture(uT,vU+vec2(x,y)*uPx).rgb;return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.10):c;}
void main(){vec3 a=s(0.,0.)*.125+(s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.))*.03125+(s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.))*.0625+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125;o=vec4(a,1.);}`;
export const upFrag = `precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uT,uB;uniform vec2 uPx;uniform float uK;vec3 s(float x,float y){return texture(uT,vU+vec2(x,y)*uPx).rgb;}void main(){vec3 a=(s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))/16.;o=vec4(texture(uB,vU).rgb+a*uK,1.);}`;
/* lens and film: light spilling round bright things (warm), a soft veil, the filmic curve, fall-off at the corners, grain that lives in the mid tones */
export const lensFrag = `precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uT,uGlow,uHalo;uniform vec2 uPx;uniform float uExp,uSeed,uGr,uAsp,uVig;uniform vec3 uCon,uLif;
vec3 agx(vec3 c){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);c=A*max(c,1e-10);c=clamp((log2(c)+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;return 15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;}
vec3 look(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.36));l=dot(c,vec3(.2126,.7152,.0722));return l+1.16*(c-l);}
vec3 agxOut(vec3 c){const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return B*c;}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gr(vec2 p){float a=0.;a+=h(p)+h(p+vec2(1.,0.))*.6+h(p+vec2(-1.,0.))*.6+h(p+vec2(0.,1.))*.6+h(p+vec2(0.,-1.))*.6;return a/3.4-.5;}
void main(){vec3 c=texture(uT,vU).rgb;vec3 b=(texture(uT,vU+vec2(uPx.x,0.)).rgb+texture(uT,vU-vec2(uPx.x,0.)).rgb+texture(uT,vU+vec2(0.,uPx.y)).rgb+texture(uT,vU-vec2(0.,uPx.y)).rgb)*.25;c=mix(c,b,.22);
 vec3 g=texture(uGlow,vU).rgb/5.,w=texture(uHalo,vU).rgb;c=mix(c,g,.075)+max(w-.9,0.)*vec3(.055,.020,.006)+vec3(.0030,.0027,.0023);
 vec2 q=(vU-.5)*vec2(uAsp,1.)/max(uAsp,1.);float v=dot(q,q);c*=uExp*max(1.-uVig*v,.08);c=agxOut(look(agx(c)));c=clamp(c,.002,.998);c=1./(1.+exp(-(uCon*log(c/(1.-c))+uLif)));/* contrast and white balance, matched to the Blender photos */
 float l=dot(c,vec3(.3,.6,.1));vec2 p=floor(gl_FragCoord.xy*uGr);float n=gr(p+uSeed*vec2(37.,91.));c+=n*.030*(.25+smoothstep(0.,.35,l))*(1.-.75*smoothstep(.45,1.,l));o=vec4(c+(h(gl_FragCoord.xy+5.)-.5)/255.,1.);}`;
