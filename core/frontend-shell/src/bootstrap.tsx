import React from 'react';
import ReactDOM from 'react-dom/client';
import { PlatformProvider } from '@platform/ui-sdk';
import { ShellServicesProvider } from './presentation/context/ShellServicesContext';
import { App } from './presentation/ShellApp';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <PlatformProvider>
      <ShellServicesProvider>
        <App />
      </ShellServicesProvider>
    </PlatformProvider>
  </React.StrictMode>
);
