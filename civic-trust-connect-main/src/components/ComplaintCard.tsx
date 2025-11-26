import { Link } from "react-router-dom";
import { Calendar, MapPin } from "lucide-react";
import StatusBadge, { ComplaintStatus } from "./StatusBadge";
import UrgencyBadge, { UrgencyLevel } from "./UrgencyBadge";
import { Card, CardContent } from "@/components/ui/card";

export interface Complaint {
  id: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  location: string;
  date: string;
  imageUrl?: string;
  category?: string;
  urgency_level?: UrgencyLevel;
  urgency_score?: number;
  urgency_reasoning?: string;
}

interface ComplaintCardProps {
  complaint: Complaint;
}

const ComplaintCard = ({ complaint }: ComplaintCardProps) => {
  return (
    <Link to={`/complaint/${complaint.id}`}>
      <Card className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer">
        {complaint.imageUrl && (
          <div className="h-48 overflow-hidden">
            <img
              src={complaint.imageUrl}
              alt={complaint.title}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            />
          </div>
        )}
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-3 gap-2">
            <h3 className="text-lg font-semibold text-foreground line-clamp-1 flex-1">
              {complaint.title}
            </h3>
            <div className="flex flex-col gap-1.5 items-end flex-shrink-0">
              <StatusBadge status={complaint.status} />
              {complaint.urgency_level && (
                <UrgencyBadge 
                  level={complaint.urgency_level}
                  score={complaint.urgency_score}
                  reasoning={complaint.urgency_reasoning}
                />
              )}
            </div>
          </div>

          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {complaint.description}
          </p>

          {complaint.category && (
            <span className="inline-block px-2 py-1 mb-3 text-xs font-medium rounded-md bg-muted text-muted-foreground">
              {complaint.category}
            </span>
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center space-x-1">
              <MapPin className="h-3 w-3" />
              <span>{complaint.location}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Calendar className="h-3 w-3" />
              <span>{complaint.date}</span>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-border">
            <span className="text-xs font-mono text-muted-foreground">
              ID: {complaint.id}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default ComplaintCard;
