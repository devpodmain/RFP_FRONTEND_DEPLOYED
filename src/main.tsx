import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Domain validation guard for production
const ALLOWED_DOMAINS = ['propease.ai', 'www.propease.ai'];
const currentHost = window.location.host;
const currentPath = window.location.pathname;

// Allow OAuth callbacks, password recovery, and skip domain validation in development
const isOAuthCallback = currentPath.includes('/auth/callback') || window.location.hash.includes('access_token');
const isPasswordRecovery = window.location.search.includes('type=recovery') || currentPath.includes('/reset-password');
const isDevelopment = import.meta.env.DEV || currentHost.includes('localhost');

if (import.meta.env.PROD && !ALLOWED_DOMAINS.includes(currentHost) && !isOAuthCallback && !isPasswordRecovery) {
  window.location.href = 'https://propease.ai' + window.location.pathname + window.location.search;
} else {
  createRoot(document.getElementById("root")!).render(<App />);
}
