import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Mise à jour automatique : si une nouvelle version est publiée, on recharge (au retour dans l'app).
async function checkUpdate() {
  try {
    const cur = [...document.scripts].map((s) => /assets\/index-[\w-]+\.js/.exec(s.src)?.[0]).find(Boolean);
    if (!cur) return;
    const html = await (await fetch(`/?v=${Date.now()}`, { cache: 'no-store' })).text();
    const next = /assets\/index-[\w-]+\.js/.exec(html)?.[0];
    if (next && next !== cur) window.location.reload();
  } catch { /* hors ligne */ }
}
if (import.meta.env.PROD) {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
  setTimeout(checkUpdate, 3000);
}
