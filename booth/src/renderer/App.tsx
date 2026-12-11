import { IdleScreen } from './screens/IdleScreen';
import { RecoveryScreen } from './screens/RecoveryScreen';
import { SessionActive } from './screens/SessionActive';
import { useSessionMachine } from './state/session-machine';

export function App(): JSX.Element {
  const { state, submitCode } = useSessionMachine();

  switch (state.kind) {
    case 'BOOTING':
      return <SessionActive phase="booting" />;
    case 'IDLE':
      return <IdleScreen onCodeSubmit={submitCode} notice={state.notice} busy={false} />;
    case 'VALIDATING':
      return <IdleScreen onCodeSubmit={submitCode} notice={null} busy />;
    case 'UNLOCKING':
    case 'STARTING':
      return <SessionActive phase="starting" prints={state.printsPaidFor} />;
    case 'SESSION_ACTIVE':
      return <SessionActive phase="active" prints={state.printsPaidFor} />;
    case 'FINISHING':
      return <SessionActive phase="finishing" prints={state.printsPaidFor} />;
    case 'RECOVERY':
      return <RecoveryScreen message={state.message} />;
  }
}
