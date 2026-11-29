// Єдина точка конфігурації адреси API:
// - у веб-версії використовує поточний домен (/api/v1)
// - у нативному Android-застосунку Capacitor звертається до продакшн-сервера на Render
const isNativeCapacitor = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
export const API_BASE_URL = window.__VP_API_BASE_URL__ || (
  isNativeCapacitor
    ? 'https://volleyball-platform-obnb.onrender.com/api/v1'
    : '/api/v1'
);
