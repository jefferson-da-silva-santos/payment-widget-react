// ARQUIVO: src/components/PixWaiting.jsx
// ==========================================================
// Pix aguardando pagamento: ilustração que reage, passos que avançam,
// tempo de verificação ao vivo, QR centralizado e código copia-e-cola.
// ==========================================================
import { useEffect, useState } from 'react';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import QrCodeModal from './QrCodeModal.jsx';
import Illustration from './illustrations/Illustration.jsx';

const STEPS = ['Abra o app do seu banco', 'Escaneie o QR ou cole o código', 'A confirmação aparece aqui'];

function elapsedText(s) {
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${String(s % 60).padStart(2, '0')} s`;
}

export default function PixWaiting({ pix, checking, stale, onCheck }) {
  const [copied, setCopied] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [usedCode, setUsedCode] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Passo atual: 1 até a pessoa interagir; 2 quando copia/abre o QR; 3 enquanto verifica.
  const step = usedCode ? 2 : seconds > 20 ? 1 : 0;

  async function copy() {
    try {
      await navigator.clipboard?.writeText(pix.qrCode);
      setCopied(true);
      setUsedCode(true);
      setReceiving(true);
      setTimeout(() => setReceiving(false), 900);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25} sx={{ alignItems: 'center' }}>
        <Illustration name={receiving ? 'pix-copiado' : 'pix-aguardando'} mood={receiving ? 'receive' : 'idle'} />
        <Typography className="pw-wait-title">Aguardando o Pix</Typography>
        <Typography variant="caption" color="text.secondary" className="pw-wait-timer" aria-live="off">
          <span className="pw-live-dot" /> Verificando há {elapsedText(seconds)}
        </Typography>
      </Stack>

      <Box component="ol" className="pw-steps">
        {STEPS.map((label, i) => (
          <li key={label} className={i < step ? 'is-done' : i === step ? 'is-current' : ''}>
            <span className="pw-step-mark" aria-hidden="true">
              {i < step ? (
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M2.5 7.2 5.6 10.3 11.5 3.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              ) : null}
            </span>
            <span className="pw-step-label">{label}</span>
          </li>
        ))}
      </Box>

      {pix?.qrCodeBase64 && (
        <Stack spacing={1.25} className="pw-qr-card" sx={{ alignItems: 'center' }}>
          <QrCodeModal
            qrCodeBase64={pix.qrCodeBase64}
            onOpen={() => setUsedCode(true)}
            trigger={
              <Box component="button" type="button" className="pw-qr-button" aria-label="Ampliar QR Code">
                <img src={`data:image/png;base64,${pix.qrCodeBase64}`} alt="QR Code Pix" className="pw-qr-image" />
              </Box>
            }
          />
          <Typography variant="caption" color="text.secondary">Toque no QR para ampliar</Typography>
        </Stack>
      )}

      {pix?.qrCode && (
        <Stack spacing={0.75}>
          <Typography variant="caption" color="text.secondary">Pix copia e cola</Typography>
          <Box className={`pw-code${copied ? ' is-copied' : ''}`}>
            <span className="pw-code-text">{pix.qrCode}</span>
            <Button size="small" variant="contained" onClick={copy} sx={{ flexShrink: 0, minHeight: 34 }}>
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </Box>
        </Stack>
      )}

      <Stack direction="row" spacing={1} className="pw-check-row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="caption" color="text.secondary" aria-live="polite">
          {stale ? 'Não conseguimos confirmar sozinhos agora.' : 'Já pagou? A confirmação costuma levar alguns segundos.'}
        </Typography>
        <Button size="small" variant="text" onClick={onCheck} disabled={checking} sx={{ flexShrink: 0 }}>
          {checking ? 'Conferindo…' : 'Conferir agora'}
        </Button>
      </Stack>
    </Stack>
  );
}
