/**
 * flame.frag.glsl — teardrop SDF + FBM noise flame, additive blending.
 *
 * Uniforms:
 *   uTime    — elapsed seconds
 *   uFlicker — intensity variation [0,1]
 *   uGutter  — 0=focused, 1=guttered/paused (cooler, smaller)
 *   uSnuff   — 0=lit, 1=snuffed (alpha → 0)
 */

varying vec2 vUv;
varying float vHeight;

uniform float uTime;
uniform float uFlicker;
uniform float uGutter;
uniform float uSnuff;

// --- FBM helpers ---
float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i + vec2(0,0)), hash2(i + vec2(1,0)), u.x),
    mix(hash2(i + vec2(0,1)), hash2(i + vec2(1,1)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise2(p);
    p  = p * 2.1 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// Teardrop SDF: returns < 0 inside the teardrop
float teardropSDF(vec2 uv) {
  // remap uv: center x, 0 at base, 1 at tip
  vec2 p = vec2(uv.x - 0.5, uv.y);
  // Radius varies: wide near base (y=0.15), tapers to point at top (y=1)
  float r = 0.42 * (1.0 - p.y) * (1.0 - 0.5 * p.y);
  return length(vec2(p.x, p.y - 0.18)) - r;
}

void main() {
  // Animated UV distortion
  vec2 animUv = vUv + vec2(0.0, -uTime * 0.4);
  float n = fbm(animUv * 3.0 + uTime * 0.3);
  float n2 = fbm(animUv * 6.0 - uTime * 0.5);

  // Teardrop mask
  float sdf = teardropSDF(vUv + vec2(0.0, n * 0.12 - 0.06));
  float mask = 1.0 - smoothstep(-0.02, 0.08, sdf);

  // Core/outer gradient: hot white-yellow at center → orange at edge
  float dist = length(vUv - vec2(0.5, 0.25));
  vec3 coreColor  = vec3(1.0,  0.98, 0.85);  // near-white hot core
  vec3 midColor   = vec3(1.0,  0.76, 0.18);  // --flame
  vec3 outerColor = mix(
    vec3(1.0,  0.60, 0.23),   // --ember (focused)
    vec3(0.55, 0.65, 1.0),    // blue tinge (guttered)
    uGutter
  );

  float t = smoothstep(0.0, 0.38, dist);
  vec3 col = mix(coreColor, mix(midColor, outerColor, t), t);

  // Noise variation
  col *= 0.85 + 0.15 * n2;

  // Flicker intensity
  float intensity = mix(0.9, 1.0, uFlicker * (0.5 + 0.5 * n));

  // Alpha: teardrop mask + fade toward tip
  float tipFade = smoothstep(1.0, 0.6, vUv.y);
  float alpha = mask * tipFade * intensity * (1.0 - uSnuff);

  // Soft glow halo outside the tight teardrop
  float halo = exp(-max(0.0, sdf) * 8.0) * 0.35 * (1.0 - uGutter * 0.7);
  alpha += halo * (1.0 - uSnuff);

  gl_FragColor = vec4(col * intensity, clamp(alpha, 0.0, 1.0));
}
