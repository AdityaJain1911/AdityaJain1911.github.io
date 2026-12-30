(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,92955,a=>{"use strict";var b=a.i(43476),c=a.i(71645),d=a.i(75056),e=a.i(61786),f=a.i(30353),f=f,g=a.i(98903),h=a.i(38408),i=a.i(90072),j=a.i(35063);a.i(46607);var k=a.i(89970),l=a.i(67644);let m=2*Math.PI,n=j.o.map(l.s),o=j.w.map(a=>(0,l.s)(j.p[a.id].c)),p=j.w.map(a=>(0,l.s)(j.p[a.id].c2)),q=(0,l.s)("#1A73E8"),r=(0,l.s)("#8AB4F8"),s=(a,b)=>(a%b+b)%b;class t{count;word;matrices;colors;seeds;spiral;road;push;velocity;lift;constructor(a,b){this.count=a,this.word=b,this.lift=new Float32Array(n.length),this.matrices=new Float32Array(16*a),this.colors=new Float32Array(3*a),this.seeds=new Float32Array(4*a),this.spiral=new Float32Array(4*a),this.road=new Float32Array(3*a),this.push=new Float32Array(3*a),this.velocity=new Float32Array(3*a);let c=1911,d=()=>(c=16807*c%0x7fffffff)/0x7fffffff,e=()=>(d()+d()+d()-1.5)/1.5;for(let b=0;b<a;b++){this.matrices[16*b+15]=1,this.seeds.set([d(),d(),d(),e()],4*b);let a=8.4*d(),c=d();if(c<.76){let c=.13*e(),f=.13*e(),g=.5>d()?0:Math.PI,h=.74+c;this.spiral.set([g+Math.atan2(f,h),Math.hypot(h,f),a,.8+.75*d()],4*b)}else if(c<.86){let c=2*d()-1,e=.42*Math.floor(a/.42);this.spiral.set([c<0?Math.PI:0,.74*Math.abs(c),e,.62],4*b)}else this.spiral.set([d()*m,1+d()**2*3.2,a,.3+.4*d()],4*b);let f=d()**1.7;this.road.set([3.4*Math.sin(4.6*f)*f+(d()-.5)*1.05,-1.75+.03*e(),7-46*f],3*b)}}step(a,b,c){let{c:d,letter:e,pointer:f,word:g}=l.S,{matrices:h,colors:i,seeds:j,spiral:k,road:t,push:u,velocity:v,lift:w}=this,{dots:x,count:y,step:z}=this.word,A=Math.min(b,1/30),B=g.fontSize*c.unit,C=g.left*c.unit-c.width/2,D=c.height/2-g.baseline*c.unit,E=D+.3*B,F=z*B*.56,G=(0,l.O)(d,0,l.B-1),H=G*l.u+.07*a,I=d+1,J=(0,l.O)(d-(l.B-1));for(let a=0;a<w.length;a++)w[a]+=((a===e)-w[a])*(1-Math.exp(-(12*b)));let K=f?f.x*c.unit-c.width/2:0,L=f?c.height/2-f.y*c.unit:0,M=I<.4?.36*B:.75,N=Math.exp(-(7*A));for(let b=0;b<this.count;b++){let d=3*b,e=4*b,g=j[e],z=j[e+1],O=j[e+2],P=b%y*3,Q=x[P+2],R=b>=y,S=x[P],T=C+S*B,U=D+x[P+1]*B+.02*Math.sin(.9*a+1.7*S),V=R?-(1.5*F):j[e+3]*F*.5+w[Q]*F*3,W=F*(R?.8:1+.14*w[Q]);if(l.S.intro<1){let a=1-(1-(0,l.O)((l.S.intro-.28*g)/.72))**4,c=(1-a)*(5+2.2*z),d=.12+.5*O,e=2.39996*b,f=(0,l.y)(Math.cos(e)*d,T-0,a),h=(0,l.y)(Math.sin(e)*d*.8,U-E,a),i=Math.cos(c),j=Math.sin(c);T=0+f*i-h*j,U=E+f*j+h*i,V+=(1-a)*(z-.5)*3,W*=.35+.65*a}let X=n[Q],Y=X[0],Z=X[1],$=X[2],_=(0,l.k)((0,l.O)((I-.1-.3*g-S/2.9*.12)/.45));if(_>0){let b=s(k[e+2]+G*l.o,8.4)-4.2,d=b-G*l.o,f=k[e]+2.1*d+H,h=k[e+1],i=Math.sin(f)*h,n=1-.8*(0,l.k)((0,l.O)((i-1.9)/.8)),q=(0,l.k)((0,l.O)((4.2-Math.abs(b))/.5)),r=c.x+(Math.cos(f)*h+.025*Math.sin(.5*a+40*g))*c.scale,t=c.y+(b+.025*Math.cos(.4*a+40*z))*c.scale,u=i*c.scale,v=Math.sin(_*Math.PI),w=z*m+3*_,x=v*(.4+.8*g)*c.scale;T=(0,l.y)(T,r,_)+Math.cos(w)*x,U=(0,l.y)(U,t,_)-(.6+.7*z)*x,V=(0,l.y)(V,u,_)+Math.sin(w)*x,W=(0,l.y)(W,c.beadScale*k[e+3]*n*q*c.scale,_);let y=(0,l.O)(Math.round(-d/l.o+.7*j[e+3]),0,l.B-1),A=o[y],B=p[y],C=.85*O;Y=(0,l.y)(Y,(0,l.y)(A[0],B[0],C),_),Z=(0,l.y)(Z,(0,l.y)(A[1],B[1],C),_),$=(0,l.y)($,(0,l.y)(A[2],B[2],C),_)}let aa=(0,l.k)((0,l.O)((J-.38*z)/.55));if(aa>0){let a=.55*Math.sin(aa*Math.PI),b=z*m+3;T=(0,l.y)(T,t[d],aa)+Math.sin(1.7*b)*a,U=(0,l.y)(U,t[d+1],aa)+.8*a,V=(0,l.y)(V,t[d+2],aa)+Math.cos(1.3*b)*a,W=(0,l.y)(W,.085,aa);let c=g*g;Y=(0,l.y)(Y,(0,l.y)(q[0],r[0],c),aa),Z=(0,l.y)(Z,(0,l.y)(q[1],r[1],c),aa),$=(0,l.y)($,(0,l.y)(q[2],r[2],c),aa)}if(f&&aa<1&&1===l.S.intro){let a=T+u[d]-K,b=U+u[d+1]-L,c=Math.hypot(a,b);if(c<M){let e=(1-c/M)**2*60*B*A/Math.max(c,.001);v[d]+=a*e,v[d+1]+=b*e,v[d+2]+=(O-.2)*e*c*1.4}}for(let a=d;a<d+3;a++)v[a]=(v[a]-110*u[a]*A)*N,u[a]+=v[a]*A;let ab=16*b;h[ab]=h[ab+5]=h[ab+10]=W,h[ab+12]=T+u[d],h[ab+13]=U+u[d+1],h[ab+14]=V+u[d+2],i[d]=Y,i[d+1]=Z,i[d+2]=$}}}let u=3002/1200,v=`
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= .5; } return s; }`,w=`
uniform sampler2D uStudio;
vec3 studio(vec3 d, float lod){
  vec2 uv = vec2(.5 - atan(d.x, d.z)/6.28319, .5 + asin(clamp(d.y, -1., 1.))/3.14159);
  vec3 c = textureLod(uStudio, uv, lod).rgb;
  return c*c*c*12.;
}`,x=`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,y=`
varying vec2 vUv;
uniform float uT, uC, uDark;
uniform vec3 uBase, uTint, uTint2;
uniform vec2 uRes;
${v}
void main(){
  vec2 p = vUv;
  float a = max(uRes.x/uRes.y, .95);
  vec3 c = uBase;
  if(uDark > 0.){
    float n = fbm(p*vec2(a, 1.)*1.6 + vec2(uT*.03, uC*.35));
    vec3 deep = mix(vec3(.022,.032,.075), vec3(.035,.05,.12), p.y);
    float l = smoothstep(1.05, 0., length((p - vec2(-.08, .95))*vec2(a*.62, .95)));
    float q = smoothstep(1.15, 0., length((p - vec2(1.05, .02))*vec2(a*.6, .9)));
    deep += mix(uTint, uTint2, .35 + .4*n)*l*l*(.2 + .8*n) + uTint*q*q*(.18 + .6*n);
    deep += (h21(gl_FragCoord.xy + fract(uT)) - .5)*.014;
    // red goes first and blue last, so the page dims through twilight rather than grey
    c = mix(uBase, deep, pow(vec3(uDark), vec3(.62, .8, 1.35)));
  }
  gl_FragColor = vec4(c, 1.);
}`,z=`
varying vec2 vUv;
uniform sampler2D uRT;
uniform vec2 uRes;
uniform float uGlow;
vec3 tap(float l){
  vec2 e = exp2(l + 1.)*.75/uRes;
  return (textureLod(uRT, vUv + e, l).rgb + textureLod(uRT, vUv - e, l).rgb
    + textureLod(uRT, vUv + vec2(e.x, -e.y), l).rgb + textureLod(uRT, vUv + vec2(-e.x, e.y), l).rgb)*.25;
}
void main(){ gl_FragColor = vec4(tap(3.2)*.55 + tap(4.6)*.45, uGlow); }`,A=`
varying vec2 vUv;
uniform sampler2D uRT;
uniform vec2 uRes;
uniform float uDark;
${v}
vec3 hot(float l){
  vec2 e = exp2(l + 1.)*.75/uRes;
  vec3 c = textureLod(uRT, vUv + e, l).rgb + textureLod(uRT, vUv - e, l).rgb
    + textureLod(uRT, vUv + vec2(e.x, -e.y), l).rgb + textureLod(uRT, vUv + vec2(-e.x, e.y), l).rgb;
  return max(c*.25 - .3, 0.);
}
void main(){
  vec3 c = hot(2.)*.14 + hot(3.5)*.32 + hot(5.)*.46;
  c += (h21(gl_FragCoord.xy) - .5)*.008;
  gl_FragColor = vec4(c*uDark, 1.);
}`,B=`
varying vec3 vN, vC, vP;
varying float vF;
uniform float uDark;
void main(){
  vC = instanceColor;
  vec4 mv = modelViewMatrix*instanceMatrix*vec4(position, 1.);
  vN = normalize(normalMatrix*normal);
  vP = mv.xyz;
  // by day the fog starts behind the wordmark: any nearer and it washes the letters out
  vF = clamp((-mv.z - mix(11.5, 6., uDark))/9., 0., 1.);
  gl_Position = projectionMatrix*mv;
}`,C=`
varying vec3 vN, vC, vP;
varying float vF;
uniform float uDark, uEmit;
uniform vec3 uBase;
${w}
void main(){
  vec3 n = normalize(vN), v = normalize(vP);
  float dif = max(0., dot(n, normalize(vec3(-.45,.7,.6))));
  // the light that went through and comes out at the far side
  float through = pow(max(0., dot(n, normalize(vec3(.42,-.62,.5)))), 3.);
  float sp = pow(max(0., dot(n, normalize(vec3(-.3,.55,.8)))), 34.);
  float fresnel = .04 + .5*pow(1. - max(-dot(n, v), 0.), 5.);
  vec3 shine = min(studio(reflect(v, n), 2.)*fresnel, .6);
  float rim = pow(1. - max(n.z, 0.), 2.6);
  // by day: the true colour face on, with a deeper edge for shape. In the dark: deep shade and a lit rim.
  vec3 day = vC*(.69 + .34*dif + .14*through) + sp*.32 + shine*.3 - rim*vC*.2;
  vec3 night = vC*(.3 + .88*dif + .42*through) + sp*.7 + shine*.6 + rim*mix(vC, vec3(.75,.88,1.), .3)*.5;
  vec3 c = mix(day, night, uDark) + vC*uEmit;
  c = mix(c, mix(uBase, vec3(.03,.045,.1), uDark), vF*.78);
  gl_FragColor = vec4(c, 1.);
}`,D=`
attribute vec3 flat3;
varying vec3 vFlat, vWorld;
varying mat3 vTurn;
void main(){
  vFlat = flat3;
  vec4 w = modelMatrix*vec4(position, 1.);
  vWorld = w.xyz;
  // the card's own turn and size, so a direction can go back and forth
  vTurn = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz));
  gl_Position = projectionMatrix*viewMatrix*w;
}`,E=`
varying vec3 vFlat, vWorld;
varying mat3 vTurn;
uniform mat4 projectionMatrix;
uniform sampler2D uRT, uTex;
uniform vec3 uA, uB;
uniform float uV, uF, uO, uHov;

