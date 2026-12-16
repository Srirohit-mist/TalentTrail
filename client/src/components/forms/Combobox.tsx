import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ComboboxProps {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

/**
 * Searchable dropdown that also accepts free text.
 *
 * The filter text is kept separate from the field value, so opening the list on
 * a field that already contains a role still shows every option (with the
 * current one highlighted) instead of an empty/one-item native datalist.
 */
export const Combobox: React.FC<ComboboxProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  className,
  inputClassName,
}) => {
  const reactId = useId();
  const inputId = `${reactId}-input`;
  const listId = `${reactId}-listbox`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const trimmedValue = value.trim();
  const query = filter.trim().toLowerCase();
  const filtered = query ? options.filter((option) => option.toLowerCase().includes(query)) : options;
  const selectedIndex = options.findIndex((option) => option.toLowerCase() === trimmedValue.toLowerCase());
  const isCustomValue = Boolean(trimmedValue) && selectedIndex === -1;

  const openList = () => {
    setFilter('');
    setOpen(true);
    // Highlight the current role, but never pretend the first row is pre-selected.
    setActiveIndex(selectedIndex);
  };

  const closeList = () => {
    setOpen(false);
    setFilter('');
  };

  const selectOption = (option: string) => {
    onChange(option);
    closeList();
  };

  // Close when clicking anywhere outside the field.
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) closeList();
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  // Keep the highlighted row visible inside the scrollable list.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    onChange(next);
    setFilter(next);
    setOpen(true);
    setActiveIndex(0);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      setActiveIndex((index) => Math.min(filtered.length - 1, index + 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (open && filtered[activeIndex]) selectOption(filtered[activeIndex]);
      else closeList();
      return;
    }
    if (event.key === 'Escape') {
      closeList();
      return;
    }
    if (event.key === 'Tab') closeList();
  };

  return (
    <div ref={rootRef} className={cn('relative space-y-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeIndex >= 0 ? `${reactId}-option-${activeIndex}` : undefined}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onClick={(event) => {
            if (!open) openList();
            // With a role already in the field, typing should replace it, not append.
            if (selectedIndex >= 0) event.currentTarget.select();
          }}
          className={cn('field-control w-full rounded-[14px] px-3.5 py-2.5 pr-10 text-sm', inputClassName)}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? 'Close role list' : 'Show role list'}
          onClick={() => (open ? closeList() : openList())}
          className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-[#1B1433] hover:bg-[#FFCB3D]/50"
        >
          <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
        </button>
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={label || 'Options'}
          ref={listRef}
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-[14px] border-2 border-[#1B1433] bg-[#FFFBF4] p-1.5 shadow-[4px_4px_0_#1B1433]"
        >
          {filtered.length === 0 && (
            <div className="px-3 py-2.5 text-xs text-[#6E6787]">
              No role matches “{trimmedValue}”. You can keep it as a custom role.
            </div>
          )}

          {filtered.map((option, index) => {
            const selected = option.toLowerCase() === trimmedValue.toLowerCase();
            return (
              <button
                key={option}
                id={`${reactId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={selected}
                data-active={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectOption(option)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-sm font-medium text-[#1B1433] transition-colors',
                  index === activeIndex ? 'bg-[#FFCB3D]' : 'hover:bg-[#FFE9A8]',
                  selected && 'font-bold'
                )}
              >
                <span className="truncate">{option}</span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}

          {query && isCustomValue && filtered.length === 0 && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={closeList}
              className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-[10px] border-t-2 border-dashed border-[#1B1433]/20 px-3 py-2 text-left text-xs font-semibold text-[#4B2BD6] hover:bg-[#FFE9A8]"
            >
              Use custom role “{trimmedValue}”
            </button>
          )}
        </div>
      )}
    </div>
  );
};
