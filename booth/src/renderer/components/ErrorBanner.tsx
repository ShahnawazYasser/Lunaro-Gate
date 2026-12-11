import { useEffect } from 'react';

const AUTO_DISMISS_MS = 3000;

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }): JSX.Element {
  useEffect(() => {
    const id = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(id);
  }, [message, onDismiss]);

  return (
    <div
      role="alert"
      className="absolute inset-x-0 top-0 z-10 bg-danger px-8 py-6 text-center text-3xl font-semibold text-white shadow-lg"
    >
      {message}
    </div>
  );
}