const vec2 SIZE = vec2(1.9750, ${(u/2).toFixed(4)});
const float CORNER = 0.3000, HALF = 0.1500, ROUND = 0.2100, BEND = 5.2000;

float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }

/** Outwards direction and distance to the rim */
vec3 rim(vec2 p){
  vec2 q = abs(p) - SIZE + CORNER, s = sign(p);
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - CORNER;
  vec2 n = q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.);
  return vec3(n*s, d);
}
/** The rounded face: its normal, and its height above the middle of the slab */
vec4 face(vec2 p){
  vec3 r = rim(p);
  float t = clamp(1. + r.z/ROUND, 0., .995), s = sqrt(1. - t*t);
  return vec4(normalize(vec3(r.xy*t/ROUND, s/HALF)), s*HALF);
}
vec3 bend(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x*c + v.z*s, v.y, v.z*c - v.x*s); }

${w}

/** One ray through the slab. Gives the direction it leaves in. */
vec3 cross3(vec3 v, vec4 near, float ior, out vec2 through, out float len, out bool mirror){
  vec3 r = refract(v, near.xyz, 1./ior);
  len = (near.w + HALF)/max(-r.z, .25);
  through = vFlat.xy + r.xy*len;
  vec4 far = face(through);
  vec3 back = vec3(far.xy, -far.z), o = refract(r, -back, ior);
  // past the critical angle the back is a mirror
  mirror = dot(o, o) < .01;
  return mirror ? reflect(r, -back) : o;
}
/** Where on the screen a ray that leaves the card in this direction ends up */
vec2 landing(vec3 w){
  vec4 clip = projectionMatrix*viewMatrix*vec4(vWorld + w*2.1, 1.);
  return clip.xy/max(clip.w, .1)*.5 + .5;
}
vec3 blurred(vec2 uv, float turn, float spread, float lod){
  vec3 sum = vec3(0.);
  for(int k = 0; k < 6; k++){
    float t = turn + float(k)*2.39996;
    vec2 s = uv + vec2(cos(t), sin(t))*sqrt(float(k) + .5)*spread*vec2(.7, 1.);
    sum += textureLod(uRT, clamp(s, .002, .998), lod).rgb;
  }
  return sum/6.;
}

