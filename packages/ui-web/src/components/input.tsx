/**
 * Input component for Neo Studio web UI.
 *
 * Uses logical CSS properties (start/end) — never ml/pl.
 * RTL aware via dir="rtl" on parent <html>.
 * Validated with Zod at the boundary (L2 API).
 */
type InputProps = React.ComponentPropsWithRef<"input">;

export const Input = ({ type = "text", className = "", ...props }: InputProps) => {
  return (
    <input
      {...props}
      type={type}
      className={[
        "block w-full rounded-md border border-neon-300 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        className,
      ].join(" ")}
    />
  );
};
