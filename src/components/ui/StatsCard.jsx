import { cn } from "@/lib/utils";

export default function StatsCard({ title, value, icon: Icon, trend, className }) {
  return (
    <div
      className={cn(
        "bg-slate-900 border border-slate-800 rounded-xl p-6 transition-all hover:shadow-lg hover:border-slate-700",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-slate-100 mt-2">{value}</p>
          {trend && (
            <p className="text-amber-500 text-sm mt-2 flex items-center gap-1">
              {trend}
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-3 bg-amber-500/10 rounded-lg">
            <Icon className="h-6 w-6 text-amber-500" />
          </div>
        )}
      </div>
    </div>
  );
}