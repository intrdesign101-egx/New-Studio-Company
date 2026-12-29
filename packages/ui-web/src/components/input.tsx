/**
 * Input component for Neo Studio web UI.
 *
 * Uses logical CSS properties (start/end) — never ml/pl.
 * RTL aware via dir="rtl" on parent <html>.
 * Validated with Zod at the boundary (L2 API).
 */
type InputProps = {
  type?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

export const Input = ({ type = "text", placeholder, className = "", disabled }: InputProps) => {
  return (
    <input
      type={type}
      placeholder={placeholder}
      disabled={disabled}
      className={[
        "border-neon-300 focus-visible:ring-neon-500 block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        className,
      ].join(" ")}
    />
  );
};
