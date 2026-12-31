import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';

// Disable browser & password-manager autofill across the entire application.
function applyNoAutofill(root = document) {
  const forms = root.querySelectorAll?.('form') || [];
  for (const form of forms) {
    if (form.getAttribute('autocomplete') !== 'off') {
      form.setAttribute('autocomplete', 'off');
    }
  }
  const fields = root.querySelectorAll?.('input, textarea') || [];
  for (const el of fields) {
    const type = (el.getAttribute('type') || '').toLowerCase();
    const target = type === 'password' ? 'new-password' : 'off';
    if (el.getAttribute('autocomplete') !== target) {
      el.setAttribute('autocomplete', target);
    }
    if (!el.hasAttribute('data-lpignore')) el.setAttribute('data-lpignore', 'true');
    if (!el.hasAttribute('data-1p-ignore')) el.setAttribute('data-1p-ignore', 'true');
  }
}

applyNoAutofill(document);
const autofillObserver = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (node.nodeType === 1) {
        if (node.matches?.('form, input, textarea')) {
          applyNoAutofill(node.parentElement || document);
        } else {
          applyNoAutofill(node);
        }
      }
    }
  }
});
autofillObserver.observe(document.documentElement, { childList: true, subtree: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
