import { LogoHeader } from '../components/LogoHeader';

export type SessionPhase = 'starting' | 'active' | 'finishing' | 'booting';

const COPY: Record<SessionPhase, { title: string; sub: string }> = {
  booting: { title: 'Getting ready…', sub: 'Just a moment' },
  starting: { title: 'Starting your session…', sub: 'Get ready to smile!' },
  active: { title: 'Session in progress', sub: 'Enjoy your photos!' },
  finishing: { title: 'Printing your photos…', sub: 'Almost done' },
};

export function SessionActive({ phase, prints }: { phase: SessionPhase; prints?: number }): JSX.Element {
  const { title, sub } = COPY[phase];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-14 bg-bg">
      <LogoHeader />
      <div className="flex flex-col items-center gap-4">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-border border-t-gold" />
        <h1 className="text-5xl font-light">{title}</h1>
        <p className="text-2xl text-textSec">{sub}</p>
        {prints !== undefined && phase !== 'booting' && (
          <p className="text-xl text-textSec">
            {prints} {prints === 1 ? 'print' : 'prints'}
          </p>
        )}
      </div>
    </div>
  );
}
