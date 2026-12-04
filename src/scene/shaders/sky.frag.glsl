/**
 * sky.frag.glsl — moonlit night sky seen through the window.
 *
 * Uniforms:
 *   uDawn  — 0 = night, 1 = dawn (animated when the daily goal is reached)
 *   uTime  — elapsed seconds (cloud drift, foliage sway, falling rain)
 *   uMoon  — moon position in this plane's UV space (for the sky glow around it)
 */

varying vec2 vUv;

uniform float uDawn;
uniform float uTime;
uniform vec2  uMoon;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = vUv;

  // --- Night gradient: deep navy above, slightly lifted toward the horizon
  vec3 nightTop = vec3(0.018, 0.026, 0.065);
  vec3 nightLow = vec3(0.045, 0.058, 0.12);
  vec3 col = mix(nightLow, nightTop, smoothstep(0.0, 1.0, uv.y));

  // --- Glow around the moon
  float dMoon = distance(uv * vec2(1.0, 1.0), uMoon);
  col += vec3(0.20, 0.25, 0.42) * exp(-dMoon * 7.0) * 0.8;
  col += vec3(0.08, 0.10, 0.20) * exp(-dMoon * 2.8) * 0.4;

  // --- Moonlit clouds drifting slowly
  vec2 cuv = uv * vec2(2.2, 1.4) + vec2(uTime * 0.006, 0.0);
  float c = fbm(cuv);
  float clouds = smoothstep(0.45, 0.85, c);
  vec3 cloudLit = mix(vec3(0.10, 0.12, 0.22), vec3(0.42, 0.48, 0.70), exp(-dMoon * 3.0));
  col = mix(col, cloudLit, clouds * 0.45);

  // --- Dawn
  vec3 dawnLow = vec3(1.0, 0.62, 0.52);
  vec3 dawnTop = vec3(0.42, 0.40, 0.66);
  vec3 dawn = mix(dawnLow, dawnTop, smoothstep(0.0, 0.9, uv.y));
  dawn = mix(dawn, vec3(1.0, 0.85, 0.75), clouds * 0.4);
  col = mix(col, dawn, uDawn);

  // --- Falling rain beyond the glass: thin slanted streaks
  vec2 ruv = vec2(uv.x * 260.0 + uv.y * 14.0, uv.y * 2.0 + uTime * 2.6);
  float lane = floor(ruv.x);
  float r = hash(vec2(lane, 3.1));
  float streak = smoothstep(0.12, 0.0, abs(fract(ruv.x) - 0.5)) * step(0.7, r);
  float drop = smoothstep(0.86, 1.0, fract(ruv.y + r * 7.0));
  col += vec3(0.45, 0.52, 0.72) * streak * drop * 0.10 * (1.0 - uDawn);

  // --- Foliage silhouettes in the lower corners (gently swaying)
  float sway = sin(uTime * 0.6) * 0.01;
  vec2 fuv = uv * 5.5 + vec2(sway * 8.0, 0.0);
  float leaves = fbm(fuv + vec2(0.0, uTime * 0.02));
  float cornerR = smoothstep(0.55, 1.05, uv.x) * smoothstep(0.75, 0.15, uv.y);
  float cornerL = smoothstep(0.4, -0.05, uv.x) * smoothstep(0.85, 0.35, uv.y) * 0.9;
  float foliage = smoothstep(0.5, 0.56, leaves * 0.6 + max(cornerR, cornerL) * 0.55);
  vec3 foliageCol = mix(vec3(0.012, 0.016, 0.03), vec3(0.15, 0.10, 0.10), uDawn);
  col = mix(col, foliageCol, foliage);

  gl_FragColor = vec4(col, 1.0);
}
