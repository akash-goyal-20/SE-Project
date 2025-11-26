import { cn } from "@/lib/utils";

export type ComplaintStatus = "pending" | "in-progress" | "resolved";

interface StatusBadgeProps {
  status: ComplaintStatus;
  className?: string;
}

const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const getStatusStyles = () => {
    switch (status) {
      case "pending":
        return "bg-warning-light text-warning-foreground border-warning";
      case "in-progress":
        return "bg-info-light text-info-foreground border-info";
      case "resolved":
        return "bg-success-light text-success-foreground border-success";
      default:
        return "";
    }
  };

  const getStatusText = () => {
    switch (status) {
      case "pending":
        return "Pending";
      case "in-progress":
        return "In Progress";
      case "resolved":
        return "Resolved";
      default:
        return status;
    }
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border transition-all duration-300",
        getStatusStyles(),
        className
      )}
    >
      {getStatusText()}
    </span>
  );
};

export default StatusBadge;
