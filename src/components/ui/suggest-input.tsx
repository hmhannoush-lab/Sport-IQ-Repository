import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

type SuggestInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "list"> & {
  value: string;
  onValueChange: (value: string) => void;
  /** Suggestions shown under the field. The user can still type anything. */
  options: string[];
  /** Shown when typing matches no suggestion. */
  emptyText?: string;
};

/**
 * A text field with themed suggestions that open directly under it.
 * Replaces the browser's native <datalist>, whose list can't be styled.
 * Typing filters the list; arrow keys move, Enter picks, Escape closes.
 */
export const SuggestInput = React.forwardRef<HTMLInputElement, SuggestInputProps>(
  ({ value, onValueChange, options, emptyText = "No matches — keep typing to use your own.", className, onFocus, onKeyDown, onBlur, ...props }, ref) => {
    const [open, setOpen] = React.useState(false);
    const [active, setActive] = React.useState(-1);
    const [filterOn, setFilterOn] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const listRef = React.useRef<HTMLDivElement | null>(null);
    const baseId = React.useId();
    const listId = `${baseId}-list`;

    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    // Filter only once the user types; opening on focus shows every option.
    const query = filterOn ? value.trim().toLowerCase() : "";
    const shown = React.useMemo(
      () => (query ? options.filter((o) => o.toLowerCase().includes(query)) : options),
      [options, query],
    );

    React.useEffect(() => {
      if (active >= shown.length) setActive(shown.length - 1);
    }, [shown.length, active]);

    React.useEffect(() => {
      if (!open || active < 0) return;
      const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
      el?.scrollIntoView({ block: "nearest" });
    }, [active, open]);

    const pick = (option: string) => {
      onValueChange(option);
      setOpen(false);
      setFilterOn(false);
      setActive(-1);
      inputRef.current?.focus();
    };

    const openList = () => {
      setOpen(true);
      setActive(Math.max(0, shown.indexOf(value)));
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!open) return openList();
        setActive((i) => Math.min(shown.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!open) return openList();
        setActive((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && open && active >= 0 && shown[active]) {
        e.preventDefault();
        pick(shown[active]);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === "Tab") {
        setOpen(false);
      }
    };

    return (
      <PopoverPrimitive.Root open={open && shown.length + (query ? 1 : 0) > 0} onOpenChange={setOpen}>
        <PopoverPrimitive.Anchor asChild>
          <div className="relative w-full">
            <Input
              ref={inputRef}
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={open && active >= 0 ? `${baseId}-opt-${active}` : undefined}
              autoComplete="off"
              value={value}
              onChange={(e) => {
                onValueChange(e.target.value);
                setFilterOn(true);
                setOpen(true);
                setActive(0);
              }}
              onFocus={(e) => {
                onFocus?.(e);
                setFilterOn(false);
                openList();
              }}
              onBlur={onBlur}
              onKeyDown={handleKeyDown}
              className={cn("pr-9", className)}
              {...props}
            />
            <button
              type="button"
              tabIndex={-1}
              aria-label={open ? "Hide suggestions" : "Show suggestions"}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (open) setOpen(false);
                else {
                  setFilterOn(false);
                  openList();
                  inputRef.current?.focus();
                }
              }}
              className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground hover:text-primary transition-colors"
            >
              <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
            </button>
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            side="bottom"
            align="start"
            sideOffset={6}
            avoidCollisions={false}
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onInteractOutside={(e) => {
              // Clicking the field itself shouldn't close the list.
              if (inputRef.current?.parentElement?.contains(e.target as Node)) e.preventDefault();
            }}
            className="z-50 w-[var(--radix-popper-anchor-width)] min-w-[12rem] overflow-hidden rounded-xl border border-border/60 bg-popover text-popover-foreground shadow-card data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2"
          >
            <div ref={listRef} id={listId} role="listbox" className="max-h-64 overflow-y-auto overscroll-contain p-1">
              {shown.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">{emptyText}</p>
              ) : (
                shown.map((option, i) => {
                  const selected = option === value;
                  return (
                    <div
                      key={option}
                      id={`${baseId}-opt-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={selected}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => pick(option)}
                      className={cn(
                        "flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                        i === active ? "bg-primary/10 text-primary" : "text-foreground",
                        selected && "font-medium",
                      )}
                    >
                      <span className="truncate">{option}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                    </div>
                  );
                })
              )}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  },
);
SuggestInput.displayName = "SuggestInput";
