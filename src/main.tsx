import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Platform } from './platform/Platform';
import '@fontsource-variable/inter/wght.css';
import './styles.css';
import './platform/platform.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><BrowserRouter><Platform /></BrowserRouter></React.StrictMode>,
);
