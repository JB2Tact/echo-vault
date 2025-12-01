import React, { useEffect, useCallback } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
}) => {
  const handleEscape = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleEscape]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-[95vw] max-h-[95vh]',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      <div
        className={`
          relative w-full ${sizeClasses[size]}
          bg-dark-900/95 backdrop-blur-xl
          border border-white/[0.08]
          rounded-2xl shadow-2xl
          animate-scale-in
          overflow-hidden
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gradient glow effect */}
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-glow-purple/10 rounded-full blur-3xl pointer-events-none" />
        
        {/* Header */}
        {title && (
          <div className="relative flex items-center justify-between px-6 py-5 border-b border-white/[0.06]">
            <h2 id="modal-title" className="text-lg font-semibold text-white tracking-tight">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] transition-all duration-200"
              aria-label="Close modal"
            >
              <X size={18} className="text-white/60" />
            </button>
          </div>
        )}

        {/* Close button if no title */}
        {!title && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] transition-all duration-200 z-10"
            aria-label="Close modal"
          >
            <X size={18} className="text-white/60" />
          </button>
        )}

        {/* Content */}
        <div className="relative overflow-y-auto max-h-[80vh]">
          {children}
        </div>
      </div>
    </div>
  );
};
