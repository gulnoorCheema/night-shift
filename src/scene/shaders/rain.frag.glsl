/**
 * rain.frag.glsl — rain on the window glass.
 * Mostly clear glass with round droplets that hold, then occasionally slide down
 * leaving thin wet trails. Droplets read as small lenses: bright rim, darker core.
 *
 * Uniforms:
 *   uTime      — elapsed seconds
 *   uRainColor — tint for highlights (moonlight)
 *   uIntensity — 0 = dry, 1 = heavy rain (fades at dawn)
 *   uAspect    — glass width / height, keeps droplets round
 */


varying vec2 vUv;

uniform float uTime;
uniform vec3  uRainColor;
uniform float uIntensity;
uniform float uAspect;

float hash(float n) { return fract(sin(n) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Returns (lens, rim, trail) for one cell.
vec3 drop(vec2 uv, vec2 cells, float t, float seedOffset) {
  vec2 g = uv * cells;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float s = hash2(id + seedOffset);
  if (s < 0.6) return vec3(0.0);

  float speed = 0.04 + hash(s * 13.0) * 0.05;
  float phase = fract(t * speed + hash(s * 7.0));
  float sliding = smoothstep(0.82, 0.86, phase);
  float y = mix(0.8, 0.1, smoothstep(0.82, 1.0, phase));

  vec2 c = vec2(0.25 + hash(s * 3.0) * 0.5, y);
  vec2 d = (f - c);
  d.x *= cells.y / cells.x * uAspect;
  float r = length(d);
  float rad = 0.10 + hash(s * 5.0) * 0.09;
  float aa = fwidth(r) * 1.5;
  float lens = smoothstep(rad + aa, rad - aa, r);
  float rim = smoothstep(rad + aa, rad - aa * 0.5, r) - smoothstep(rad * 0.78 + aa, rad * 0.78 - aa, r);
  // A drop is a lens: it refracts the bright sky into its lower half, with a tiny specular glint on top
  float lower = smoothstep(rad * 0.3, -rad, d.y);
  float glint = smoothstep(rad * 0.22, 0.0, length(d - vec2(-rad * 0.3, rad * 0.45)));
  rim = rim * (0.25 + 0.75 * lower) + glint * 0.9 + lens * lower * 0.35;

  // Trail above a sliding drop
  float tx = abs(f.x - c.x) * cells.y / cells.x * uAspect;
  float trail = smoothstep(0.02 + aa, 0.0, tx) * step(c.y, f.y) * smoothstep(1.0, c.y, f.y) * sliding;

  return vec3(lens, rim, trail);
}

void main() {
  vec3 a = drop(vUv, vec2(14.0, 18.0), uTime, 0.0);
  vec3 b = drop(vUv, vec2(26.0, 32.0), uTime * 0.8 + 3.0, 41.0) * 0.7;
  float lens = clamp(a.x + b.x, 0.0, 1.0);
  float rim = clamp(a.y + b.y, 0.0, 1.0);
  float trail = clamp(a.z + b.z, 0.0, 1.0);

  // Lenses: dark refracted core with a bright moonlit rim (top-lit)
  vec3 col = vec3(0.02, 0.025, 0.05);
  col = mix(col, uRainColor * 0.9 + 0.1, rim);
  col += uRainColor * trail * 0.25;

  // Clear glass with a faint sheen; droplets mostly opaque
  float sheen = 0.06 + 0.04 * smoothstep(0.0, 1.0, vUv.y);
  float alpha = max(sheen, max(lens * 0.55, max(rim * 0.9, trail * 0.35)));
  gl_FragColor = vec4(col, alpha * uIntensity + sheen * (1.0 - uIntensity));
}
