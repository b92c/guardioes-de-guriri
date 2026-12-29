import { useEffect, useRef, useState } from 'react';

type HeroId = 'noah' | 'isis';
type DirId = 'down' | 'up' | 'left' | 'right';
type HeroAnimMode = 'walk' | 'run' | 'idle';

interface FoliageAtlasJson {
  frames: Record<
    string,
    {
      frame: { x: number; y: number; w: number; h: number };
    }
  >;
}

const DIRS: DirId[] = ['down', 'up', 'left', 'right'];
const SPECIES = ['coqueiro', 'coqueirinho', 'mangue', 'copa_redonda', 'casuarina'] as const;
const ZONES = ['norte', 'centro', 'sul', 'barra_nova'] as const;

function useOptionalImage(src: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'pending'>('loading');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    const el = new Image();
    el.onload = () => {
      if (cancelled) return;
      setImg(el);
      setStatus('ready');
    };
    el.onerror = () => {
      if (cancelled) return;
      setImg(null);
      setStatus('pending');
    };
    el.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return { img, status };
}

function SpriteLoopCanvas({
  img,
  sx,
  sy,
  sw,
  sh,
  frames,
  fps,
  yoyo = false,
  scale = 1,
  baselineY,
  strideX,
  strideY = 0,
  bgColor = '#1c2430',
}: {
  img: HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  frames: number;
  fps: number;
  yoyo?: boolean;
  scale?: number;
  baselineY?: number;
  strideX?: number;
  strideY?: number;
  bgColor?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const seq: number[] = [];
    for (let i = 0; i < frames; i++) seq.push(i);
    if (yoyo && frames > 2) {
      for (let i = frames - 2; i >= 1; i--) seq.push(i);
    }

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const elapsedSec = (now - start) / 1000;
      const step = Math.floor(elapsedSec * fps) % seq.length;
      const frameIdx = seq[step];

      const fx = sx + frameIdx * (strideX ?? sw);
      const fy = sy + frameIdx * strideY;

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, sw * scale, sh * scale);
      ctx.drawImage(img, fx, fy, sw, sh, 0, 0, sw * scale, sh * scale);

      if (baselineY !== undefined) {
        ctx.fillStyle = 'rgba(255, 60, 60, 0.9)';
        ctx.fillRect(0, baselineY * scale, sw * scale, Math.max(1, Math.round(scale / 2)));
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [img, sx, sy, sw, sh, frames, fps, yoyo, scale, baselineY, strideX, strideY, bgColor]);

  return (
    <canvas
      ref={canvasRef}
      width={sw * scale}
      height={sh * scale}
      style={{
        imageRendering: 'pixelated',
        border: '1px solid rgba(255,255,255,0.16)',
        borderRadius: 4,
        display: 'block',
      }}
    />
  );
}

function AtlasLoopCanvas({
  img,
  rects,
  fps,
  yoyo = true,
  scale = 1,
}: {
  img: HTMLImageElement;
  rects: Array<{ x: number; y: number; w: number; h: number }>;
  fps: number;
  yoyo?: boolean;
  scale?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = Math.max(...rects.map((r) => r.w));
  const h = Math.max(...rects.map((r) => r.h));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const seq: number[] = [];
    for (let i = 0; i < rects.length; i++) seq.push(i);
    if (yoyo && rects.length > 2) {
      for (let i = rects.length - 2; i >= 1; i--) seq.push(i);
    }

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const step = Math.floor(((now - start) / 1000) * fps) % seq.length;
      const r = rects[seq[step]];

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#1c2430';
      ctx.fillRect(0, 0, w * scale, h * scale);
      ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, (h - r.h) * scale, r.w * scale, r.h * scale);
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [img, rects, fps, yoyo, scale, w, h]);

  return (
    <canvas
      ref={canvasRef}
      width={w * scale}
      height={h * scale}
      style={{
        imageRendering: 'pixelated',
        border: '1px solid rgba(255,255,255,0.16)',
        borderRadius: 4,
        display: 'block',
      }}
    />
  );
}

function PendingCard({ label, expected }: { label: string; expected: string }) {
  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 8,
        border: '1px dashed rgba(242, 226, 196, 0.35)',
        background: 'rgba(20, 27, 51, 0.55)',
        color: '#dfcfa8',
        fontSize: 13,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div style={{ opacity: 0.78 }}>Asset pendente: <code>{expected}</code></div>
    </div>
  );
}

