import { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass rounded-[24px] text-center py-14 px-6">
      {icon && (
        <div className="flex justify-center mb-4 text-primary-500">
          {icon}
        </div>
      )}
      <h3 className="font-heading text-xl font-extrabold text-slate-800 mb-2">{title}</h3>
      {description && (
        <p className="text-slate-500 font-medium mb-6 max-w-md mx-auto">{description}</p>
      )}
      {action}
    </div>
  );
}
