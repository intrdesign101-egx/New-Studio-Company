type SelectProps = Omit<React.ComponentPropsWithRef<"select">, "children"> & {
  options: ReadonlyArray<{ value: string; label: string }>;
};

export const Select = ({ options, className = "", ...props }: SelectProps) => (
  <select
    {...props}
    className={`block w-full rounded-neo border border-neo-300 bg-white px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-neon-500 ${className}`}
  >
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);
