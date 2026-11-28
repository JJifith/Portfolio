import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { archiveProjects, featuredProjects } from '@/data/projects';
import { profile } from '@/data/profile';
import { useActiveScene } from '@/hooks/useActiveScene';
import type { ProjectCategory, ProjectEntry } from '@/types/portfolio';
import { cn } from '@/lib/utils';

const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  security: 'Security & Crypto',
  research: 'AI & Research',
  fullstack: 'Web Systems',
};

// Flat-center / outer-tip-flared 3-slide ribbon + curved-paper wrap-around outer wings:
// Center & inner portions of adjacent slides stay flat; outer corners flare gently (+Z) toward the viewer,
// while 4th outer slides bend steeply inward toward the viewer (between perpendicular and edge-on).
const CARD_VERT = `
  uniform float uOffsetX;
  uniform float uHalfSpan;
  uniform float uCamZ;
  uniform float uExpand;
  uniform float uRecede;
  varying vec2 vUv;
  varying float vAx;

  void main() {
    vUv = uv;
    float worldX = uOffsetX + position.x;
    float ax = abs(worldX) / uHalfSpan;
    float sgn = sign(worldX);
    vAx = ax;

    // Flat across center & inner 2/3 of immediate left/right slides; subtle ~10% enlargement at outer corner (ax = 1.0)
    float baseFrac = 0.085 * pow(max(min(ax, 1.15), 0.0001), 4.5);
    // Steeper inward turn for 4th cornermost slides (more toward front/viewer, halfway to perpendicular)
    float wing = max(ax - 0.98, 0.0);
    float wingSq = wing * wing;
    float wingFrac = (22.0 * wingSq) / (1.0 + 36.0 * wingSq);
    float zTotal = min((baseFrac + wingFrac) * uCamZ, uCamZ - 1.9);

    // Monotonic horizontal foreshortening matching the steeper inward turn (max slope 4.33 < uHalfSpan 5.86)
    float basePull = 0.32 * pow(max(min(ax, 1.0), 0.0001), 3.6);
    float wingPull = 1.95 * (wing / (0.45 + wing));

    vec3 bent;
    bent.x = worldX - sgn * (basePull + wingPull);
    bent.y = position.y;
    bent.z = zTotal;

    // Push clicked center card cleanly forward on expand
    vec3 flatPos = vec3(position.x * 1.15, position.y * 1.15, 1.4);
    vec3 finalPos = mix(bent, flatPos, uExpand);
    finalPos.z -= uRecede * 1.4;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
  }
`;

const CARD_FRAG = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform sampler2D uMap;
  uniform float uChroma;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uMotion;
  varying vec2 vUv;
  varying float vAx;

  // Bounded fp16-safe grain hash (prevents NaN overflow on mobile Adreno/Mali/Apple GPUs)
  float safeGrain(vec2 uv, float t) {
    vec2 p = fract(uv * 29.0 + vec2(t * 0.17, t * 0.11));
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 437.5453);
  }

  void main() {
    // Keep the 3 main slides razor-sharp; apply RGB chromatic split strictly past the outer tips & on curved 4th wings
    float ca = uChroma * smoothstep(0.96, 1.14, vAx);
    vec4 baseTex = texture2D(uMap, vUv);
    float r = texture2D(uMap, clamp(vUv + vec2(ca, 0.0), 0.001, 0.999)).r;
    float g = baseTex.g;
    float b = texture2D(uMap, clamp(vUv - vec2(ca, 0.0), 0.001, 0.999)).b;
    vec3 col = mix(vec3(0.03, 0.05, 0.11), vec3(r, g, b), baseTex.a);

    // Subtle edge glow strictly on curved outer wing edges
    float edgeDist = max(abs(vUv.x - 0.5) * 2.0, abs(vUv.y - 0.5) * 2.0);
    float rim = smoothstep(0.92, 1.0, edgeDist) * smoothstep(0.96, 1.14, vAx);
    col += vec3(0.18, 0.82, 0.98) * rim * 0.22;

    float grain = (safeGrain(vUv, uTime * uMotion) - 0.5) * 0.022;
    col += grain;

    gl_FragColor = vec4(col, uOpacity);
  }
