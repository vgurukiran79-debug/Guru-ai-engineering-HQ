import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {destructive && (
              <div className="p-2 rounded-lg bg-red-500/12 text-red-400 shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            )}
            <div className="space-y-2">
              <h2 id="confirm-title" className="forge-heading">
                {title}
              </h2>
              <p className="forge-body">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#748198] hover:text-[#F4F7FC] p-1.5 rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="forge-btn-secondary forge-btn-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={destructive ? 'forge-btn-danger forge-btn-sm' : 'forge-btn-primary forge-btn-sm'}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
