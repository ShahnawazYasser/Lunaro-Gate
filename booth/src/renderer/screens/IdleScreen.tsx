import { useCallback, useEffect, useState } from 'react';
import { CodeDisplay } from '../components/CodeDisplay';
import { ErrorBanner } from '../components/ErrorBanner';
import { Keypad } from '../components/Keypad';
import { LogoHeader } from '../components/LogoHeader';
import { useShake } from '../hooks/useShake';

export interface IdleNotice {
  id: number;
  message: string;
}

interface IdleScreenProps {
  onCodeSubmit: (code: string) => void;
  notice: IdleNotice | null;
  busy: boolean;
}

const CODE_LENGTH = 4;

export function IdleScreen({ onCodeSubmit, notice, busy }: IdleScreenProps): JSX.Element {
  const [enteredCode, setEnteredCode] = useState('');
  const [bannerId, setBannerId] = useState<number | null>(null);
  const { shake, className: shakeClass } = useShake();

  // A new notice means the last attempt was rejected: clear, shake, show banner.
  useEffect(() => {
    if (!notice) return;
    setEnteredCode('');
    setBannerId(notice.id);
    shake();
  }, [notice, shake]);

  const onDigit = useCallback(
    (digit: string) => setEnteredCode((prev) => (prev.length < CODE_LENGTH ? prev + digit : prev)),
    [],
  );
  const onBackspace = useCallback(() => setEnteredCode((prev) => prev.slice(0, -1)), []);
  const onConfirm = useCallback(() => {
    if (enteredCode.length === CODE_LENGTH && !busy) onCodeSubmit(enteredCode);
  }, [enteredCode, busy, onCodeSubmit]);

  // Physical keyboard support (staff / testing).
  useEffect(() => {
    if (busy) return undefined;
    const handler = (e: KeyboardEvent): void => {
      if (/^\d$/.test(e.key)) onDigit(e.key);
      else if (e.key === 'Backspace') onBackspace();
      else if (e.key === 'Enter') onConfirm();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [busy, onDigit, onBackspace, onConfirm]);

  const dismissBanner = useCallback(() => setBannerId(null), []);

  return (
    <div className="relative flex h-full flex-col items-center justify-between bg-bg py-14">
      {notice && bannerId === notice.id && <ErrorBanner message={notice.message} onDismiss={dismissBanner} />}
      <LogoHeader />
      <div className="flex flex-col items-center gap-8">
        <h1 className="text-5xl font-light">Enter your 4-digit code</h1>
        <div className={shakeClass}>
          <CodeDisplay value={enteredCode} />
        </div>
        <Keypad
          onDigit={onDigit}
          onBackspace={onBackspace}
          onConfirm={onConfirm}
          confirmDisabled={enteredCode.length !== CODE_LENGTH}
          disabled={busy}
        />
        <div className="h-8 text-2xl text-gold">{busy ? 'Checking your code…' : ''}</div>
      </div>
      <p className="text-2xl text-textSec">Need help? Ask the cafe staff.</p>
    </div>
  );
}
