export function AppBackground() {
  // Static gradients only (no animated blurred blobs): animated backdrop
  // blur forces constant repaints and is the main cause of scroll jank
  // on phone GPUs. The frosted-glass panels still blur over this.
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <div className="absolute inset-0 bg-slate-100 dark:bg-slate-950" />
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          backgroundImage:
            "radial-gradient(600px 400px at 8% -5%, rgba(59,107,246,0.28), transparent 70%), radial-gradient(560px 420px at 95% 35%, rgba(139,92,246,0.20), transparent 70%), radial-gradient(500px 360px at 35% 105%, rgba(34,211,238,0.16), transparent 70%)",
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          backgroundImage:
            "radial-gradient(600px 400px at 8% -5%, rgba(37,79,232,0.30), transparent 70%), radial-gradient(560px 420px at 95% 35%, rgba(124,58,237,0.22), transparent 70%), radial-gradient(500px 360px at 35% 105%, rgba(8,145,178,0.14), transparent 70%)",
        }}
      />
    </div>
  );
}
