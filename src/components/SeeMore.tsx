import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";

/**
 * Hides secondary sections behind one button so a phone screen shows the
 * essentials first. Content stays mounted, so nothing is lost when collapsed.
 */
export const SeeMore = ({
  children,
  label = "See more",
  hint,
}: {
  children: ReactNode;
  label?: string;
  hint?: string;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-6">
      <Button
        variant="outline"
        className="w-full rounded-full h-11 justify-between px-5"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flex flex-col items-start leading-tight">
          <span className="text-sm">{open ? "Show less" : label}</span>
          {hint && !open && <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </Button>
      <div className={open ? "space-y-6" : "hidden"}>{children}</div>
    </div>
  );
};
