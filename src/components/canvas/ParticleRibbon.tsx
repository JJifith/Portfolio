import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useActiveScene } from '@/hooks/useActiveScene';
import { useTheme } from '@/hooks/useTheme';

const PARTICLE_VERT = `
  attribute float aSeed;
  attribute float aRadius;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uMotion;
  varying float vSeed;
  varying float vGlow;

  void main() {
    vSeed = aSeed;
    vec3 pos = position;

    // Flowing 3D twisted glitter ribbon curve along vertical + depth axis
    float t = pos.y * 0.85 + uTime * 0.32 * uMotion;
    float waveX = sin(t * 1.45 + aSeed * 1.8) * 1.15;
    float waveZ = cos(t * 1.15 + aSeed * 2.1) * 0.95;

    // Twist band width
    float bandAngle = t * 1.1 + aSeed * 6.2831;
    pos.x += waveX + cos(bandAngle) * aRadius * 0.55;
    pos.z += waveZ + sin(bandAngle) * aRadius * 0.42;

    // Subtle pointer attraction & curl swirl near cursor
    vec2 cursorWorld = uMouse * vec2(3.6, 2.2);
    float dCursor = distance(pos.xy, cursorWorld);
    float influence = exp(-dCursor * 0.85) * uMotion;
    vec2 pushDir = normalize(pos.xy - cursorWorld + vec2(0.001));
    pos.xy += pushDir * influence * 0.52;
    pos.xy += vec2(-pushDir.y, pushDir.x) * influence * 0.35;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float baseSize = 4.2 + fract(aSeed * 17.3) * 5.2;
    gl_PointSize = baseSize * (4.5 / max(-mvPos.z, 1.0));
    vGlow = 0.45 + 0.55 * sin(uTime * 1.9 * uMotion + aSeed * 31.4);
  }
`;

const PARTICLE_FRAG = `
  precision mediump float;
  uniform float uDark;
  varying float vSeed;
  varying float vGlow;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float d = length(centered);
    if (d > 0.5) discard;

    float alpha = smoothstep(0.5, 0.04, d) * (0.35 + 0.55 * vGlow);

    // Dark theme: cyan, deep cerulean & subtle warm gold dust
    vec3 darkA = vec3(0.17, 0.85, 1.0);
    vec3 darkB = vec3(0.45, 0.58, 1.0);
    vec3 darkC = vec3(0.95, 0.82, 0.48);

    // Light theme: deep ocean teal, cobalt & bronze shimmer
    vec3 lightA = vec3(0.04, 0.42, 0.52);
    vec3 lightB = vec3(0.16, 0.32, 0.72);
    vec3 lightC = vec3(0.62, 0.42, 0.14);

    float pick = fract(vSeed * 13.7);
    vec3 darkCol = pick > 0.86 ? darkC : mix(darkA, darkB, pick);
    vec3 lightCol = pick > 0.86 ? lightC : mix(lightA, lightB, pick);
    vec3 col = mix(lightCol, darkCol, uDark);

    gl_FragColor = vec4(col, alpha * mix(0.68, 0.90, uDark));
  }
`;

export function ParticleRibbon() {
  const { motionEnabled } = useActiveScene();
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const uniformsRef = useRef<{
    uDark: { value: number };
    uMotion: { value: number };
  } | null>(null);

  useEffect(() => {
    if (uniformsRef.current) {
      uniformsRef.current.uDark.value = theme === 'dark' ? 1 : 0;
      uniformsRef.current.uMotion.value = motionEnabled ? 1 : 0;
    }
  }, [theme, motionEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 40);
    camera.position.z = 5.6;

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 850 : 2400;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const radii = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const y = (Math.random() - 0.5) * 6.4;
      const spreadX = (Math.random() - 0.5) * 0.72;
      const spreadZ = (Math.random() - 0.5) * 0.55;
      positions[i * 3] = spreadX;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = spreadZ;
      seeds[i] = Math.random();
      radii[i] = 0.18 + Math.random() * 0.78;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));

    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uMotion: { value: motionEnabled ? 1 : 0 },
      uDark: { value: theme === 'dark' ? 1 : 0 },
    };
    uniformsRef.current = { uDark: uniforms.uDark, uMotion: uniforms.uMotion };

    const material = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let targetMx = 0;
    let targetMy = 0;

    const onMove = (e: PointerEvent) => {
      targetMx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetMy = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };

    const onResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', onResize);

    let isVisible = true;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    obs.observe(container);

    let rafId = 0;
    const start = performance.now();
    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden || !isVisible || !renderer) return;

      if (uniforms.uMotion.value > 0.5) {
        uniforms.uTime.value = (now - start) * 0.001;
      }
      uniforms.uMouse.value.x += (targetMx - uniforms.uMouse.value.x) * 0.06;
      uniforms.uMouse.value.y += (targetMy - uniforms.uMouse.value.y) * 0.06;

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (renderer?.domElement && renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full overflow-hidden"
    />
  );
}
