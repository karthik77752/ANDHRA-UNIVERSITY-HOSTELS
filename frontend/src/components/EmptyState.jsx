import { Inbox } from 'lucide-react';

export default function EmptyState({ title, description, action = null, icon: Icon = Inbox }) {
  return (
    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-10 text-center">
      <div className="w-12 h-12 rounded-full bg-[#FAF7F2] text-[#1B2A4A] flex items-center justify-center mx-auto mb-3 border border-slate-200">
        <Icon className="w-6 h-6 text-[#C9A227]" />
      </div>
      <h3 className="text-base sm:text-lg font-semibold text-[#1B2A4A]">{title}</h3>
      {description && <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