`;

function configureCardTexture(tex: THREE.Texture): THREE.Texture {
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSchematicCardTexture(project: ProjectEntry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 640);
    grad.addColorStop(0, '#0A1329');
    grad.addColorStop(0.55, '#060B18');
    grad.addColorStop(1, '#101F3F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 640);

    ctx.strokeStyle = 'rgba(43, 217, 254, 0.11)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 45) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 640);
      ctx.stroke();
    }
    for (let y = 0; y <= 640; y += 45) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#2BD9FE';
    ctx.font = '600 22px monospace';
    ctx.fillText(`SYSTEM ${project.indexLabel} · ${project.period.toUpperCase()}`, 60, 86);

    ctx.fillStyle = '#F4F7FB';
    ctx.font = '700 54px sans-serif';
    const words = project.title.split(' ');
    let line = '';
    let y = 200;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 880) {
        ctx.fillText(line, 60, y);
        line = w;
        y += 67;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 60, y);

    ctx.fillStyle = '#97A6BA';
    ctx.font = '400 26px sans-serif';
    ctx.fillText(project.subtitle.slice(0, 58), 60, y + 53);

    const metrics = project.verifiedMetrics?.slice(0, 2) ?? [];
    metrics.forEach((m, idx) => {
      const bx = 60 + idx * 304;
      const by = 400;
      ctx.fillStyle = 'rgba(16, 24, 43, 0.96)';
      ctx.strokeStyle = 'rgba(43, 217, 254, 0.42)';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, 280, 102);
      ctx.strokeRect(bx, by, 280, 102);
      ctx.fillStyle = '#97A6BA';
      ctx.font = '500 18px monospace';
      ctx.fillText(m.label.toUpperCase(), bx + 20, by + 36);
      ctx.fillStyle = '#2BD9FE';
      ctx.font = '700 30px sans-serif';
      ctx.fillText(m.value, bx + 20, by + 78);
    });

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 21px monospace';
    ctx.fillText(project.stack.slice(0, 5).join('  ·  '), 60, 576);
  }
  const tex = new THREE.CanvasTexture(canvas);
  configureCardTexture(tex);
  return tex;
}

function CrosshairPlus({ className }: { className: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={cn('pointer-events-none absolute text-accent', className)}
    >
      <path d="M7 0V14M0 7H14" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

interface ProjectCarouselProps {
  onSelectProject: (project: ProjectEntry) => void;
  selectedOpen: boolean;
}

export function ProjectCarousel({ onSelectProject, selectedOpen }: ProjectCarouselProps) {
  const { setActiveProjectId, motionEnabled } = useActiveScene();
  const [activeIdx, setActiveIdx] = useState(0);
  const [hoveredCenter, setHoveredCenter] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [centerBoxPx, setCenterBoxPx] = useState<{ w: number; h: number }>({ w: 380, h: 238 });

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ startX: number; moved: boolean } | null>(null);
  const wheelLockRef = useRef(0);

  const animStateRef = useRef({
    targetOffset: 0,
    currentOffset: 0,
    targetHoverShift: 0,
    hoverShift: 0,
    expandingIdx: -1,
    expandProgress: 0,
  });

  const projects = useMemo(() => [...featuredProjects, ...archiveProjects], []);
  const safeIdx = ((activeIdx % projects.length) + projects.length) % projects.length;
  const currentProject = projects[safeIdx] ?? projects[0];

  useEffect(() => {
    animStateRef.current.targetOffset = safeIdx;
  }, [safeIdx]);

  useEffect(() => {
    if (!selectedOpen) {
      animStateRef.current.expandingIdx = -1;
    }
  }, [selectedOpen]);

  useEffect(() => {
    if (currentProject && featuredProjects.some((p) => p.id === currentProject.id)) {
      setActiveProjectId(currentProject.id);
    }
  }, [currentProject, setActiveProjectId]);

  const stepCarousel = useCallback(
    (delta: number) => {
      setActiveIdx((prev) => (prev + delta + projects.length) % projects.length);
    },
    [projects.length]
  );

  const triggerOpenProject = useCallback(
    (project: ProjectEntry, idx: number) => {
      animStateRef.current.expandingIdx = idx;
      onSelectProject(project);
    },
    [onSelectProject]
  );

  // Full-width curved cinema sheet WebGL stage (3 equal visible slides + sharply bent outer edge peeks)
  useEffect(() => {
    if (!motionEnabled) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglReady(false);
      return;
    }
    setWebglReady(true);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || 400;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / Math.max(height, 1), 0.1, 40);

    // Equal 3-slide ribbon + steeper inward-angled 4th outer wings inside centered 80vw stage
    const cardW = 3.84;
    const cardH = 2.40;
    const spacing = 3.94;
    const halfSpan = spacing + cardW * 0.5; // 5.86 — outer corner of immediate left/right slides
    const geometry = new THREE.PlaneGeometry(cardW, cardH, 64, 16);

    const loader = new THREE.TextureLoader();
    const textures: THREE.Texture[] = [];
    const meshes: Array<{
      mesh: THREE.Mesh;
      uniforms: {
        uMap: { value: THREE.Texture };
        uOffsetX: { value: number };
        uHalfSpan: { value: number };
        uCamZ: { value: number };
        uChroma: { value: number };
        uOpacity: { value: number };
        uExpand: { value: number };
        uRecede: { value: number };
        uTime: { value: number };
        uMotion: { value: number };
      };
    }> = [];

    projects.forEach((proj) => {
      const cover = proj.screenshots?.[0]?.src;
      const schematicTex = createSchematicCardTexture(proj);
      textures.push(schematicTex);

      const uniforms = {
        uMap: { value: schematicTex as THREE.Texture },
        uOffsetX: { value: 0 },
        uHalfSpan: { value: halfSpan },
        uCamZ: { value: 7.92 },
        uChroma: { value: 0.018 },
        uOpacity: { value: 1 },
        uExpand: { value: 0 },
        uRecede: { value: 0 },
        uTime: { value: 0 },
        uMotion: { value: motionEnabled ? 1 : 0 },
      };

      if (cover) {
        loader.load(cover, (loadedTex) => {
          configureCardTexture(loadedTex);
          textures.push(loadedTex);
          uniforms.uMap.value = loadedTex;
        });
      }

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        uniforms,
        transparent: true,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geometry, mat);
      scene.add(mesh);
      meshes.push({ mesh, uniforms });
    });

    const updateCameraAndProjection = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      const targetZ =
        aspect < 1.35
          ? Math.min(11.6, Math.max(8.6, 11.4 / Math.max(aspect, 0.72)))
          : aspect < 1.6
            ? 8.2
            : aspect < 2.2
              ? 8.4
              : Math.max(6.2, Math.min(8.8, 24.0 / aspect));
      camera.position.set(0, 0, targetZ);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      meshes.forEach(({ uniforms }) => {
        uniforms.uCamZ.value = targetZ;
      });

      // Project the actual bent corners of the center slide
      const cornerAx = (cardW * 0.5) / halfSpan;
      const cornerX = cardW * 0.5 - 0.32 * Math.pow(cornerAx, 3.6);
      const cornerY = cardH * 0.5;
      const cornerZ = 0.085 * Math.pow(cornerAx, 4.5) * targetZ;

      const topRight = new THREE.Vector3(cornerX, cornerY, cornerZ).project(camera);
      const bottomLeft = new THREE.Vector3(-cornerX, -cornerY, cornerZ).project(camera);
      const projW = Math.round(((topRight.x - bottomLeft.x) * 0.5) * w);
      const projH = Math.round(((topRight.y - bottomLeft.y) * 0.5) * h);
      setCenterBoxPx({ w: Math.max(projW, 180), h: Math.max(projH, 112) });
    };
    updateCameraAndProjection(width, height);

    const onResize = () => {
      if (!renderer || !host) return;
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      renderer.setSize(w, h);
      updateCameraAndProjection(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObs?.observe(host);

    let isVisible = true;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    obs.observe(host);

    let rafId = 0;
    const start = performance.now();
    const len = projects.length;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden || !isVisible || !renderer) return;

      const st = animStateRef.current;
      let diff = st.targetOffset - st.currentOffset;
      if (diff > len / 2) diff -= len;
      if (diff < -len / 2) diff += len;
      st.currentOffset = (st.currentOffset + diff * 0.12 + len) % len;
      st.hoverShift += (st.targetHoverShift - st.hoverShift) * 0.08;

      const targetExpand = st.expandingIdx >= 0 ? 1 : 0;
      st.expandProgress += (targetExpand - st.expandProgress) * 0.14;

      const t = (now - start) * 0.001;

      meshes.forEach(({ mesh, uniforms }, idx) => {
        let rel = idx - st.currentOffset;
        if (rel > len / 2) rel -= len;
        if (rel < -len / 2) rel += len;

        const absRel = Math.abs(rel);
        // Keep center 3 + peeking 4th slides rendered smoothly
        const visible = absRel < 2.6;
        mesh.visible = visible;
        if (!visible) return;

        uniforms.uOffsetX.value = (rel + st.hoverShift) * spacing;
        uniforms.uTime.value = t;

        const isExpandingCard = idx === st.expandingIdx;
        uniforms.uExpand.value = isExpandingCard ? st.expandProgress : 0;
        uniforms.uRecede.value = isExpandingCard ? 0 : st.expandProgress;

        // Three equal full-opacity slides across center (no opacity fade on left/center/right slides)
        uniforms.uOpacity.value = isExpandingCard
          ? 1.0
          : 1.0 - st.expandProgress * 0.9;
      });

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      meshes.forEach(({ mesh }) => (mesh.material as THREE.Material).dispose());
      textures.forEach((tx) => tx.dispose());
      renderer?.dispose();
      if (renderer?.domElement && renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [projects, motionEnabled]);

  const onWheelStage = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.15) return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelLockRef.current < 260) return;
    wheelLockRef.current = now;
    stepCarousel(e.deltaX > 0 ? 1 : -1);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { startX: e.clientX, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (motionEnabled && e.pointerType !== 'touch') {
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width > 0) {
        const rawNorm = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const normX = Math.max(-1, Math.min(1, rawNorm));
        animStateRef.current.targetHoverShift = normX * 0.085;
      }
    }
    if (!dragRef.current) return;
    if (Math.abs(e.clientX - dragRef.current.startX) > 10) {
      dragRef.current.moved = true;
    }
  };

  const onPointerLeave = () => {
    animStateRef.current.targetHoverShift = 0;
    dragRef.current = null;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const moved = dragRef.current.moved;
    dragRef.current = null;
    if (Math.abs(dx) > 40) {
      stepCarousel(dx < 0 ? 1 : -1);
      return;
    }
    if (!moved && !(e.target as HTMLElement).closest('button')) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      if (Math.abs(relX) > rect.width * 0.16) {
        stepCarousel(relX > 0 ? 1 : -1);
      }
    }
  };

  const onKeyDownStage = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCarousel(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCarousel(-1);
    } else if (e.key === 'Enter' && currentProject) {
      e.preventDefault();
      triggerOpenProject(currentProject, safeIdx);
    }
  };

  const useStaticFallback = !motionEnabled || !webglReady;

  return (
    <div className="relative left-1/2 -translate-x-1/2 w-full sm:w-[92vw] lg:w-[80vw] overflow-hidden py-6 sm:py-10">
      {/* Blurred & Darkened Portrait Atmosphere Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-25">
        <img
          src={profile.portrait.src}
          alt=""
          className="h-full w-full scale-110 object-cover object-top blur-3xl saturate-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-bg via-bg/55 to-bg" />
        <div className="film-grain-overlay absolute inset-0" />
      </div>

      <div className="relative z-10 space-y-6">
        <div
          tabIndex={0}
          role="region"
          data-project-carousel="true"
          aria-label="Curved 3D project carousel. Use Left and Right arrows to browse, Enter to open."
          onWheel={onWheelStage}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerLeave}
          onKeyDown={onKeyDownStage}
          className="relative mx-auto flex h-[300px] sm:h-[380px] xl:h-[430px] w-full select-none items-center justify-center overflow-hidden focus-visible:outline-none"
          style={{ touchAction: 'pan-y' }}
        >
          {!useStaticFallback && (
            <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
          )}

          {/* Center Interactive Target with 4 Thin '+' Crosshairs Just Outside Its Corners */}
          {currentProject && (
            <button
              type="button"
              onClick={() => {
                if (dragRef.current?.moved) return;
                triggerOpenProject(currentProject, safeIdx);
              }}
              onMouseEnter={() => setHoveredCenter(true)}
              onMouseLeave={() => setHoveredCenter(false)}
              data-cursor="OPEN"
              aria-label={`Open details for ${currentProject.title}`}
              style={useStaticFallback ? undefined : { width: centerBoxPx.w, height: centerBoxPx.h }}
              className={cn(
                'relative z-30 transition-opacity',
                useStaticFallback
                  ? 'aspect-[16/10] w-[280px] sm:w-[400px] border border-accent bg-card overflow-visible'
                  : 'bg-transparent'
              )}
            >
              {useStaticFallback && (
                <div className="h-full w-full overflow-hidden">
                  {currentProject.screenshots?.[0] ? (
                    <img
                      src={currentProject.screenshots[0].src}
                      alt={currentProject.screenshots[0].alt}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-center bg-surface p-6 text-left">
                      <span className="font-mono text-xs text-accent">SYSTEM {currentProject.indexLabel}</span>
                      <span className="mt-2 font-display text-xl font-bold text-fg">{currentProject.title}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Thin '+' Crosshairs Tightly Outside Center Slide Four Corners */}
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 transition-opacity duration-200',
                  hoveredCenter ? 'opacity-100' : 'opacity-80'
                )}
              >
                <CrosshairPlus className="-top-2 -left-2" />
                <CrosshairPlus className="-top-2 -right-2" />
                <CrosshairPlus className="-bottom-2 -left-2" />
                <CrosshairPlus className="-bottom-2 -right-2" />
              </div>
            </button>
          )}

          {/* Left / Right Controls */}
          <button
            type="button"
            onClick={() => stepCarousel(-1)}
            aria-label="Previous project"
            className="absolute left-3 sm:left-6 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-bg/85 text-fg backdrop-blur-md transition-colors hover:border-accent hover:text-accent"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => stepCarousel(1)}
            aria-label="Next project"
            className="absolute right-3 sm:right-6 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-bg/85 text-fg backdrop-blur-md transition-colors hover:border-accent hover:text-accent"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Active Project Title & Category Below Center Slide */}
        {currentProject && (
          <div className="monograph-container flex flex-col items-center text-center">
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-fg">
              {currentProject.title}
            </h3>
            <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
              {currentProject.category.map((c) => CATEGORY_LABEL[c]).join(' · ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
