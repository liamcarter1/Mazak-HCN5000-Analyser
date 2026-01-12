
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Suppress benign ResizeObserver error frequently caused by Recharts/Monaco in flex layouts
const originalError = console.error;
console.error = (...args) => {
  if (args[0] && typeof args[0] === 'string' && /ResizeObserver loop/.test(args[0])) {
    return;
  }
  originalError.call(console, ...args);
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
