/**
 * ghost.frag.glsl — translucent ghost: fresnel rim in --ecto, soft inner glow,
 * two faint eye hollows, fading out toward the hem.
 *
 * Uniforms:
 *   uAlpha    — overall visibility 0..1 (GSAP arrival / banish)
 *   uRimPower — fresnel exponent
 *   uTime     — elapsed seconds (subtle shimmer)
 */
uniform float uAlpha;
uniform float uRimPower;
uniform float uTime;

varying vec3 vNormalV;
varying vec3 vViewDir;
varying vec3 vLocal;

void main() {
  vec3 n = normalize(vNormalV);
  if (!gl_FrontFacing) n = -n;
  float facing = abs(dot(n, normalize(vViewDir)));
  float rim = pow(1.0 - facing, uRimPower);

  vec3 ecto = vec3(0.62, 1.0, 0.88);
  float shimmer = 0.9 + 0.1 * sin(uTime * 2.3 + vLocal.y * 9.0);
  vec3 col = ecto * (0.25 + rim * 2.2) * shimmer;

  float body = 0.05 + rim * 0.8;
  // Fade toward the tattered hem and keep the head a touch denser
  body *= smoothstep(0.0, 0.32, vLocal.y);
  body += smoothstep(0.7, 0.95, vLocal.y) * 0.06;

  // Eye hollows on the front (+z) side of the head
  float front = smoothstep(0.0, 0.05, vLocal.z);
  // vLocal.y is normalised (x0.85 m); scale back to metres, slightly tall ovals
  vec2 e = vec2(abs(vLocal.x) - 0.038, (vLocal.y - 0.875) * 0.85 * 0.75);
  float eye = smoothstep(0.024, 0.012, length(e)) * front;
  col = mix(col, vec3(0.0, 0.02, 0.03), eye * 0.85);
  body = mix(body, 0.55, eye);

  gl_FragColor = vec4(col, clamp(body, 0.0, 0.9) * uAlpha);
}
