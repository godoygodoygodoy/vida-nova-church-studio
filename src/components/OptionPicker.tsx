import { Children, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from "react";

export type PickerOption = { value: string; label: ReactNode; detail?: string; disabled?: boolean };

export function StudioSelect({ label, value, children, onChange }: {
  label: string; value: string | number; children: ReactNode; onChange: (value: string) => void;
}) {
  const options = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>(child) || child.type !== "option") return [];
    const { value, children, disabled } = child.props;
    return [{ value: String(value ?? children ?? ""), label: children, disabled }];
  });
  return <OptionPicker label={label} value={String(value)} options={options} onChange={onChange} />;
}

export function OptionPicker({ label, value, options, onChange }: {
  label: string; value: string; options: PickerOption[]; onChange: (value: string) => void;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selected = Math.max(0, options.findIndex((option) => option.value === value));
  useEffect(() => {
    if (!open) return;
    const target = list.current?.querySelector<HTMLElement>("[aria-selected=true]:not(:disabled)") ??
      list.current?.querySelector<HTMLElement>("[role=option]:not(:disabled)");
    target?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function close() { setOpen(false); button.current?.focus(); }
  return <div className="vncs-picker" ref={root} data-option-count={options.length} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <span id={id + "-label"}>{label}</span>
    <button ref={button} type="button" aria-haspopup="listbox" aria-expanded={open}
      aria-labelledby={id + "-label " + id + "-value"} aria-controls={open ? id : undefined}
      onClick={() => setOpen(!open)} onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); }
      }}>
      <span id={id + "-value"}>{options[selected]?.label ?? "Selecione"}</span><span aria-hidden="true">⌄</span>
    </button>
    {open && <div ref={list} id={id} role="listbox" aria-labelledby={id + "-label"} onKeyDown={(event) => {
      const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[role=option]:not(:disabled)"));
      const current = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 :
          (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
      }
    }}>
      {options.map((option) => <button key={option.value} role="option" tabIndex={-1}
        data-value={option.value} disabled={option.disabled} aria-selected={option.value === value}
        type="button" onClick={() => { onChange(option.value); close(); }}>
        <span>{option.label}{option.detail && <small>{option.detail}</small>}</span>
        {option.value === value && <span aria-hidden="true">✓</span>}
      </button>)}
    </div>}
  </div>;
}
