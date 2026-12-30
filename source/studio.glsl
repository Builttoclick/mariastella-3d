/* studio.glsl: the kitchen light, shared by the light tracer and the live model: a 360 degree picture of the room (room.mjs), the sun through the left window, and where that sun lands on the table. */
uniform sampler2D uEnv;   // the room, by direction
uniform vec4 uWin[3];     // the window and the two soft panels: azimuth centre and half, elevation centre and half
uniform vec3 uSunD,uSunE; // towards the sun, and its power on a surface that faces it
uniform vec4 uPane;       // the left window in metres: z0,y0,z1,y1
uniform vec2 uSunR;       // how wide the sun looks (radians), and how far it is in mm if it is a lamp (0 = the sun)
uniform sampler2D uWav;   // relief of the plastic, repeats
const float PI=3.14159265;const vec4 TAB=vec4(-1100.,-460.,1100.,520.);
float BL=0.,WV=1.,LV=0.; // WV: how much the plastic wall undulates (the live model sets it from uWorn). LV: leaf shadows on the table, off: they read as stains
float az(vec3 d){return atan(d.x,d.z);} float el(vec3 d){return asin(clamp(d.y,-1.,1.));}
float gap(float a,float b){float d=abs(a-b);return min(d,2.*PI-d);}
vec3 env(vec3 d){return textureLod(uEnv,vec2(az(d)/(2.*PI)+.5,el(d)/PI+.5),log2(max(BL*200.,1.))).rgb;}
bool inWin(vec3 d){float a=az(d),e=el(d);for(int i=0;i<3;i++)if(gap(a,uWin[i].x)<uWin[i].y&&abs(e-uWin[i].z)<uWin[i].w)return true;return false;}
bool onTab(vec2 q){return q.x>TAB.x&&q.y>TAB.y&&q.x<TAB.z&&q.y<TAB.w;}
float hs2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs2(i),hs2(i+vec2(1,0)),f.x),mix(hs2(i+vec2(0,1)),hs2(i+vec2(1,1)),f.x),f.y);}
float ss(float x,float s){return smoothstep(-s,s,x);}
/* the patch of sun on the table: window frame, glazing bars, and leaves away from the jar */
float pane(vec2 q){if(uSunR.y>0.){vec3 l=uSunD*uSunR.y;float r=uSunR.y/length(l-vec3(q.x,0.,q.y));return r*r*r*mix(.10,1.,smoothstep(1330.,1060.,length(q-l.xz)));/* the edge of the pool of light under the shade */}float t=(q.x*.001+1.9)/max(-uSunD.x,.05),z=q.y*.001+t*uSunD.z,y=t*uSunD.y;const float s=.055;vec2 m=.5*(uPane.xy+uPane.zw);float k=ss(z-uPane.x-.035,s)*ss(uPane.z-.035-z,s)*ss(y-uPane.y-.035,s)*ss(uPane.w-.035-y,s);k*=1.-(ss(z-m.x+.017,s)-ss(z-m.x-.017,s));k*=1.-(ss(y-m.y+.017,s)-ss(y-m.y-.017,s));
 vec2 u=mat2(.8,.6,-.6,.8)*q;float n=vns(u/vec2(62.,30.))*.62+vns(u/vec2(24.,15.)+9.)*.38,l=length(q-vec2(60.,60.));return k*mix(.80,1.,LV)*(1.-.82*LV*smoothstep(.50,.62,n)*smoothstep(170.,270.,l));}
/* the plastic is not a perfect cylinder: slope of the wall, in radians */
vec2 wave(float a,float y){return WV*(texture(uWav,vec2(a/PI,y/116.)).rg*vec2(.020,.014)+texture(uWav,vec2(a/PI*3.+.37,y/40.)).rg*vec2(.006,.006));}
vec3 bend(vec3 n,float a,float y,float k){vec2 w=wave(a,y)*k;float c=max(length(n.xz),1e-4);return normalize(n+vec3(n.z,0.,-n.x)/c*w.x+vec3(0.,w.y,0.)*c);}
vec3 srgb(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
