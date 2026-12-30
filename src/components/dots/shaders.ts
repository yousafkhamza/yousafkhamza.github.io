/**
 * The dots are drawn by the graphics card: every point is a small lit ball. One
 * program draws two things, picked by `uMode`: 0 the shape, 1 the floor under it.
 */
export const VERT = `
precision highp float;
attribute vec3 aA;      // where the dot sits in the current shape (or on the floor)
attribute vec3 aB;      // ... and in the next one
attribute float aSeed;
uniform vec2 uRes, uCentre, uMouse, uShockAt;
uniform float uS, uDpr, uT, uE, uIn, uAngA, uAngB, uYaw, uPitch, uShock, uTypeA, uTypeB, uMode, uFloor, uReach, uPush;
varying float vH, vDepth, vGlow, vFade;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// what makes each shape feel alive; xyz = moved point, w = how brightly it glows
vec4 live(vec3 p, float type) {
  float g = 0.0;
  if (type < 0.5) {                                    // rack: lights blink, load climbs the servers
    float light = step(0.46, p.x) * step(0.5, p.z);
    g = light * step(0.35, fract(aSeed * 7.0 + uT * (0.5 + aSeed)));
    g = max(g, 0.75 * smoothstep(0.16, 0.0, abs(p.y + 1.5 - mod(uT * 0.55, 3.4))));
  } else if (type < 1.5) {                             // helm: the wheel turns
    p.xy = rot(uT * 0.22) * p.xy;
    g = 0.6 * smoothstep(0.5, 0.0, abs(length(p.xy) - mod(uT * 0.5, 2.2)));
  } else if (type < 2.5) {                             // core: a heartbeat inside a moving shell
    float l = length(p);
    float beat = pow(0.5 + 0.5 * sin(uT * 2.4), 3.0);
    if (l < 0.6) { p *= 1.0 + 0.16 * beat; g = 0.35 + 0.65 * beat; }
    else { p *= 1.0 + 0.055 * sin(p.y * 5.0 - uT * 2.0 + p.x * 2.0); g = 0.35 * smoothstep(0.8, 1.0, sin(p.y * 3.0 - uT * 2.4)); }
  } else if (type < 3.5) {                             // tower: light runs up to the top
    g = smoothstep(0.22, 0.0, abs(p.y + 1.4 - mod(uT * 0.7, 3.6)));
    g = max(g, step(1.28, p.y) * (0.5 + 0.5 * sin(uT * 4.0)));
  } else if (type > 4.5 && type < 5.5) {               // chat: the two bubbles take turns
    float top = step(-0.12, p.y);
    p.z += mix(-0.16, 0.16, top) + 0.1 * sin(uT * 1.3 + top * 3.14);
    p.y += 0.04 * sin(uT * 1.3 + top * 3.14);
  } else {                                             // @ and the controller: a slow ripple
    p.z += 0.09 * sin(p.x * 3.0 - uT * 1.6);
    g = 0.45 * smoothstep(0.7, 1.0, sin(p.x * 2.2 + p.y - uT * 1.5));
  }
  return vec4(p, g);
}

void main() {
  vec3 p;
  float size = 1.0;
  vFade = 1.0;
  vGlow = 0.0;

  if (uMode < 0.5) {
    vec4 a = live(aA, uTypeA), b = live(aB, uTypeB);
    a.xz = rot(uAngA) * a.xz;
    b.xz = rot(uAngB) * b.xz;
    float k = clamp((uE - aSeed * 0.35) / 0.65, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    p = mix(a.xyz, b.xyz, k);
    vGlow = mix(a.w, b.w, k);
    float mid = sin(k * 3.14159);
    float an = aSeed * 43.0;
    p += vec3(cos(an), sin(an * 1.7) * 0.7, sin(an)) * mid * 0.55;     // fly apart, then land
    float i = clamp((uIn - aSeed * 0.4) / 0.6, 0.0, 1.0);
    i = 1.0 - pow(1.0 - i, 3.0);
    p = mix(vec3(cos(an), sin(an * 1.7), sin(an)) * (1.8 + aSeed), p, i);
    vFade = i;
    size = 0.72 + 0.7 * aSeed * aSeed * aSeed + vGlow * 0.55;
  } else {
    float d = length(aA.xz);
    p = vec3(aA.x, -1.42 + 0.05 * sin(d * 5.0 - uT * 1.8), aA.z);
    vFade = smoothstep(uFloor, uFloor * 0.25, d) * uIn;
    size = 0.8;
  }

  vH = clamp((p.y + 1.3) / 2.6, 0.0, 1.0);
  p.xz = rot(uYaw) * p.xz;
  p.yz = rot(uPitch) * p.yz;
  float pr = 3.4 / max(0.6, 3.4 - p.z);
  vec2 s = uCentre + vec2(p.x, -p.y) * uS * pr;

  // the pointer or finger pushes dots aside, uReach pixels around it; a click sends a ring through them
  vec2 m = s - uMouse;
  float q = length(m);
  if (q < uReach && q > 0.0) s += m / q * (uReach - q) * uPush;
  if (uShock >= 0.0) {
    vec2 w = s - uShockAt;
    float l = length(w), ring = uShock * 620.0;
    float hit = exp(-pow((l - ring) / 60.0, 2.0)) * (1.0 - uShock);
    s += w / max(l, 1.0) * hit * 58.0;
    vGlow = max(vGlow, hit);
  }

  vDepth = clamp((p.z + 1.4) / 2.8, 0.0, 1.0);
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, -p.z * 0.2, 1.0);
  gl_PointSize = max(1.6, 0.0118 * uS * pr * size) * 2.0 * uDpr * 0.72;
}`;

export const FRAG = `
precision highp float;
uniform float uDark, uMode;
uniform vec3 uBg;
varying float vH, vDepth, vGlow, vFade;

vec3 hsl(float h, float s, float l) {
  vec3 k = clamp(abs(mod(h / 60.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return l + s * (k - 0.5) * (1.0 - abs(2.0 * l - 1.0));
}

void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0 || vFade < 0.02) discard;
  // violet at the bottom, pink, then red (peach on dark) at the top
  vec3 col = uDark > 0.5 ? hsl(250.0 + vH * 126.0, 0.8, 0.7 + vH * 0.07) : hsl(250.0 + vH * 88.0, 0.64, 0.53 - vH * 0.05);
  if (uMode > 0.5) col = mix(col, uBg, 0.3);
  else {
    // a ball lit from the upper left
    vec3 n = vec3(c.x, -c.y, sqrt(1.0 - d));
    float lit = max(0.0, dot(n, normalize(vec3(-0.45, 0.7, 0.75))));
    col *= 0.66 + 0.5 * lit;
    col += pow(lit, 14.0) * 0.38;
    col = mix(col, uDark > 0.5 ? vec3(1.0) : hsl(300.0 + vH * 40.0, 0.95, 0.6), vGlow * 0.55);
  }
  // the far side fades into the page
  col = mix(uBg, col, mix(0.34, 1.0, smoothstep(0.05, 0.72, vDepth)));
  float a = smoothstep(1.0, 0.72, d) * vFade;
  gl_FragColor = vec4(col * a, a);
}`;
