
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AuditReasonDialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function AuditReasonDialog({
  isOpen,
  title,
  description = "Nhập lý do thay đổi (bắt buộc cho kiểm toán)",
  onClose,
  onConfirm
}: AuditReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState(false);

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setReason('');
      setError(false);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (!reason.trim()) {
      setError(true);
      return;
    }
    
    onConfirm(reason);
    handleClose();
  };

  const handleClose = () => {
    setReason('');
    setError(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason" className={error ? "text-destructive" : ""}>
              Lý do thay đổi {error && <span className="text-destructive">*</span>}
            </Label>
            <Input
              id="reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim()) setError(false);
              }}
              placeholder="Nhập lý do..."
              className={error ? "border-destructive" : ""}
              autoFocus
            />
            {error && (
              <p className="text-sm text-destructive mt-1">
                Vui lòng nhập lý do thay đổi
              </p>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Hủy
          </Button>
          <Button onClick={handleConfirm}>
            Xác nhận
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
