export function RecoveryScreen({ message }: { message: string }): JSX.Element {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 bg-danger px-24 text-center text-white">
      <h1 className="text-7xl font-semibold">Something went wrong</h1>
      <p className="text-4xl">{message}</p>
    </div>
  );
}