void main(){
  float side = vFlat.z < 0. ? -1. : 1., a = vFlat.x/BEND;
  vec3 view = normalize(vWorld - cameraPosition);
  // into the card's own space, before the bend, with the near face always towards +z
  vec3 v = bend(view*vTurn, -a);
  v.z *= side;
  vec4 near = face(vFlat.xy);
  vec3 n = near.xyz;
  float facing = clamp(-dot(v, n), 0., 1.), fresnel = .04 + .96*pow(1. - facing, 5.);
  float edge = smoothstep(-ROUND, -.01, rim(vFlat.xy).z);

  vec2 through;
  float path;
  bool mirror;
  vec3 o = cross3(v, near, 1.45, through, path, mirror);
  vec3 w = vTurn*bend(vec3(o.xy, o.z*side), a);
  float turn = h21(gl_FragCoord.xy)*.7;
  vec3 seen, inner;
  if(edge < .001){
    // the flat middle doesn't split the colours, so one ray does for all three
    seen = blurred(landing(w), turn, .0095, 2.8);
    inner = studio(w, 1.5)*.07;
  } else {
    float spread = mix(.0095, .0015, edge), lod = mix(2.8, .5, edge);
    for(int i = 0; i < 3; i++){
      // more spread than real glass, which would need a prism to show it
      vec2 p;
      float len;
      o = cross3(v, near, 1.4 + float(i)*.05, p, len, mirror);
      w = vTurn*bend(vec3(o.xy, o.z*side), a);
      seen[i] = blurred(landing(w), turn, spread, lod)[i];
      inner[i] = studio(w, 1.5)[i]*(mirror ? .95 : .07);
    }
  }

  // the colour is in the glass: more of it where the light travels further
  vec3 tint = mix(vec3(1.), uA*1.25 + .1, clamp(path*1.5, 0., .7));
  // a little darker than what is behind it, so the writing always stands out
  vec3 c = seen*tint*mix(.74, 1.25, edge);
  c += uA*mix(.08, .24, smoothstep(-SIZE.y, SIZE.y, vFlat.y)) + uB*pow(edge, 3.)*.34;

  // the polished front, and what shines through from behind. Over the flat middle both stay
  // faint, because the writing is there.
  vec3 m = reflect(v, n);
  vec3 bounce = studio(vTurn*bend(vec3(m.xy, m.z*side), a), mix(1.6, .6, edge));
  vec3 sheen = inner*mix(uB, vec3(1.), .4) + bounce*fresnel*mix(1.05, 3.4, edge);
  c += sheen/(1. + sheen*mix(6., 0., edge)) + uHov*.05;
  c = c/(1. + max(max(c.r, max(c.g, c.b)) - .85, 0.)*.6);

  // the writing sits on the back face, so it shifts against the reflections. It goes on last:
  // it has to stay the brightest thing on the card.
  if(side > 0.){
    float smear = clamp(uV, -1., 1.)*.05 + (1. - uF)*.012;
    vec2 at = through/(SIZE*2.) + .5;
    vec3 ink = vec3(0.);
    for(int i = 0; i < 7; i++){
      float t = (float(i) - 3.)/3.;
      float q = texture2D(uTex, at + vec2(t*smear, 0.)).a;
      ink += q*vec3(smoothstep(1.1, -.6, t), 1. - abs(t)*.55, smoothstep(-1.1, .6, t));
    }
    ink /= vec3(3.95, 5.2, 3.95);
    c = mix(c, vec3(1.), clamp(ink, 0., 1.)*mix(.55, 1., uF));
  }

  c = mix(vec3(.03, .045, .1), c, mix(.72, 1., uF));
  gl_FragColor = vec4(c, uO);
}`,F=2*Math.PI,G={caseforge(a){for(let b=0;b<48;b++){let c=b/48*F;a(Math.cos(c),Math.sin(c),b%12?.032:.062)}for(let b=0;b<9;b++)a(0,-(.085*b),.034);for(let b=1;b<7;b++)a(.085*b,.05*b,.034)},threads(a){for(let b=0;b<6;b++){let c=b/6*F-1.571,d=(b+1)/6*F-1.571,e=.78*Math.cos(c),f=.78*Math.sin(c);for(let b=0;b<12;b++){let c=b/12*F;a(e+.17*Math.cos(c),f+.17*Math.sin(c),.034)}a(e,f,.06);for(let b=1;b<6;b++){let c=.22+b/6*.56;a(e+(.78*Math.cos(d)-e)*c,f+(.78*Math.sin(d)-f)*c,.02)}}},gostops(a){for(let b=0;b<9;b++)for(let c=0;c<9;c++){let d=-1+.25*b+c%2*.12,e=-.95+.235*c-.03*b;for(let b=0;b<3;b++)a(e-.014*b,d+.05*b,.034-.008*b)}},metrics(a){for(let b=0;b<26;b++){let c=b/25;a(-1+2*c,.85-c**1.5*1.65,.042),b%2&&a(-1+2*c,.62+.13*Math.sin(2.4*b),.024)}},cfo(a){for(let b=0;b<5;b++){let c=.2+.2*b,d=12+11*b;for(let e=0;e<d;e++){let f=e/d*F;a(Math.cos(f)*c,Math.sin(f)*c,4===b?.034:.026)}}},weekend(a){for(let b=0;b<10;b++){let c=-.86+b%5*.43,d=b<5?-.3:.3,e=2===b;for(let b=0;b<(e?4:1);b++){let f=e?6*b||1:14,g=e?.058*b:.15;for(let b=0;b<f;b++){let h=b/f*F;a(c+Math.cos(h)*g,d+Math.sin(h)*g,e?.03:.018)}}}}};var H=a.i(16530);let I=(0,l.s)("#FFFFFF"),J=(0,l.s)("#202124"),K=a=>new i.cE(...(0,l.s)(a)),L=j.w.map(a=>K(j.p[a.id].c)),M=j.w.map(a=>K(j.p[a.id].c2)),N=K("#1A73E8"),O=K("#8AB4F8");class P{studio=(function(){let a=new i.H5().load("/for/google/glass/studio.webp");return a.colorSpace=i.Ik,a.wrapS=i.FP,a.minFilter=i.Q4,a})();shared=(function(a){return{uT:{value:0},uC:{value:-1},uV:{value:0},uDark:{value:0},uGlow:{value:0},uEmit:{value:.1},uBase:{value:new i.cE(...I)},uTint:{value:K(j.p.caseforge.c)},uTint2:{value:K(j.p.caseforge.c2)},uRes:{value:new i.wq(1,1)},uRT:{value:null},uStudio:{value:a}}})(this.studio);field;target=new i.qL(4,4,{generateMipmaps:!0,minFilter:i.Q4,magFilter:i.VV});glassScene=new i.P6;postScene=new i.P6;screen=new i.CQ(2,2);pane=(function(){let a=[];for(let b=0;b<=8;b++){let c=b/8*(Math.PI/2);a.push({points:function(a){let b=u/2-.3,c=.3-a,d=[],e=[[1.675,b],[-1.675,b],[-1.675,-b],[1.675,-b]];return e.forEach(([a,b],f)=>{for(let e=0;e<=10;e++){let g=(f+e/10)*Math.PI/2;d.push([a+Math.cos(g)*c,b+Math.sin(g)*c])}let[g,h]=e[(f+1)%4],i=(f+1)*Math.PI/2,j=f%2?6:16;for(let e=1;e<j;e++){let f=e/j;d.push([a+(g-a)*f+Math.cos(i)*c,b+(h-b)*f+Math.sin(i)*c])}}),d}(.21*(1-Math.cos(c))),z:.15*Math.sin(c)})}let b=a[8].points;for(let c of[.8,.55,.28,0])a.push({points:b.map(([a,b])=>[a*c,b*c]),z:.15});let c=b.length,d=[],e=[],f=[],g=[];for(let b of[1,-1]){let h=e.length/3;for(let{points:c,z:g}of a)for(let[a,h]of c){let c=a/5.2,i=5.2+g*b;d.push(Math.sin(c)*i,h,Math.cos(c)*i-5.2),e.push(a,h,g*b),f.push(a/3.95+.5,h/u+.5)}for(let d=0;d<a.length-1;d++)for(let a=0;a<c;a++){let e=(a+1)%c,f=h+d*c+a,i=h+d*c+e,[j,k]=[f+c,i+c];b>0?g.push(f,i,k,f,k,j):g.push(f,k,i,f,j,k)}}let h=new i.ld;return h.setAttribute("position",new i.ki(d,3)),h.setAttribute("flat3",new i.ki(e,3)),h.setAttribute("uv",new i.ki(f,2)),h.setIndex(g),h})();sphere;backdrop;halo;haze;beads;panes;view={unit:1,width:1,height:1,scale:1,x:0,y:0,beadScale:.075};lastC=l.S.c;parallax={x:0,y:0};constructor(a,b,c){this.field=new t(a,(0,H.S)(b,a)),this.sphere=a>800?new i.Gu(1,16,12):new i.Gu(1,14,10);let d=this.shared;d.uRT.value=this.target.texture;let e={vertexShader:x,depthTest:!1,depthWrite:!1};this.backdrop=new i.Zg({...e,uniforms:d,fragmentShader:y}),this.halo=new i.Zg({...e,uniforms:d,fragmentShader:z,blending:i.UM,blendSrcAlpha:i.Vt}),this.haze=new i.Zg({...e,uniforms:d,fragmentShader:A,transparent:!0,blending:i.tq}),this.beads=new i.Zg({uniforms:d,vertexShader:B,fragmentShader:C}),this.panes=j.w.map((a,e)=>{let f;return f={...d,uTex:{value:function(a,b,c){let d=document.createElement("canvas");d.width=1200,d.height=760;let e=d.getContext("2d"),{stat:f,lab:g}=j.p[a.id];e.fillStyle="#fff",G[a.id]((a,b,c)=>{e.beginPath(),e.arc(880+205*a,300+205*b,205*c,0,F),e.fill()});let[h,...k]=a.name.split(" "),l=a.name.length>11?[h,k.join(" ")]:[a.name];e.font=`600 116px ${b}`,e.letterSpacing="-4px",l.forEach((a,b)=>e.fillText(a,78,676-(l.length-1-b)*120)),e.letterSpacing="-1px",e.font=`600 62px ${b}`,e.fillText(f,80,138),e.globalAlpha=.82,e.letterSpacing="0px",e.font=`500 34px ${b}`,e.fillText(g,82,190);let m=new i.Nk(d);return m.colorSpace=i.Ik,m.anisotropy=Math.min(8,c),m.minFilter=i.Q4,m}(a,b,c)},uA:{value:L[e]},uB:{value:M[e]},uF:{value:0},uO:{value:1},uHov:{value:0}},new i.Zg({transparent:!0,depthWrite:!1,vertexShader:D,fragmentShader:E,uniforms:f})})}resize(a,b,c,d){let e=Math.round(b*d),f=Math.round(c*d);this.shared.uRes.value.set(e,f),this.target.setSize(Math.max(2,e>>1),Math.max(2,f>>1));let g=Math.tan(a.fov*Math.PI/360),{view:h}=this;h.height=2*a.position.z*g,h.width=h.height*a.aspect,h.unit=h.height/c;let i=2*(a.position.z-l.A)*g,j=i*a.aspect,k=b>=768;h.scale=Math.min(1,(k?.56*j:.88*j)/3.95,k?9:.4*i/u),h.x=k?.19*j:0,h.y=k?.12:.2*i,h.beadScale=k?.068:.085}frame(a,b,c,d,e,f,g,h){let{shared:i,view:j}=this,{c:k,dark:m,pointer:n}=l.S,o=Math.min(h,.05),p=document.documentElement.classList.contains("dark"),q=(k-this.lastC)/Math.max(o,.001);this.lastC=k,i.uT.value=g,i.uC.value=k,i.uV.value+=((0,l.O)(.55*q,-1,1)-i.uV.value)*Math.min(1,10*o);let r=i.uBase.value,s=p?J:I,t=1-Math.exp(-(9*o));r.set((0,l.y)(r.x,s[0],t),(0,l.y)(r.y,s[1],t),(0,l.y)(r.z,s[2],t)),i.uDark.value=m,i.uGlow.value=(p?.62:.16)*(1-m)*(0,l.k)(l.S.intro),i.uEmit.value=.1+.03*Math.sin(1.6*g)+(p?.14*(1-m):0);let u=(0,l.O)(k,0,l.B-1),v=1-Math.exp(-(2.5*o)),w=k>l.B-.6;i.uTint.value.lerp(w?N:L[Math.round(u)],v),i.uTint2.value.lerp(w?O:M[Math.round(u)],v);let x=(0,l.O)(k+1),y=n?n.x*j.unit/j.width*2-1:0,z=n?1-n.y*j.unit/j.height*2:0;this.parallax.x+=(y-this.parallax.x)*Math.min(1,4*o),this.parallax.y+=(z-this.parallax.y)*Math.min(1,4*o);let A=this.parallax.x*x,B=this.parallax.y*x;c.position.set(.35*A,.22*B,c.position.z),c.lookAt(.08*A,.05*B,0),this.field.step(g,o,j),d.instanceMatrix.needsUpdate=!0,d.instanceColor&&(d.instanceColor.needsUpdate=!0);let C=(0,l.O)((k+.62)/.6),D=(0,l.O)((k-(l.B-1))/.34),E=j.x>0,F=!1;e.forEach((a,b)=>{if(!a)return;let{uF:c,uO:d,uHov:e}=this.panes[b].uniforms,g=(u-b)*l.u,h=Math.abs(u-b);a.position.set(j.x+Math.sin(g)*l.A*j.scale,j.y+((u-b)*l.o-(1-(0,l.k)(C))*2.2+D*D*2.4)*j.scale,Math.cos(g)*l.A*j.scale),a.rotation.set(-(.05*B),g+.07*A+(E?-.1:0),0),a.scale.setScalar(j.scale),a.renderOrder=Math.round(100*a.position.z),c.value=(0,l.k)((0,l.O)(1-1.15*h)),d.value=(0,l.k)(C)*(1-(0,l.k)(D))*(0,l.O)((2.75-h)/.6),e.value+=((b===f)-e.value)*.15,a.visible=d.value>.004,F||=a.visible}),this.halo.visible=!1,a.setRenderTarget(this.target),a.render(b,c),this.halo.visible=i.uGlow.value>0,a.setRenderTarget(null),a.render(b,c),a.autoClear=!1,m>0&&a.render(this.postScene,c),F&&a.render(this.glassScene,c),a.autoClear=!0}dispose(){this.panes.forEach(a=>{a.uniforms.uTex.value.dispose(),a.dispose()}),[this.backdrop,this.halo,this.haze,this.beads].forEach(a=>a.dispose()),[this.screen,this.pane,this.sphere].forEach(a=>a.dispose()),this.studio.dispose(),this.target.dispose()}}function Q({count:a,family:d,onPane:e}){let{gl:i,camera:m,size:n,viewport:o}=(0,h.f)(),p=(0,c.useRef)(null),q=(0,c.useRef)([]),[r,s]=(0,c.useState)(-1),t=(0,c.useMemo)(()=>new P(a,d,i.capabilities.getMaxAnisotropy()),[a,d,i]);return(0,c.useEffect)(()=>()=>t.dispose(),[t]),(0,c.useEffect)(()=>{t.resize(m,n.width,n.height,o.dpr)},[t,m,n,o.dpr]),(0,c.useEffect)(()=>{if(1===l.S.intro)return;if(l.S.c>-1){l.S.intro=1;return}let a=k.f.to(l.S,{intro:1,duration:1.2,ease:"none"});return()=>void a.kill()},[]),(0,c.useEffect)(()=>(document.body.style.cursor=r>=0?"pointer":"",()=>void(document.body.style.cursor="")),[r]),(0,g.f)(({gl:a,scene:b,clock:c},d)=>{p.current&&t.frame(a,b,m,p.current,q.current,r,c.elapsedTime,d)},1),(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("mesh",{geometry:t.screen,material:t.backdrop,frustumCulled:!1,renderOrder:-10}),(0,b.jsx)("mesh",{geometry:t.screen,material:t.halo,frustumCulled:!1,renderOrder:-9}),(0,b.jsxs)("instancedMesh",{ref:p,args:[t.sphere,t.beads,a],frustumCulled:!1,raycast:()=>null,children:[(0,b.jsx)("instancedBufferAttribute",{attach:"instanceMatrix",args:[t.field.matrices,16]}),(0,b.jsx)("instancedBufferAttribute",{attach:"instanceColor",args:[t.field.colors,3]})]}),(0,f.q)((0,b.jsx)("mesh",{geometry:t.screen,material:t.haze,frustumCulled:!1}),t.postScene),(0,f.q)(j.w.map((a,c)=>(0,b.jsx)("mesh",{ref:a=>{q.current[c]=a},geometry:t.pane,material:t.panes[c],onClick:a=>{a.stopPropagation(),e(c)},onPointerOver:a=>{a.stopPropagation(),s(c)},onPointerOut:()=>s(a=>a===c?-1:a)},a.id)),t.glassScene)]})}a.s(["default",0,function({running:a,onLost:f,...g}){let[h,i]=(0,c.useState)(!1);return(0,b.jsxs)(d.f,{"aria-hidden":!0,dpr:h?1:[1,1.5],gl:{powerPreference:"high-performance",antialias:!0},resize:{scroll:!1,debounce:0},frameloop:a?"always":"never",camera:{fov:36,position:[0,0,10],near:.1,far:90},flat:!0,linear:!0,onCreated:({gl:a})=>{let b=a.domElement;b.addEventListener("webglcontextlost",()=>b.isConnected&&f())},children:[(0,b.jsx)(e.f,{onDecline:()=>i(!0)}),(0,b.jsx)(Q,{...g})]})}],92955)},76675,function(a){a.n(a.i(92955))}]);