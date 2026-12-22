// ARQUIVO: src/components/illustrations/Placeholder.jsx
// Desenho simples (perolado) usado até a ilustração 3D chegar.
const PEARL = { a: '#ffffff', b: '#e9ebf2', c: '#d4d8e3', ink: '#b9bfcd' };

function Defs() {
  return (
    <defs>
      <linearGradient id="pw-pearl" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={PEARL.a} />
        <stop offset="1" stopColor={PEARL.c} />
      </linearGradient>
      <linearGradient id="pw-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="1" stopColor={PEARL.b} stopOpacity="0.7" />
      </linearGradient>
    </defs>
  );
}

const SHAPES = {
  'pix-aguardando': (
    <>
      <rect x="62" y="20" width="76" height="140" rx="16" fill="url(#pw-pearl)" />
      <rect x="70" y="34" width="60" height="110" rx="9" fill="url(#pw-glass)" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => ((r + c) % 2 === 0 || r === 1) && (
        <rect key={`${r}${c}`} x={80 + c * 14} y={62 + r * 14} width="10" height="10" rx="3" fill={PEARL.ink} />
      )))}
      <rect className="pw-ill-beam" x="72" y="60" width="56" height="4" rx="2" fill="var(--pw-accent)" opacity="0.55" />
    </>
  ),
  'pix-copiado': (
    <>
      <rect x="62" y="20" width="76" height="140" rx="16" fill="url(#pw-pearl)" />
      <rect x="70" y="34" width="60" height="110" rx="9" fill="url(#pw-glass)" />
      <rect x="84" y="70" width="32" height="40" rx="6" fill="#fff" stroke={PEARL.c} />
      <path d="M92 84h16M92 92h16M92 100h10" stroke={PEARL.ink} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  'cartao-processando': (
    <>
      <rect x="58" y="70" width="84" height="86" rx="16" fill="url(#pw-pearl)" />
      <rect x="70" y="82" width="60" height="24" rx="6" fill="url(#pw-glass)" />
      <rect x="66" y="22" width="68" height="62" rx="10" fill="#fff" stroke={PEARL.c} />
      <rect x="76" y="34" width="14" height="10" rx="3" fill={PEARL.ink} />
      <rect x="62" y="78" width="76" height="5" rx="2.5" fill="var(--pw-accent)" opacity="0.5" />
    </>
  ),
  aprovado: (
    <>
      <path d="M100 18l52 18v40c0 34-22 60-52 72-30-12-52-38-52-72V36z" fill="url(#pw-pearl)" />
      <path className="pw-ill-check" d="M78 84l16 16 30-34" fill="none" stroke="var(--pw-success)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  recusado: (
    <>
      <rect x="44" y="52" width="104" height="70" rx="12" fill="url(#pw-pearl)" transform="rotate(-8 96 87)" />
      <circle cx="138" cy="56" r="20" fill="#fff" stroke={PEARL.c} />
      <path d="M130 48l16 16M146 48l-16 16" stroke="var(--pw-danger)" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  boleto: (
    <>
      <rect x="56" y="22" width="88" height="124" rx="10" fill="url(#pw-pearl)" transform="rotate(-6 100 84)" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={72 + i * 7} y="98" width={i % 3 ? 3 : 5} height="30" rx="1" fill={PEARL.ink} transform="rotate(-6 100 84)" />
      ))}
      <circle cx="140" cy="36" r="16" fill="#fff" stroke={PEARL.c} />
      <path d="M140 28v9l6 4" stroke={PEARL.ink} strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  ),
  'assinatura-ativa': (
    <>
      <rect x="56" y="36" width="88" height="96" rx="14" fill="url(#pw-pearl)" />
      <rect x="56" y="36" width="88" height="24" rx="12" fill={PEARL.c} />
      <path d="M78 104a26 26 0 1 0 6-30" fill="none" stroke="var(--pw-accent)" strokeWidth="6" strokeLinecap="round" />
      <path d="M78 64l6 10 10-6" fill="none" stroke="var(--pw-accent)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

export default function Placeholder({ name }) {
  return (
    <svg viewBox="0 0 200 170" width="100%" height="100%" aria-hidden="true">
      <Defs />
      {SHAPES[name] ?? SHAPES['pix-aguardando']}
    </svg>
  );
}
