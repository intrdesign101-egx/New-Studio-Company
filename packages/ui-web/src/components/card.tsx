export const Card = ({ className = "", ...props }: React.ComponentPropsWithRef<"div">) => (
  <div
    {...props}
    className={`rounded-neo border border-neo-200 bg-white p-4 shadow-sm ${className}`}
  />
);