function HeroSection({ hero, mode }: { hero: HeroId; mode: HeroAnimMode }) {
  const { img, status } = useOptionalImage(`/assets/anim/${hero}_anim.png`);
  if (status === 'loading') return <PendingCard label={hero.toUpperCase()} expected={`/assets/anim/${hero}_anim.png`} />;
  if (!img) return <PendingCard label={`${hero.toUpperCase()} (Etapa 1)`} expected={`/assets/anim/${hero}_anim.png`} />;

  const fps = mode === 'run' ? 13 : mode === 'walk' ? 9 : 4;
  const frames = mode === 'idle' ? 4 : 6;
  const rowOffset = mode === 'idle' ? 4 : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h3 style={{ margin: 0, textTransform: 'capitalize', color: '#f2e2c4' }}>{hero}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
        {DIRS.map((dir, dirIdx) => {
          const sy = (rowOffset + dirIdx) * 80;
          return (
            <div
              key={dir}
              style={{
                background: 'rgba(255,255,255,0.04)',
                borderRadius: 8,
                padding: 10,
                display: 'flex',
                alignItems: 'flex-end',
                gap: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: '#a9b7c6', marginBottom: 4 }}>{dir} 1×</div>
                <SpriteLoopCanvas
                  img={img}
                  sx={0}
                  sy={sy}
                  sw={64}
                  sh={80}
                  frames={frames}
                  fps={fps}
                  yoyo={mode === 'idle'}
                  scale={1}
                  baselineY={77}
                />
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#a9b7c6', marginBottom: 4 }}>{dir} 4× (linha y=77)</div>
                <SpriteLoopCanvas
                  img={img}
                  sx={0}
                  sy={sy}
                  sw={64}
                  sh={80}
                  frames={frames}
                  fps={fps}
                  yoyo={mode === 'idle'}
                  scale={4}
                  baselineY={77}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AnimPreview() {
  const [heroMode, setHeroMode] = useState<HeroAnimMode>('walk');
  const [foliageMeta, setFoliageMeta] = useState<FoliageAtlasJson | null>(null);

  const seaOverlay = useOptionalImage('/assets/anim/sea_overlay.png');
  const riverOverlay = useOptionalImage('/assets/anim/river_overlay.png');
  const shoreFoam = useOptionalImage('/assets/anim/shore_foam.png');
  const waterGlint = useOptionalImage('/assets/anim/water_glint.png');
  const cloudShadows = useOptionalImage('/assets/anim/cloud_shadows.png');
  const windLeaf = useOptionalImage('/assets/anim/wind_leaf.png');
  const sandPuff = useOptionalImage('/assets/anim/sand_puff.png');
  const foliageImg = useOptionalImage('/assets/anim/foliage.png');

  useEffect(() => {
    let cancelled = false;
    fetch('/assets/anim/foliage.json')
      .then(async (res) => {
        const ct = res.headers.get('content-type') ?? '';
        if (!res.ok || !ct.includes('application/json')) return null;
        return (await res.json()) as FoliageAtlasJson;
      })
      .then((data) => {
        if (!cancelled && data?.frames) setFoliageMeta(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#111824',
        color: '#edf6f9',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '20px 24px 48px',
        overflowY: 'auto',
      }}
    >
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, color: '#f2b705' }}>
            Guardiões de Guriri — Motion Asset Preview
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#b9cad8' }}>
            Inspeção visual 1× e 4× (pixelated) sem login de API. Use <code>?preview=anim</code> em dev.
          </p>
        </div>
        <a
          href="/"
          style={{
            color: '#332014',
            background: '#f2e2c4',
            padding: '8px 12px',
            borderRadius: 6,
            fontWeight: 700,
            fontSize: 13,
            textDecoration: 'none',
          }}
        >
          Voltar ao Jogo
        </a>
      </header>

      <section style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 17 }}>1. Heróis (Etapa 1)</h2>
          {(['walk', 'run', 'idle'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setHeroMode(m)}
              style={{
                padding: '5px 11px',
                borderRadius: 6,
                border: '1px solid rgba(242, 226, 196, 0.3)',
                background: heroMode === m ? '#f2b705' : 'rgba(255,255,255,0.06)',
                color: heroMode === m ? '#332014' : '#edf6f9',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {m === 'walk' ? 'Walk (9 fps)' : m === 'run' ? 'Run (13 fps)' : 'Idle (4 fps yoyo)'}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <HeroSection hero="noah" mode={heroMode} />
          <HeroSection hero="isis" mode={heroMode} />
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>2. Água, Nuvens & Vento (Etapas 2 & 3)</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
          {seaOverlay.img ? (
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>sea_overlay.png (1× / 2×)</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <SpriteLoopCanvas img={seaOverlay.img} sx={0} sy={0} sw={128} sh={128} frames={8} fps={7} scale={1} bgColor="#126b82" />
                <SpriteLoopCanvas img={seaOverlay.img} sx={0} sy={0} sw={128} sh={128} frames={8} fps={7} scale={2} bgColor="#126b82" />
              </div>
            </div>
          ) : (
            <PendingCard label="sea_overlay (Etapa 2)" expected="/assets/anim/sea_overlay.png" />
          )}

          {riverOverlay.img ? (
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>river_overlay.png (1× / 2×)</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <SpriteLoopCanvas img={riverOverlay.img} sx={0} sy={0} sw={128} sh={128} frames={8} fps={7} scale={1} bgColor="#8c5a32" />
                <SpriteLoopCanvas img={riverOverlay.img} sx={0} sy={0} sw={128} sh={128} frames={8} fps={7} scale={2} bgColor="#8c5a32" />
              </div>
            </div>
          ) : (
            <PendingCard label="river_overlay (Etapa 2)" expected="/assets/anim/river_overlay.png" />
          )}

          {shoreFoam.img ? (
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>shore_foam.png (1× / 2×)</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <SpriteLoopCanvas img={shoreFoam.img} sx={0} sy={0} sw={256} sh={48} frames={6} fps={6} scale={1} bgColor="#24a19c" />
                <SpriteLoopCanvas img={shoreFoam.img} sx={0} sy={0} sw={256} sh={48} frames={6} fps={6} scale={2} bgColor="#24a19c" />
              </div>
            </div>
          ) : (
            <PendingCard label="shore_foam (Etapa 2)" expected="/assets/anim/shore_foam.png" />
          )}

          {[
            { label: 'water_glint.png', state: waterGlint, path: '/assets/anim/water_glint.png', fps: 10, bg: '#126b82' },
            { label: 'wind_leaf.png', state: windLeaf, path: '/assets/anim/wind_leaf.png', fps: 8, bg: '#2b543a' },
            { label: 'sand_puff.png', state: sandPuff, path: '/assets/anim/sand_puff.png', fps: 8, bg: '#b8935a' },
          ].map((p) =>
            p.state.img ? (
              <div key={p.label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>{p.label} (1× / 4×)</div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                  <SpriteLoopCanvas img={p.state.img} sx={0} sy={0} sw={8} sh={8} frames={4} fps={p.fps} scale={1} bgColor={p.bg} />
                  <SpriteLoopCanvas img={p.state.img} sx={0} sy={0} sw={8} sh={8} frames={4} fps={p.fps} scale={4} bgColor={p.bg} />
                </div>
              </div>
            ) : (
              <PendingCard key={p.label} label={p.label} expected={p.path} />
            ),
          )}

          {cloudShadows.img ? (
            <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>cloud_shadows.png</div>
              <img
                src="/assets/anim/cloud_shadows.png"
                alt="Cloud shadows"
                style={{ width: 160, height: 160, imageRendering: 'pixelated', borderRadius: 4, border: '1px solid rgba(255,255,255,0.2)' }}
              />
            </div>
          ) : (
            <PendingCard label="cloud_shadows (Etapa 3)" expected="/assets/anim/cloud_shadows.png" />
          )}
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>3. Vegetação (`foliage` — Etapa 3)</h2>
        {foliageImg.img && foliageMeta ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {SPECIES.flatMap((sp) =>
              (['p', 'g'] as const).map((sz) => {
                const rects = [0, 1, 2, 3]
                  .map((i) => foliageMeta.frames[`${sp}_${sz}_${i}`]?.frame)
                  .filter((r): r is { x: number; y: number; w: number; h: number } => Boolean(r));
                if (rects.length < 4) return null;
                return (
                  <div key={`${sp}_${sz}`} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 10 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>{sp}_{sz} (1× / 4×)</div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                      <AtlasLoopCanvas img={foliageImg.img!} rects={rects} fps={4} scale={1} />
                      <AtlasLoopCanvas img={foliageImg.img!} rects={rects} fps={4} scale={4} />
                    </div>
                  </div>
                );
              }),
            )}
          </div>
        ) : (
          <PendingCard label="foliage atlas (Etapa 3)" expected="/assets/anim/foliage.png + /assets/anim/foliage.json" />
        )}
      </section>

      <section>
        <h2 style={{ margin: '0 0 12px', fontSize: 17 }}>4. Máscaras de Água Determinísticas (Etapa 0)</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
          {ZONES.map((z) => (
            <div key={z} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>zone_{z} (Mar + Rio)</div>
              <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 4 }}>
                <img
                  src={`/assets/zones/zone_${z}.jpg`}
                  alt={z}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <img
                  src={`/assets/anim/masks/mask_${z}_sea.png`}
                  alt={`${z} sea mask`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    opacity: 0.42,
                    filter: 'drop-shadow(0 0 0 cyan)',
                    mixBlendMode: 'screen',
                    pointerEvents: 'none',
                  }}
                />
                <img
                  src={`/assets/anim/masks/mask_${z}_river.png`}
                  alt={`${z} river mask`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    opacity: 0.4,
                    mixBlendMode: 'color-dodge',
                    pointerEvents: 'none',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
