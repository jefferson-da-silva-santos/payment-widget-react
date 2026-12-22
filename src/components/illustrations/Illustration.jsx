// ARQUIVO: src/components/illustrations/Illustration.jsx
// ==========================================================
// Palco de uma ilustração: flutua devagar, inclina em 3D seguindo o
// ponteiro (ou o toque) e reage a estados:
//   mood="success" -> sobe com um estouro de partículas na cor do sistema
//   mood="shake"   -> balança de leve (recusa)
//   mood="receive" -> pulso curto (ex.: código Pix copiado)
// Respeita "reduzir movimento" (o CSS desliga tudo isso).
// ==========================================================
import { useRef } from 'react';
import Box from '@mui/material/Box';
import { ILLUSTRATIONS } from './registry.js';
import Placeholder from './Placeholder.jsx';

const PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  angle: (360 / 12) * i + (i % 2 ? 9 : -6),
  distance: 62 + (i % 3) * 16,
  size: 5 + (i % 4) * 2,
  delay: (i % 4) * 30,
}));

export default function Illustration({ name, mood = 'idle', size = 168, label }) {
  const ref = useRef(null);
  const src = ILLUSTRATIONS[name];

  function onMove(e) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--pw-ry', `${(x * 18).toFixed(2)}deg`);
    el.style.setProperty('--pw-rx', `${(-y * 14).toFixed(2)}deg`);
  }
  function onLeave() {
    ref.current?.style.setProperty('--pw-ry', '0deg');
    ref.current?.style.setProperty('--pw-rx', '0deg');
  }

  return (
    <Box
      ref={ref}
      className={`pw-ill pw-ill--${mood}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      sx={{ '--pw-ill-size': `${size}px` }}
    >
      <span className="pw-ill-glow" />
      {mood === 'success' && (
        <span className="pw-ill-burst" aria-hidden="true">
          {PARTICLES.map((p, i) => (
            <i
              key={i}
              style={{ '--a': `${p.angle}deg`, '--d': `${p.distance}px`, '--s': `${p.size}px`, animationDelay: `${p.delay}ms` }}
            />
          ))}
        </span>
      )}
      <span className="pw-ill-body" key={`${name}-${mood}`}>
        {src ? <img src={src} alt="" draggable="false" /> : <Placeholder name={name} />}
      </span>
    </Box>
  );
}
