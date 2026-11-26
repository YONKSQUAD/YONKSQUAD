import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/anton/400.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/vt323/400.css';
import './styles/tokens.css';
import './styles/retro.css';
import './styles/layout.css';
import './styles/pages.css';
import './styles/admin.css';
import App from './App.jsx';
import { SiteProvider } from './lib/site.jsx';
import { AuthProvider } from './lib/auth.jsx';
import { ToastProvider } from './lib/toast.jsx';
import { WindowManagerProvider } from './windows/WindowManager.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <SiteProvider>
          <AuthProvider>
            <WindowManagerProvider>
              <App />
            </WindowManagerProvider>
          </AuthProvider>
        </SiteProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>
);
