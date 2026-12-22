import type { ReactNode } from 'react';

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1 basis-[16rem]">
        <h2 className="text-xl font-semibold tracking-tight text-chalk sm:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-fog">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
