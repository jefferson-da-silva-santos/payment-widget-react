// ARQUIVO: src/components/MethodSelector.jsx
// Escolha do método em pílulas que rolam na horizontal. Sem linha de
// divisão nem números: o método ativo é marcado pela cor do sistema.
import Box from '@mui/material/Box';

const METHOD_LABEL = {
  PIX: 'Pix',
  CREDIT_CARD: 'Cartão de crédito',
  DEBIT_CARD: 'Cartão de débito',
  BOLETO: 'Boleto',
  ACCOUNT_MONEY: 'Saldo Mercado Pago',
};

/**
 * @param {object} props
 * @param {string[]} props.methods - métodos habilitados, na ordem de exibição
 * @param {string} props.active
 * @param {(method: string) => void} props.onChange
 */
export default function MethodSelector({ methods, active, onChange }) {
  if (methods.length <= 1) return null;

  function onKeyDown(e) {
    const i = methods.indexOf(active);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = methods[(i + (e.key === 'ArrowRight' ? 1 : methods.length - 1)) % methods.length];
      onChange(next);
      e.currentTarget.querySelector(`[data-method="${next}"]`)?.focus();
    }
  }

  return (
    <Box className="pw-methods" role="tablist" aria-label="Forma de pagamento" onKeyDown={onKeyDown}>
      {methods.map((method) => {
        const selected = method === active;
        return (
          <button
            key={method}
            type="button"
            role="tab"
            data-method={method}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={`pw-method${selected ? ' is-active' : ''}`}
            onClick={() => onChange(method)}
          >
            {METHOD_LABEL[method] ?? method}
          </button>
        );
      })}
    </Box>
  );
}

export { METHOD_LABEL };
