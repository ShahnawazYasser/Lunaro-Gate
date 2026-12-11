const SLOTS = [0, 1, 2, 3] as const;

export function CodeDisplay({ value }: { value: string }): JSX.Element {
  return (
    <div className="flex gap-6" aria-label="Entered code">
      {SLOTS.map((i) => {
        const digit = value[i];
        const isNext = i === value.length;
        return (
          <div
            key={i}
            className={`flex h-28 w-24 items-center justify-center rounded-2xl border-2 bg-surface text-6xl font-semibold ${
              isNext ? 'border-gold' : 'border-border'
            }`}
          >
            {digit ?? <span className="text-textSec">_</span>}
          </div>
        );
      })}
    </div>
  );
}
