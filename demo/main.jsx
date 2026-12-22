import React from 'react';
import ReactDOM from 'react-dom/client';
import { PaymentWidget } from '../src/index.js';

// ---- Mocks para testar sem backend/SDK reais (só na demo) ----
const params = new URLSearchParams(location.search);
const scenario = params.get('s') || 'ok';

window.MercadoPago = function () {
  return {
    createCardToken: async () => {
      await new Promise((r) => setTimeout(r, 300));
      if (scenario === 'mp-year') throw [{ code: '326', message: 'invalid expiration year' }];
      if (scenario === 'mp-text') throw new Error('invalid parameter securityCode');
      return { id: 'tok_123' };
    },
  };
};

const PIX = { qrCode: '00020126580014BR.GOV.BCB.PIX0136exemplo-de-chave-pix-copia-e-cola5204000053039865802BR', qrCodeBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' };
const realFetch = window.fetch;
window.fetch = async (url, opts = {}) => {
  await new Promise((r) => setTimeout(r, 400));
  const body = opts.body ? JSON.parse(opts.body) : {};
  const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  if (scenario === 'net') throw new TypeError('Failed to fetch');
  if (scenario === 'api500') return json(500, { success: false, message: 'PrismaClientKnownRequestError: Unique constraint failed' });
  if (/\/payments\/p1/.test(String(url))) {
    window.__polls = (window.__polls || 0) + 1;
    if (scenario === 'pix-429') return json(429, { success: false, message: 'Muitas requisições', code: 'RATE_LIMITED' });
    const status = window.__polls >= 3 ? 'APPROVED' : 'PENDING';
    return json(200, { success: true, data: { id: 'p1', status, method: 'PIX', pix: PIX } });
  }
  if (String(url).endsWith('/subscriptions')) {
    return json(201, { success: true, data: { id: 'sub_1', status: 'AUTHORIZED', nextPaymentDate: '2027-01-22T12:00:00Z', lastFourDigits: '4242' } });
  }
  if (String(url).endsWith('/payments') && opts.method === 'POST') {
    if (scenario.startsWith('pix')) return json(201, { success: true, data: { id: 'p1', status: 'PENDING', method: 'PIX', pix: PIX } });
    if (scenario === 'rejected') return json(201, { success: true, data: { id: 'p1', status: 'REJECTED', statusDetail: 'cc_rejected_insufficient_amount', method: body.method } });
    return json(201, { success: true, data: { id: 'p1', status: 'APPROVED', method: body.method, amount: body.amount } });
  }
  return realFetch(url, opts);
};

const host = params.get('host') || 'light';
const HOSTS = {
  light: { bg: '#f6f4ef', card: '#ffffff', props: { theme: 'auto', appearance: { primary: '#0f766e', radius: 10 } } },
  dark: { bg: '#0b0d12', card: '#141821', props: { theme: 'auto', appearance: { primary: '#e8b04b', radius: 6 } } },
  brand: { bg: '#fde7ef', card: '#fff7fa', props: { theme: 'light', appearance: { primary: '#d63384', surface: '#fbe3ec', text: '#3b0a22', mutedText: '#8a4b66', radius: 18, fontFamily: 'Georgia, serif' } } },
};
const h = HOSTS[host];

function App() {
  return (
    <div style={{ minHeight: '100vh', background: h.bg, padding: 32, fontFamily: 'system-ui, sans-serif', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: 420, background: h.card, borderRadius: 16, padding: 24 }}>
        <PaymentWidget
          apiBaseUrl="http://api.test"
          publicKey="TEST-key"
          amount={47}
          description="Manutenção do site"
          methods={['PIX', 'CREDIT_CARD', 'BOLETO']}
          recurring={params.get('rec') ? true : undefined}
          persistDraft={false}
          {...h.props}
        />
      </div>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
