import { CheckCircle2, Clock, AlertCircle, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export default function SyncStatusBadge({ status, error, onRetry, isRetrying }) {
  const config = {
    synced: {
      icon: CheckCircle2,
      label: "Synced to Local Lane",
      bgClass: "bg-green-500/20 border-green-500/50",
      textClass: "text-green-400",
    },
    pending: {
      icon: Clock,
      label: "Syncing...",
      bgClass: "bg-amber-500/20 border-amber-500/50",
      textClass: "text-amber-400",
    },
    failed: {
      icon: AlertCircle,
      label: "Sync Failed",
      bgClass: "bg-red-500/20 border-red-500/50",
      textClass: "text-red-400",
    },
    not_synced: {
      icon: Clock,
      label: "Not Synced",
      bgClass: "bg-slate-500/20 border-slate-500/50",
      textClass: "text-slate-400",
    },
  };

  const currentConfig = config[status] || config.not_synced;
  const Icon = currentConfig.icon;

  return (
    <TooltipProvider>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium",
                  currentConfig.bgClass,
                  currentConfig.textClass
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{currentConfig.label}</span>
              </div>
            </TooltipTrigger>
            {error && status === "failed" && (
              <TooltipContent className="bg-slate-800 border-slate-700 text-slate-200">
                <p className="text-xs">{error}</p>
              </TooltipContent>
            )}
          </Tooltip>

          {status === "failed" && onRetry && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onRetry}
              disabled={isRetrying}
              className="h-7 w-7 p-0 text-slate-400 hover:text-amber-500 hover:bg-slate-800"
            >
              {isRetrying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
        
        {error && status === "failed" && (
          <p className="text-xs text-red-400 max-w-xs">{error}</p>
        )}
      </div>
    </TooltipProvider>
  );
}