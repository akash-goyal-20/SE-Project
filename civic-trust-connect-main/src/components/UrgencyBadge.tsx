import { AlertCircle, AlertTriangle, Info, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export type UrgencyLevel = "low" | "medium" | "high" | "critical";

interface UrgencyBadgeProps {
  level: UrgencyLevel;
  score?: number;
  reasoning?: string;
  showScore?: boolean;
}

const urgencyConfig = {
  critical: {
    label: "Critical",
    icon: Zap,
    className: "bg-destructive/10 text-destructive border-destructive",
  },
  high: {
    label: "High",
    icon: AlertTriangle,
    className: "bg-warning/10 text-warning-foreground border-warning",
  },
  medium: {
    label: "Medium",
    icon: AlertCircle,
    className: "bg-info/10 text-info-foreground border-info",
  },
  low: {
    label: "Low",
    icon: Info,
    className: "bg-success/10 text-success-foreground border-success",
  },
};

const UrgencyBadge = ({ level, score, reasoning, showScore = false }: UrgencyBadgeProps) => {
  const config = urgencyConfig[level];
  const Icon = config.icon;

  const badge = (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all",
        config.className
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
      {showScore && score !== undefined && (
        <span className="ml-1 opacity-75">({score})</span>
      )}
    </span>
  );

  if (reasoning) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{badge}</TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="text-sm">{reasoning}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return badge;
};

export default UrgencyBadge;
