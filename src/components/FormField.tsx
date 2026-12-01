import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

// Large form fields shared by the request forms (urgent order, call me back).
export const fieldCls =
  "w-full rounded-xl border-2 bg-card px-4 text-lg outline-none focus:border-primary aria-[invalid=true]:border-destructive";

export function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-lg font-semibold">
        {label}{" "}
        <span className={required ? "text-destructive" : "font-normal text-muted-foreground"}>
          {required ? "(required)" : "(optional)"}
        </span>
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          className="flex items-start gap-2 text-lg font-semibold text-destructive"
        >
          <AlertCircle className="mt-1 h-5 w-5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
