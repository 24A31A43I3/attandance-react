import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [loadingCount, setLoadingCount] = useState(0);
  const nextId = useRef(1);

  const showToast = useCallback((message, type = 'info') => {
    const id = nextId.current++;
    setToasts((prev) => [...prev, { id, message: String(message ?? ''), type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setLoading = useCallback((isLoading) => {
    setLoadingCount((c) => (isLoading ? c + 1 : Math.max(0, c - 1)));
  }, []);

  const bgMap = {
    success: 'text-bg-success',
    danger: 'text-bg-danger',
    warning: 'text-bg-warning',
    info: 'text-bg-primary',
  };

  return (
    <UIContext.Provider value={{ showToast, setLoading }}>
      {children}

      {loadingCount > 0 && (
        <div className="loading-overlay">
          <div className="bg-white p-4 rounded-3 shadow d-flex align-items-center gap-3">
            <div className="spinner-border text-primary" role="status" />
            <span className="fw-semibold">Processing...</span>
          </div>
        </div>
      )}

      <div className="toast-container position-fixed top-0 end-0 p-3" style={{ zIndex: 2100 }}>
        {toasts.map((t) => (
          <div key={t.id} className={`toast show align-items-center ${bgMap[t.type] || 'text-bg-primary'} border-0`} role="alert">
            <div className="d-flex">
              <div className="toast-body">{t.message}</div>
              <button
                type="button"
                className="btn-close btn-close-white me-2 m-auto"
                onClick={() => dismissToast(t.id)}
              />
            </div>
          </div>
        ))}
      </div>
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}
