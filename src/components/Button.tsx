import { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const baseClasses = 'font-bold border-4 border-b-8 active:border-b-4 active:translate-y-1 transition-all duration-75 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:border-b-8 disabled:active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 focus:ring-offset-stone-900';

  const variantClasses = {
    primary: 'bg-amber-600 border-amber-700 border-b-amber-900 hover:bg-amber-500 text-stone-900',
    secondary: 'bg-stone-600 border-stone-700 border-b-stone-900 hover:bg-stone-500 text-stone-100',
    danger: 'bg-red-600 border-red-700 border-b-red-900 hover:bg-red-500 text-stone-100',
    success: 'bg-emerald-600 border-emerald-700 border-b-emerald-900 hover:bg-emerald-500 text-stone-900',
  };

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-3 text-sm',
    lg: 'px-8 py-4 text-base',
  };

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`}
      style={{ fontFamily: "'Press Start 2P', monospace" }}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
