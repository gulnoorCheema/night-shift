/**
 * flame.vert.glsl
 * Uniforms:
 *   uTime    — elapsed seconds
 *   uFlicker — noise amplitude [0,1]
 *   uGutter  — 0 = full flame, 1 = guttered (paused)
 *
 * Warps the billboard quad vertically so the tip wavers.
 */

varying vec2 vUv;
varying float vHeight;

uniform float uTime;
uniform float uFlicker;
uniform float uGutter;

// Simple 1-D hash
float hash(float n) { return fract(sin(n) * 43758.5453123); }

// 1-D smooth noise
float noise1(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash(i), hash(i + 1.0), u);
}

void main() {
  vUv = uv;
  vHeight = uv.y; // 0 = base, 1 = tip

  vec3 pos = position;

  // Flicker: lateral sway, stronger at tip
  float sway = (noise1(uTime * 6.0) - 0.5) * 0.18 * uFlicker * vHeight * vHeight;
  pos.x += sway;

  // Gutter: compress flame down and lean
  float gutterLean = uGutter * 0.3;
  pos.y *= mix(1.0, 0.45, uGutter);
  pos.x += gutterLean * vHeight;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
