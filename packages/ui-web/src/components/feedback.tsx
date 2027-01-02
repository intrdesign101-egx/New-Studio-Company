import { Button } from "./button.js";

export const Toast = ({ message, tone = "info" }: { message: string; tone?: "info" | "error" }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    className={`rounded-neo px-4 py-3 text-sm text-white ${tone === "error" ? "bg-danger-600" : "bg-neo-800"}`}
  >
    {message}
  </div>
);

export const EmptyState = ({ title, description }: { title: string; description?: string }) => (
  <div className="p-8 text-center">
    <p className="font-medium text-neo-700">{title}</p>
    {description === undefined ? null : <p className="text-sm text-neo-500">{description}</p>}
  </div>
);

export const ErrorState = ({
  title,
  retryLabel,
  onRetry,
}: {
  title: string;
  retryLabel: string;
  onRetry: () => void;
}) => (
  <div role="alert" className="p-8 text-center">
    <p className="mb-3 font-medium text-danger-600">{title}</p>
    <Button variant="outline" onClick={onRetry}>
      {retryLabel}
    </Button>
  </div>
);

export const Skeleton = ({ className = "h-4 w-full" }: { className?: string }) => (
  <div aria-hidden="true" className={`animate-pulse rounded-neo bg-neo-200 ${className}`} />
);
