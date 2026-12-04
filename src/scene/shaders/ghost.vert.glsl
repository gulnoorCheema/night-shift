/**
 * ghost.vert.glsl — a draped-sheet ghost.
 * The lathe body sways from the head down and its hem is tattered and rippling.
 *
 * Uniforms:
 *   uTime   — elapsed seconds
 *   uWobble — 0 = still (reduced motion), 1 = full motion
 *   uHeight — body height in local units (to normalise y)
 */
uniform float uTime;
uniform float uWobble;
uniform float uHeight;

varying vec3 vNormalV;
varying vec3 vViewDir;
varying vec3 vLocal;

void main() {
  vec3 p = position;
  float y = p.y / uHeight;                // 0 at hem, 1 at head
  float ang = atan(p.z, p.x);
  float hem = smoothstep(0.28, 0.0, y);   // 1 at the hem

  // Tattered, rippling hem
  float rip = sin(ang * 7.0 + uTime * 1.6) * 0.5 + sin(ang * 13.0 - uTime * 1.1) * 0.3 + sin(ang * 3.0 + uTime * 0.7) * 0.2;
  p.y += hem * rip * 0.10 * uHeight * (0.4 + 0.6 * uWobble);
  p.xz *= 1.0 + hem * 0.10 * sin(uTime * 1.3 + ang * 3.0) * uWobble;

  // Body sway, stronger toward the hem
  p.x += sin(uTime * 0.9 + y * 3.0) * 0.035 * uHeight * (1.0 - y) * uWobble;
  p.z += cos(uTime * 0.7 + y * 2.0) * 0.025 * uHeight * (1.0 - y) * uWobble;

  vLocal = vec3(position.x, y, position.z);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
