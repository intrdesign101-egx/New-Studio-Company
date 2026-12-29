/**
 * Button component for Neo Studio web UI.
 *
 * Uses logical CSS properties (start/end) — never ml/pl.
 * RTL aware via dir="rtl" on parent <html>.
 * Design tokens from config-typescript; styled with Tailwind.
 */
type ButtonProps = {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: (event: unknown) => void;
  disabled?: boolean;
  children?: React.ReactNode;
};

export const Button = ({
  variant = "default",
  size = "md",
  className = "",
  onClick,
  disabled,
  children,
}: ButtonProps) => {
  const variants: Record<string, string> = {
    default: "bg-neon-600 text-white hover:bg-neon-700",
    destructive: "bg-red-500 text-white hover:bg-red-600",
    outline: "border border-neon-600 text-neon-600 hover:bg-neon-50",
    secondary: "bg-neutral-100 text-neutral-800 hover:bg-neutral-200",
    ghost: "text-neon-600 hover:bg-neon-50",
  };

  const sizes: Record<string, string> = {
    sm: "px-4 py-2 h-8 text-xs",
    md: "px-4 py-2.5 h-auto text-sm",
    lg: "px-6 py-3 h-10 text-lg",
  };

  return (
    <button
      className={[
        variants[variant],
        sizes[size],
        "focus-visible:ring-neon-500 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        className,
      ].join(" ")}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};
