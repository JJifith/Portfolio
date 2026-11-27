import { useEffect, useRef, useState } from 'react';
import { useActiveScene } from '@/hooks/useActiveScene';
import { useTheme } from '@/hooks/useTheme';

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

// Bespoke optical lattice-wave & interference contour fragment shader (~4 KB)
const FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_vel;
  uniform float u_mode;
  uniform float u_alert;
  uniform float u_dark;
  uniform float u_clients;
  uniform float u_scroll;

  float contourLine(float v, float width) {
    float f = abs(fract(v - 0.5) - 0.5);
    return 1.0 - smoothstep(0.0, width, f);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res.xy;
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0);

    float dist = length(p - m);
    float mouseInfl = exp(-dist * 3.1) * (0.18 + min(u_vel * 0.8, 0.45));
    vec2 dir = normalize(p - m + 0.0001);

    // Cursor fluid lattice perturbation
    vec2 wp = p + dir * mouseInfl * sin(dist * 16.0 - u_time * 3.2);
    wp.y += u_scroll * 0.14;

    float field = 0.0;

    if (u_mode < 0.5) {
      // Identity: gentle architectural diagonal wave interference
      float w1 = sin(wp.x * 4.2 + wp.y * 3.1 + u_time * 0.35);
      float w2 = cos(wp.x * 2.8 - wp.y * 4.5 - u_time * 0.25);
      field = (w1 + w2) * 2.2;
    } else if (u_mode < 1.5) {
      // QuantumChat: twin hybrid interference waves; MitM alert adds sharp phase fracture
      float jitter = u_alert * 0.45 * sin(wp.y * 42.0 + u_time * 9.0);
      float kem = sin(wp.x * 6.5 + jitter + u_time * 0.6);
      float ecdh = cos(wp.y * 5.2 - wp.x * 2.4 - u_time * 0.4);
      field = (kem * 1.4 + ecdh * 1.2) * 2.3;
    } else if (u_mode < 2.5) {
      // NTRU-FL: concentric polynomial contours responsive to client ring density
      float freq = 5.5 + u_clients * 0.22;
      float r1 = length(wp - vec2(0.18, 0.0));
      float r2 = length(wp + vec2(0.22, -0.08));
      field = sin(r1 * freq - u_time * 0.45) * 1.8 + cos(r2 * freq * 0.8 + u_time * 0.3) * 1.4;
    } else if (u_mode < 3.5) {
      // Where Is My Bus?: directional topographic corridor lines
      float flow = wp.y * 5.5 + sin(wp.x * 4.5 + u_time * 0.55) * 0.85;
      field = flow + cos(wp.x * 3.2 - u_time * 0.2) * 0.6;
    } else {
      // TraceFusion: precision concentric optical calibration aperture
      float r = length(wp);
      float sweep = atan(wp.y, wp.x);
      field = r * 7.5 + sin(sweep * 3.0 + u_time * 0.5) * 0.25;
    }

    float line = contourLine(field, 0.052 + mouseInfl * 0.08);
    float fineGrid = contourLine(wp.x * 10.0, 0.015) * contourLine(wp.y * 10.0, 0.015) * 0.15;

    // Contrast-calibrated colors matching Light Stone / Deep Midnight Navy
    vec3 baseLight = vec3(0.949, 0.941, 0.922);
    vec3 baseDark  = vec3(0.016, 0.031, 0.078);
    vec3 baseCol = mix(baseLight, baseDark, u_dark);

    vec3 inkNormal = mix(vec3(0.047, 0.459, 0.549), vec3(0.169, 0.851, 0.996), u_dark);
    vec3 inkMatrix = mix(vec3(0.114, 0.298, 0.686), vec3(0.412, 0.541, 0.996), u_dark);
    vec3 inkAlert  = mix(vec3(0.761, 0.255, 0.047), vec3(0.957, 0.420, 0.180), u_dark);

    vec3 accentCol = u_mode > 1.5 && u_mode < 2.5 ? inkMatrix : inkNormal;
    accentCol = mix(accentCol, inkAlert, u_alert);

    float intensity = line * (u_dark > 0.5 ? 0.14 : 0.11) + fineGrid * (u_dark > 0.5 ? 0.08 : 0.05);
    // Boost gentle luminosity right around the pointer halo
    intensity += exp(-dist * 3.8) * (u_dark > 0.5 ? 0.07 : 0.05);

    vec3 color = mix(baseCol, accentCol, clamp(intensity, 0.0, 0.32));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function LatticeFieldCanvas() {
  const { activeChapter, activeProjectId, mitmAlertMode, ntruClientCount, motionEnabled } =
    useActiveScene();
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [useWebGL, setUseWebGL] = useState(false);

  const stateRef = useRef({
    mode: 0,
    alert: 0,
    dark: 0,
    clients: 5,
    scroll: 0,
  });

  // Update dynamic uniform targets synchronously
  useEffect(() => {
    let mode = 0;
    if (activeChapter === 'work') {
      if (activeProjectId === 'quantumchat') mode = 1;
      else if (activeProjectId === 'ntru-fl') mode = 2;
      else if (activeProjectId === 'where-is-my-bus') mode = 3;
      else if (activeProjectId === 'tracefusion') mode = 4;
    } else if (activeChapter === 'experience' || activeChapter === 'research') {
      mode = 2;
    }
    stateRef.current.mode = mode;
    stateRef.current.alert = activeProjectId === 'quantumchat' && mitmAlertMode ? 1 : 0;
    stateRef.current.dark = theme === 'dark' ? 1 : 0;
    stateRef.current.clients = ntruClientCount;
  }, [activeChapter, activeProjectId, mitmAlertMode, ntruClientCount, theme]);

  // Enable WebGL only on desktop fine pointers with motion enabled
  useEffect(() => {
    const check = () => {
      const fine = window.matchMedia('(pointer: fine)').matches;
      const wide = window.innerWidth >= 1024;
      setUseWebGL(motionEnabled && fine && wide);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [motionEnabled]);

  useEffect(() => {
    if (!useWebGL) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uVel = gl.getUniformLocation(program, 'u_vel');
    const uMode = gl.getUniformLocation(program, 'u_mode');
    const uAlert = gl.getUniformLocation(program, 'u_alert');
    const uDark = gl.getUniformLocation(program, 'u_dark');
    const uClients = gl.getUniformLocation(program, 'u_clients');
    const uScroll = gl.getUniformLocation(program, 'u_scroll');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    let targetMx = 0.5;
    let targetMy = 0.5;
    let curMx = 0.5;
    let curMy = 0.5;
    let vel = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(window.innerWidth, 1);
      const ny = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      const d = Math.hypot(nx - targetMx, ny - targetMy);
      vel = Math.min(vel + d * 2.2, 1.0);
      targetMx = nx;
      targetMy = ny;
    };

    const onScroll = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      stateRef.current.scroll = window.scrollY / max;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }
      curMx += (targetMx - curMx) * 0.08;
      curMy += (targetMy - curMy) * 0.08;
      vel *= 0.92;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform2f(uMouse, curMx, curMy);
      gl.uniform1f(uVel, vel);
      gl.uniform1f(uMode, stateRef.current.mode);
      gl.uniform1f(uAlert, stateRef.current.alert);
      gl.uniform1f(uDark, stateRef.current.dark);
      gl.uniform1f(uClients, stateRef.current.clients);
      gl.uniform1f(uScroll, stateRef.current.scroll);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [useWebGL]);

  if (!useWebGL) {
    return (
      <div
        aria-hidden="true"
        className="ambient-lattice-fallback pointer-events-none fixed inset-0 z-0 transition-colors duration-500"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
