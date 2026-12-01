import { useRef } from 'react';

export interface AccountTab<T extends string> {
  id: T;
  label: string;
}

interface AccountTabsProps<T extends string> {
  tabs: AccountTab<T>[];
  active: T;
  onChange: (id: T) => void;
  /** Prefijo para los ids (tab-{prefix}-{id} / panel-{prefix}-{id}). */
  prefix: string;
  label: string;
}

/**
 * Pestañas del prototipo (`.tabs`): texto con subrayado burgundy en la activa.
 * Accesibles: tablist + flechas izquierda/derecha.
 */
export default function AccountTabs<T extends string>({ tabs, active, onChange, prefix, label }: AccountTabsProps<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = tabs[(index + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    onChange(next.id);
    refs.current[next.id]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="my-[26px] flex gap-7 overflow-x-auto border-b border-line">
      {tabs.map((tab, i) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => { refs.current[tab.id] = el; }}
            type="button"
            role="tab"
            id={`tab-${prefix}-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${prefix}-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`-mb-px whitespace-nowrap border-0 border-b-2 bg-transparent pb-3 font-body text-[15px] transition-colors ${
              selected ? 'border-accent text-ink' : 'border-transparent text-text-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
