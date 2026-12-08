import '@google/model-viewer';
import { useEffect, useRef, useState } from 'react';

const InteractiveModel3D = ({
  src,
  alt,
  initialOrbit = '0deg 75deg 105%',
  className = '',
  hint = 'Drag to rotate · Move cursor to tilt',
}) => {
  const stageRef = useRef(null);
  const tiltRef = useRef(null);
  const targetRef = useRef({ rx: 0, ry: 0, tx: 0, ty: 0, rot: 0 });
  const currentRef = useRef({ rx: 0, ry: 0, tx: 0, ty: 0, rot: 0 });
  const rafRef = useRef(null);

  const [loaded, setLoaded] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse || reducedMotion) return undefined;

    const lerp = (a, b, t) => a + (b - a) * t;

    const tick = () => {
      const c = currentRef.current;
      const t = targetRef.current;
      c.rx = lerp(c.rx, t.rx, 0.08);
      c.ry = lerp(c.ry, t.ry, 0.08);
      c.tx = lerp(c.tx, t.tx, 0.08);
      c.ty = lerp(c.ty, t.ty, 0.08);
      c.rot = lerp(c.rot, t.rot, 0.08);

      if (tiltRef.current) {
        tiltRef.current.style.transform = `perspective(950px) translate3d(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px, 0) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) rotateZ(${c.rot.toFixed(2)}deg)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion]);

  const handleMouseMove = (e) => {
    if (reducedMotion) return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1 to 1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    targetRef.current = {
      rx: -ny * 10,
      ry: nx * 14,
      tx: nx * 12,
      ty: ny * 9,
      rot: nx * 4,
    };
  };

  const handleMouseLeave = () => {
    targetRef.current = { rx: 0, ry: 0, tx: 0, ty: 0, rot: 0 };
  };

  if (webglError) {
    return (
      <div className={`model3d-stage model3d-fallback ${className}`}>
        <div style={{ textAlign: 'center', color: 'var(--charcoal-muted)', fontSize: '0.9rem' }}>
          <div style={{ fontWeight: 600, color: 'var(--forest)', marginBottom: '4px' }}>{alt}</div>
          <span>Interactive 3D view requires WebGL.</span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      className={`model3d-stage ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label={alt}
    >
      {!loaded && (
        <div className="model3d-loader" aria-live="polite">
          <span className="spinner-ring" aria-hidden="true" />
          <span>Loading 3D model…</span>
        </div>
      )}

      <div ref={tiltRef} className="model3d-tilt">
        <div className="model3d-float">
          <model-viewer
            src={src}
            alt={alt}
            camera-controls
            disable-zoom
            touch-action="pan-y"
            auto-rotate={!reducedMotion}
            auto-rotate-delay="0"
            rotation-per-second="16deg"
            camera-orbit={initialOrbit}
            shadow-intensity="1"
            shadow-softness="0.85"
            exposure="1.08"
            interaction-prompt="none"
            onLoad={() => setLoaded(true)}
            onError={() => setWebglError(true)}
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: 'transparent',
              '--poster-color': 'transparent',
            }}
          />
        </div>
      </div>

      {hint && <div className="model3d-hint">{hint}</div>}
    </div>
  );
};

export default InteractiveModel3D;
