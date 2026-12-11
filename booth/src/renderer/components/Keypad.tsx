interface KeypadProps {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onConfirm: () => void;
  confirmDisabled: boolean;
  disabled: boolean;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

const base =
  'flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-border bg-surface text-5xl font-semibold ' +
  'transition active:scale-95 active:border-gold hover:border-gold disabled:opacity-40 disabled:hover:border-border';

export function Keypad({ onDigit, onBackspace, onConfirm, confirmDisabled, disabled }: KeypadProps): JSX.Element {
  return (
    <div className="grid grid-cols-3 gap-5">
      {DIGITS.map((d) => (
        <button key={d} type="button" className={base} disabled={disabled} onClick={() => onDigit(d)}>
          {d}
        </button>
      ))}
      <button type="button" className={base} disabled={disabled} onClick={onBackspace} aria-label="Backspace">
        ⌫
      </button>
      <button type="button" className={base} disabled={disabled} onClick={() => onDigit('0')}>
        0
      </button>
      <button
        type="button"
        className={`${base} !border-gold !bg-gold !text-bg disabled:!border-border disabled:!bg-surface disabled:!text-textSec`}
        disabled={disabled || confirmDisabled}
        onClick={onConfirm}
        aria-label="Confirm"
      >
        ✓
      </button>
    </div>
  );
}
