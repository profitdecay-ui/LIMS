import React from 'react';
import { cn } from '../../lib/utils';

interface ToastProps {
  title: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
  duration?: number;
  onClose?: () => void;
  className?: string;
  children?: React.ReactNode;
}

const Toast: React.FC<ToastProps> = ({
  title,
  description,
  variant = 'default',
  duration = 5000,
  onClose,
  className,
  children,
}) => {
  const [isVisible, setIsVisible] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const variantClasses = {
    default: 'bg-white border-gray-200 text-gray-900',
    success: 'bg-green-50 border-green-200 text-green-800',
    destructive: 'bg-red-50 border-red-200 text-red-800',
  };

  if (!isVisible) return null;

  return (
    <div
      className={cn(
        'fixed top-4 right-4 z-50 max-w-md rounded-md border p-4 shadow-md transition-all',
        variantClasses[variant],
        className
      )}
    >
      <div className="flex justify-between">
        <div>
          <h3 className="font-semibold">{title}</h3>
          {description && <p className="mt-1 text-sm opacity-90">{description}</p>}
        </div>
        {children}
        <button
          onClick={() => {
            setIsVisible(false);
            if (onClose) onClose();
          }}
          className="ml-4 h-5 w-5 rounded-full text-gray-400 hover:text-gray-900"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

// Toast components for Shadcn-like API
export const ToastTitle: React.FC<{children: React.ReactNode}> = ({children}) => (
  <h3 className="font-semibold">{children}</h3>
);

export const ToastDescription: React.FC<{children: React.ReactNode}> = ({children}) => (
  <p className="mt-1 text-sm opacity-90">{children}</p>
);

export const ToastClose: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = (props) => (
  <button
    {...props}
    className={cn("ml-4 h-5 w-5 rounded-full text-gray-400 hover:text-gray-900", props.className)}
  >
    ✕
  </button>
);

export const ToastProvider: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div className="toast-provider">{children}</div>
);

export const ToastViewport: React.FC = () => (
  <div className="toast-viewport fixed top-0 right-0 z-50 flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]" />
);

// Create a simple toast system
type ToastOptions = Omit<ToastProps, 'onClose'>;

let toastContainer: HTMLDivElement | null = null;

function getToastContainer(): HTMLDivElement {
  if (toastContainer) return toastContainer;
  
  toastContainer = document.createElement('div');
  toastContainer.className = 'toast-container';
  document.body.appendChild(toastContainer);
  return toastContainer;
}

export function toast(options: ToastOptions) {
  const container = getToastContainer();
  
  // Create a new div for the toast
  const toastElement = document.createElement('div');
  container.appendChild(toastElement);
  
  // Clean up when the toast is closed
  const handleClose = () => {
    if (toastElement.parentNode === container) {
      container.removeChild(toastElement);
    }
  };
  
  // Render the toast
  const toastComponent = (
    <Toast
      {...options}
      onClose={handleClose}
    />
  );
  
  // Use ReactDOM to render
  import('react-dom').then(ReactDOM => {
    ReactDOM.render(toastComponent, toastElement);
  });
}

export { Toast };
export default Toast;