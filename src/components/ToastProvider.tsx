'use client';

import { Toaster } from 'react-hot-toast';

export default function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={10}
      toastOptions={{
        duration: 3500,
        className: 'app-toast',
        style: {
          background: 'var(--toast-bg, #fff)',
          color: 'var(--toast-text, #363636)',
          border: '1px solid var(--toast-border, #e5e7eb)',
          padding: '12px 14px',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.18)',
          fontWeight: 500,
          lineHeight: '1.4',
          maxWidth: '420px',
        },
        success: {
          duration: 3500,
          iconTheme: {
            primary: 'var(--toast-success-border, #10b981)',
            secondary: 'var(--toast-success-bg, #ecfdf5)',
          },
          style: {
            background: 'var(--toast-success-bg, #ecfdf5)',
            color: 'var(--toast-success-text, #065f46)',
            border: '1px solid var(--toast-success-border, #10b981)',
          },
        },
        error: {
          duration: 4000,
          iconTheme: {
            primary: 'var(--toast-error-border, #ef4444)',
            secondary: 'var(--toast-error-bg, #fef2f2)',
          },
          style: {
            background: 'var(--toast-error-bg, #fef2f2)',
            color: 'var(--toast-error-text, #991b1b)',
            border: '1px solid var(--toast-error-border, #ef4444)',
          },
        },
      }}
    />
  );
}
