// Ported from the glass-swirl reference page (branch backup-v1-glass-swirl). They write
// sRGB values straight to the screen.

export const PANE_W = 3.95;
export const PANE_H = (PANE_W * 760) / 1200;

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= .5; } return s; }`;

/** What the studio looks like in a direction (blender/glass.py packs it) */
export const STUDIO_GLSL = /* glsl */ `
uniform sampler2D uStudio;
vec3 studio(vec3 d, float lod){
  vec2 uv = vec2(.5 - atan(d.x, d.z)/6.28319, .5 + asin(clamp(d.y, -1., 1.))/3.14159);
  vec3 c = textureLod(uStudio, uv, lod).rgb;
  return c*c*c*12.;
}`;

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
}`;

/** Glass marbles: light from the upper left gathers at the lower right, and the studio shines
    on the surface. */
export const beadFragment = /* glsl */ `
varying vec3 vN, vC, vP;
varying float vF;
uniform float uDark, uEmit;
uniform vec3 uBase;
${STUDIO_GLSL}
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
}`;
