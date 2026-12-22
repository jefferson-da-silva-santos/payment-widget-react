// ARQUIVO: src/components/FormMessage.jsx
// Aviso do formulário: frase curta, com ícone, sem caixa com borda.
// role="alert" faz o leitor de tela anunciar quando aparece.
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7.5v5.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="16.4" r="1.25" fill="currentColor" />
    </svg>
  );
}

export default function FormMessage({ message, tone = 'error', action }) {
  if (!message) return null;
  return (
    <Box className={`pw-message pw-message--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Box className="pw-message-icon"><AlertIcon /></Box>
      <Typography variant="body2" className="pw-message-text">{message}</Typography>
      {action}
    </Box>
  );
}
