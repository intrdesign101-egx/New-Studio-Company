/**
 * Button component for Neo Studio web UI.
 *
 * Uses logical CSS properties (start/end) — never ml/pl.
 * RTL aware via dir="rtl" on parent <html>.
 * Design tokens from config-typescript; styled with Tailwind.
 */
type ButtonProps = React.ComponentPropsWithRef<"button"> & {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
};

export const Button = ({
  variant = "default",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) => {
  const variants: Record<string, string> = {
    default: "bg-neon-600 text-white hover:bg-neon-700",
    destructive: "bg-danger-500 text-white hover:bg-danger-600",
    outline: "border border-neon-600 text-neon-600 hover:bg-neon-50",
    secondary: "bg-neo-100 text-neo-800 hover:bg-neo-200",
    ghost: "text-neon-600 hover:bg-neon-50",
  };

  const sizes: Record<string, string> = {
    sm: "px-4 py-2 h-8 text-xs",
    md: "px-4 py-2.5 h-auto text-sm",
    lg: "px-6 py-3 h-10 text-lg",
  };

  return (
    <button
      {...props}
      type={type}
      className={[
        variants[variant],
        sizes[size],
        "inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        className,
      ].join(" ")}
    />
  );
};
