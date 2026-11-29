import { Plus, X } from 'lucide-react';
import { BUTTON_PALETTE } from '../data/defaultLayouts';
import type { RemoteMacro, RemoteWidgetItem } from '../types/remote';

interface PaletteModalProps {
  isOpen: boolean;
  macros: RemoteMacro[];
  onClose: () => void;
  onAddWidget: (template: Omit<RemoteWidgetItem, 'id'>) => void;
}

export function PaletteModal({ isOpen, macros, onClose, onAddWidget }: PaletteModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add Remote Button or Cluster"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-5 max-h-[80vh] flex flex-col gap-4 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-white/10">
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Add Control to Remote Layout
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close palette"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-2 gap-2 pr-1">
          {BUTTON_PALETTE.map((item, idx) => (
            <button
              key={`${item.label}-${idx}`}
              type="button"
              onClick={() => {
                onAddWidget(item);
                onClose();
              }}
              className="text-left p-3 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/60 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {item.label}
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {item.subLabel ?? `${item.span} column`}
                </div>
              </div>
              <Plus className="w-4 h-4 text-orange-500 shrink-0" />
            </button>
          ))}

          {macros.map((macro) => (
            <button
              key={macro.id}
              type="button"
              onClick={() => {
                onAddWidget({
                  type: 'button',
                  label: macro.name,
                  action: 'MacroTrigger',
                  macroId: macro.id,
                  iconName: 'Zap',
                  span: 2,
                  accent: 'primary',
                  subLabel: `Macro · ${macro.steps.length} steps`,
                });
                onClose();
              }}
              className="text-left p-3 rounded-xl border border-orange-500/30 bg-orange-500/5 hover:border-orange-500 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {macro.name}
                </div>
                <div className="text-[11px] text-orange-600 dark:text-orange-400 truncate">
                  Macro · {macro.steps.length} steps
                </div>
              </div>
              <Plus className="w-4 h-4 text-orange-500 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
