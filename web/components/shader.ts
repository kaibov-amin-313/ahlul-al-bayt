import { EXT } from "./shamsa";
export const vert = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

// Тёмная стена, в ней резная шамса со стёклами, за ней один источник света.
export const frag = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes,uPtr;uniform float uT,uR;
uniform vec3 uC;                // центр (xy) и радиус
uniform vec4 uA;                // power, engrave, beam, angle
uniform vec4 uB;                // step, lit, veil, wide
#define TAU 6.2831853
#define N 14.
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+7.1;a*=.5;}return v;}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
vec4 tex(vec2 w){return texture2D(uTex,w/(2.*${EXT.toFixed(2)})+.5);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
 vec2 c=uC.xy;
 vec2 src=c+uPtr*.035*uC.z;                 // источник за стеной, чуть идёт за курсором
 float power=uA.x,engr=uA.y,beam=uA.z,ang=uA.w,stp=uB.x,lit=uB.y,veil=uB.z,wide=uB.w;
 mat2 R=rot(ang-stp*TAU/N);
 vec2 v=uv-c,w=R*v/uC.z,ws=R*(src-c)/uC.z;
 float wr=length(w),r=length(uv-src);
 float jit=h21(gl_FragCoord.xy+fract(uT)*31.);

 vec3 gold=vec3(1.,.74,.36),pale=vec3(1.,.93,.78);
 float kk=uR*uA.z*exp(-pow(uB.x-4.,2.)*3.2);gold=mix(gold,vec3(1.,.20,.09),kk*.85);pale=mix(pale,vec3(1.,.62,.46),kk*.6);
 // Кербела: у Имама Хусейна (kk) свет становится багровым
 float air=fbm(uv*2.3+vec2(uT*.018,-uT*.03));
 float air2=fbm(uv*5.1-vec2(uT*.03,uT*.012));

 // стена: глубокая зелень, фактура камня
 float stone=fbm(uv*34.)*.5+fbm(uv*120.)*.5;
 vec3 col=mix(vec3(.004,.010,.008),vec3(.010,.030,.023),smoothstep(1.25,.05,r))*(.78+.44*stone);
 col+=vec3(.012,.052,.036)*power*exp(-r*1.5)*(.5+.9*air);

 // лепесток, которому принадлежит этот угол
 float wt=atan(w.y,w.x),a=TAU/N;
 float sec=mod(floor(wt/a+.5),N);
 float cur=exp(-pow(mod(sec-stp+7.,N)-7.,2.)*2.2);
 float sx=mod(wt/a+.5,N);               // непрерывный номер сектора
 float on=smoothstep(.45,-.35,sx-lit)*smoothstep(-.05,.55,sx+max(0.,lit-13.));
 on=lit>13.99?1.:on;
 float heart=smoothstep(.30,.25,wr);cur*=1.-heart*.85;
 float gate=mix(on,1.,heart);

 // стёкла
 vec4 s=wr<${EXT.toFixed(2)}?tex(w):vec4(0.);
 float d=length(w-ws);
 float back=power*(.045+.95*exp(-d*2.5)+2.1*exp(-d*8.5));
 float breath=.9+.1*sin(uT*.6-wr*5.);
 vec3 glass=s.rgb*s.rgb;
 float melt=fbm(w*16.+3.),seed=fbm(w*70.);
 glass=mix(glass,dot(glass,vec3(.5,.4,.1))*vec3(1.5,.30,.14),kk*.8);
 glass*=mix((.55+.75*melt)*(.82+.36*seed),.8+.3*melt,heart);
 col+=glass*back*breath*engr*(gate*(1.-.1*beam)+.03+beam*cur*1.9);
 // кромка резьбы ловит блик
 float glint=.35+.65*smoothstep(-.2,1.,dot(normalize(w+1e-4),normalize(ws-w+vec2(1e-4))));
 col+=gold*s.a*engr*(.035+(.10+.42*exp(-wr*2.2))*power*(gate*.8+beam*cur*.8+.12))*glint;

 // лучи: свет, прошедший сквозь стёкла, растекается по воздуху
 vec3 rays=vec3(0.);float tw=0.;
 vec2 dir=ws-w;
 for(int i=0;i<26;i++){
  float f=(float(i)+jit)/26.;
  f=f*f*(1.1-.1*f);
  vec2 q=w+dir*f;
  float k=exp(-f*length(dir)*1.25);
  if(dot(q,q)<${(EXT * EXT).toFixed(3)})rays+=tex(q).rgb*k;
  tw+=k;
 }
 rays/=max(tw,.001);
 float shaft=exp(-max(d-.1,0.)*.85)*(.45+.95*air*(.5+air2));
 float far=smoothstep(.04,.5,d)*mix(.5,1.,smoothstep(.75,1.15,wr));
 col+=rays*(rays+.10)*power*engr*shaft*far*(on*(1.-.75*beam)+.03)*1.5;

 // луч к имени
 vec2 bd=vec2(cos(ang),sin(ang));
 float al=dot(uv-c,bd),ac=abs(dot(uv-c,vec2(-bd.y,bd.x)));
 float spread=.028*uC.z+max(al,0.)*.17;
 float bm=beam*power*smoothstep(0.,.25*uC.z,al)*exp(-pow(ac/spread,2.)*2.2)*exp(-al*.95);
 col+=(gold*.62+rays*.5)*bm*(.40+1.05*air*(.4+air2));

 // источник
 float flick=1.+.03*sin(uT*1.7)+.018*sin(uT*4.3);
 col+=pale*power*flick*(.0016/(r*r+.0011))*uC.z;
 col+=gold*power*exp(-r*r/(uC.z*uC.z)*9.)*.16;

 // рассвет
 float hz=exp(-pow(max(uv.y+.5,0.)*2.3,1.2));
 col+=wide*(gold*.30*hz*exp(-uv.x*uv.x*1.1)+vec3(.03,.13,.10)*exp(-(uv.y+.5)*1.7)*.6);

 // пыль в свете
 for(int i=0;i<3;i++){float f=float(i);vec2 g=uv*(10.+f*8.)+vec2(uT*(.05+.03*f),-uT*(.08+.02*f));
  vec2 id=floor(g),fp=fract(g)-.5;float hh=h21(id+f*17.);
  vec2 o=(vec2(h21(id+3.),h21(id+9.))-.5)*.7;
  float tw2=.5+.5*sin(uT*(.6+hh*1.6)+hh*40.);
  float dot_=smoothstep(.05+.02*hh,.0,length(fp-o))*step(.6,hh)*tw2;
  col+=dot_*(gold*.5*bm+(rays*1.6+gold*.05)*power*shaft*engr*(on+.15)+gold*.10*wide);}

 // завеса: свет за тканью
 if(veil>.001){
  float x=uv.x+.06*fbm(vec2(uv.x*3.,uv.y*.8-uT*.05));
  float fold=.5+.5*sin(x*26.+2.4*fbm(vec2(x*5.,uv.y*.4+uT*.02)));
  fold=mix(fold,fbm(vec2(x*9.,uv.y*.3)),.4);
  vec3 cloth=vec3(.004,.016,.012)+vec3(.010,.040,.030)*fold;
  cloth+=gold*exp(-r*2.5)*(.07+.75*fold*fold)+col*.12*fold+pale*exp(-r*r*60.)*.35*fold;
  col=mix(col,cloth,veil*.95);
 }

 col*=1.-.38*smoothstep(.5,1.35,length(uv*vec2(.8,1.)));
 float low=smoothstep(-.02,-.5,uv.y)*(1.-wide);col*=1.-.42*low;
 col=col*(1.+col*.18)/(1.+col*.78);
 col=pow(max(col,0.),vec3(.84));
 col+=(jit-.5)*.018;
 gl_FragColor=vec4(col,1.);
}`;
