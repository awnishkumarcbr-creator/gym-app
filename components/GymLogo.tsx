'use client';

/**
 * Displays the uploaded/configured gym logo when available;
 * otherwise shows a coloured rounded badge with the first letter of the gym name.
 */
export function GymLogo({
  gymName,
  logoUrl,
  size = 'md',
}: {
  gymName: string;
  logoUrl: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'lg'
      ? 'h-12 w-12 text-lg'
      : size === 'sm'
        ? 'h-8 w-8 text-sm'
        : 'h-9 w-9 text-base';

  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={gymName}
        className={`${dims} shrink-0 rounded-xl border border-slate-200 bg-white object-cover shadow-xs`}
      />
    );
  }

  const initial = gymName.trim().slice(0, 1).toUpperCase() || 'G';
  return (
    <span
      className={`flex ${dims} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 font-extrabold text-white shadow-sm`}
    >
      {initial}
    </span>
  );
}
