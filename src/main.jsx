import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { DataProvider } from './store/DataContext';
import { CodeProvider } from './store/CodeContext';
import App from './App';
import './index.css';
import { applyTheme } from './services/theme';

applyTheme();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <DataProvider>
        <CodeProvider>
          <App />
        </CodeProvider>
      </DataProvider>
    </BrowserRouter>
  </React.StrictMode>
);
