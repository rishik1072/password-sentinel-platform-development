import { cn } from "@/lib/utils";
import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 text-sm text-[#F5F5F5] placeholder:text-[#6b6b6b] outline-none transition-colors focus:border-[#D4FF3F]/60",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 py-2 text-sm text-[#F5F5F5] placeholder:text-[#6b6b6b] outline-none transition-colors focus:border-[#D4FF3F]/60",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-xs font-medium text-[#BDBDBD]", className)} {...props} />;
}
