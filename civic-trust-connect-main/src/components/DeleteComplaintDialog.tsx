import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface DeleteComplaintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  complaintId: string;
  complaintTitle: string;
}

const DeleteComplaintDialog = ({
  open,
  onOpenChange,
  onConfirm,
  complaintId,
  complaintTitle,
}: DeleteComplaintDialogProps) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Complaint</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>Are you sure you want to permanently delete this complaint?</p>
            <div className="bg-muted p-3 rounded-md mt-2">
              <p className="text-sm font-medium text-foreground mb-1">
                {complaintTitle}
              </p>
              <p className="text-xs text-muted-foreground font-mono">
                ID: {complaintId.slice(0, 8)}...
              </p>
            </div>
            <p className="text-destructive font-medium">
              This action cannot be undone. All associated history and data will be permanently removed.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Delete Permanently
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteComplaintDialog;
