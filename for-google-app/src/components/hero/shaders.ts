// Ported from the glass-swirl reference page (branch backup-v1-glass-swirl). They write
// sRGB values straight to the screen.

export const PANE_W = 3.95;
export const PANE_H = (PANE_W * 760) / 1200;

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= .5; } return s; }`;

/** Covers the screen whatever the camera does. */
export const screenVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** The page colour, sinking into the dark with two soft leaks of the current pane's colour. */
export const backdropFragment = /* glsl */ `
varying vec2 vUv;
uniform float uT, uC, uDark;
uniform vec3 uBase, uTint, uTint2;
uniform vec2 uRes;
${NOISE}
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
}`;

/** A wide blur of the beads laid under them: a coloured glow that also works on white. */
export const haloFragment = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uRT;
uniform vec2 uRes;
uniform float uGlow;
vec3 tap(float l){
  vec2 e = exp2(l + 1.)*.75/uRes;
  return (textureLod(uRT, vUv + e, l).rgb + textureLod(uRT, vUv - e, l).rgb
    + textureLod(uRT, vUv + vec2(e.x, -e.y), l).rgb + textureLod(uRT, vUv + vec2(-e.x, e.y), l).rgb)*.25;
}
void main(){ gl_FragColor = vec4(tap(3.2)*.55 + tap(4.6)*.45, uGlow); }`;

/** Light bleeding off the brightest parts of the dark scene. */
export const hazeFragment = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uRT;
uniform vec2 uRes;
uniform float uDark;
${NOISE}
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
}`;

export const beadVertex = /* glsl */ `
varying vec3 vN, vC;
varying float vF;
uniform float uDark;
void main(){
  vC = instanceColor;
  vec4 mv = modelViewMatrix*instanceMatrix*vec4(position, 1.);
  vN = normalize(normalMatrix*normal);
  // by day the fog starts behind the wordmark: any nearer and it washes the letters out
  vF = clamp((-mv.z - mix(11.5, 6., uDark))/9., 0., 1.);
  gl_Position = projectionMatrix*mv;
}`;

export const beadFragment = /* glsl */ `
varying vec3 vN, vC;
varying float vF;
uniform float uDark, uEmit;
uniform vec3 uBase;
void main(){
  vec3 n = normalize(vN);
  float dif = max(0., dot(n, normalize(vec3(-.45,.7,.6))));
  float sp = pow(max(0., dot(n, normalize(vec3(-.3,.55,.8)))), 34.);
  float rim = pow(1. - max(n.z, 0.), 2.6);
  // by day: the true colour face on, with a deeper edge for shape. In the dark: deep shade and a lit rim.
  vec3 day = vC*(.7 + .36*dif) + sp*.3 - rim*vC*.2;
  vec3 night = vC*(.36 + .92*dif) + sp*.8 + rim*mix(vC, vec3(.75,.88,1.), .55)*.75;
  vec3 c = mix(day, night, uDark) + vC*uEmit;
  c = mix(c, mix(uBase, vec3(.03,.045,.1), uDark), vF*.78);
  gl_FragColor = vec4(c, 1.);
}`;

export const glassVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;

/** Frosted glass: a blurred copy of the scene behind it, bent at the rim, with slow currents
    of the pane's own colours. The writing smears into colour while the spiral moves. */
export const glassFragment = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uRT, uTex;
uniform vec2 uRes;
uniform vec3 uA, uB;
uniform float uT, uV, uF, uO, uSeed, uHov;
${NOISE}
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 b = vec2(${(PANE_W / 2).toFixed(3)}, ${(PANE_H / 2).toFixed(3)}), p = (vUv - .5)*2.*b;
  float d = box(p, b, .2), a = clamp(.5 - d/fwidth(d), 0., 1.);
  if(a <= 0.) discard;
  vec2 e = vec2(.01, 0.);
  vec2 n = vec2(box(p + e.xy, b, .2) - box(p - e.xy, b, .2), box(p + e.yx, b, .2) - box(p - e.yx, b, .2))/.02;
  float edge = smoothstep(-.17, 0., d), lip = smoothstep(-.035, -.008, d);
  bool back = !gl_FrontFacing;
  if(back) n.x = -n.x;
  vec2 f = p*.55 + uSeed;
  vec2 w = vec2(fbm(f + uT*.05), fbm(f + 5.2 - uT*.04));
  float k = fbm(f*1.3 + w*2.2 + uT*.03);
  vec2 s = gl_FragCoord.xy/uRes - n*edge*edge*.075 + (w - .5)*.022;
  vec3 g = vec3(0.);
  float lod = mix(3.6, 1.2, edge);
  for(int i = 0; i < 6; i++){
    float t = float(i)*2.39996 + h21(gl_FragCoord.xy)*.6;
    vec2 o = vec2(cos(t), sin(t))*sqrt(float(i) + .5)*.0062;
    o.x *= uRes.y/uRes.x;
    g += textureLod(uRT, s + o, lod).rgb;
  }
  g /= 6.;
  float cur = smoothstep(.3, .78, k);
  vec3 c = g*1.2 + mix(uA*.62, uB, cur)*(.2 + .72*cur);
  c = mix(c, uA*.4, .3);
  c *= .92 - .16*smoothstep(.2, -1., p.y);
  if(!back){
    float v = clamp(uV, -1., 1.)*.05 + (1. - uF)*.012;
    vec3 tx = vec3(0.);
    for(int i = 0; i < 7; i++){
      float t = (float(i) - 3.)/3.;
      float q = texture2D(uTex, vUv + vec2(t*v, 0.)).a;
      tx += q*vec3(smoothstep(1.1, -.6, t), 1. - abs(t)*.55, smoothstep(-1.1, .6, t));
    }
    tx /= vec3(3.95, 5.2, 3.95);
    c = mix(c, vec3(1.), clamp(tx, 0., 1.)*mix(.55, 1., uF));
  }
  float lit = pow(max(0., dot(normalize(n + 1e-4), normalize(vec2(-.5, .85)))), 2.);
  c += edge*edge*uB*.24 + lip*(.16 + .7*lit)*mix(uB, vec3(1.), .55) + uHov*.05;
  c = mix(vec3(.03,.045,.1), c, mix(.72, 1., uF));
  gl_FragColor = vec4(c, a*uO);
}`;
