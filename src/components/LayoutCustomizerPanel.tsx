import { useState } from 'react';
import { Check, Copy, Palette, Plus, RotateCcw, SlidersHorizontal, Sun, Moon } from 'lucide-react';
import {
  CHASSIS_ACCENT_PRESETS,
  CHASSIS_BACKGROUND_THEMES,
  resolveChassisAccent,
} from '../data/chassisThemes';
import { BASE_ONN_COMMANDS } from '../data/onnCodes';
import { BUTTON_PALETTE } from '../data/defaultLayouts';
import type {
  ButtonAccent,
  ChassisBackgroundTheme,
  CommandLogEntry,
  OnnCodeBank,
  RemoteActionKey,
  RemoteLayoutProfile,
  RemoteMacro,
  RemoteWidgetItem,
  SmartTVDevice,
} from '../types/remote';
import type { RemoteViewMode } from './RemoteChassis';

interface LayoutCustomizerPanelProps {
  layouts: RemoteLayoutProfile[];
  activeLayout: RemoteLayoutProfile;
  activeDevice: SmartTVDevice;
  activeCodeBank: OnnCodeBank;
  macros: RemoteMacro[];
  mode: RemoteViewMode;
  selectedWidgetId: string | null;
  logs: CommandLogEntry[];
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectLayout: (layoutId: string) => void;
  onDuplicateLayout: () => void;
  onResetLayout: () => void;
  onRenameLayout: (name: string) => void;
  onUpdateLayoutAppearance: (patch: {
    chassisTheme?: ChassisBackgroundTheme;
    chassisAccent?: string;
  }) => void;
  onAddWidget: (template: Omit<RemoteWidgetItem, 'id'>) => void;
  onUpdateWidget: (widgetId: string, patch: Partial<RemoteWidgetItem>) => void;
  onTriggerMacro: (macro: RemoteMacro) => void;
  onToggleEditMode: () => void;
}

export function LayoutCustomizerPanel({
  layouts,
  activeLayout,
  activeDevice,
  activeCodeBank,
  macros,
  mode,
  selectedWidgetId,
  logs,
  isDark,
  onToggleTheme,
  onSelectLayout,
  onDuplicateLayout,
  onResetLayout,
  onRenameLayout,
  onUpdateLayoutAppearance,
  onAddWidget,
  onUpdateWidget,
  onTriggerMacro,
  onToggleEditMode,
}: LayoutCustomizerPanelProps) {
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'clusters' | 'keys'>('all');
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(activeLayout.name);

  const selectedWidget = activeLayout.widgets.find((w) => w.id === selectedWidgetId) ?? null;
  const activeChassisTheme = activeLayout.chassisTheme ?? 'studio';
  const resolvedAccent = resolveChassisAccent(activeLayout.chassisAccent);

  const filteredPalette = BUTTON_PALETTE.filter((item) => {
    if (paletteFilter === 'clusters') return item.type !== 'button';
    if (paletteFilter === 'keys') return item.type === 'button';
    return true;
  });

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftName.trim()) {
      onRenameLayout(draftName.trim());
    }
    setEditingName(false);
  };

  return (
    <aside className="flex flex-col gap-6">
      {/* Studio Controls & Layout Profiles */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              Button Layout Studio
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleEditMode}
              className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'customize'
                  ? 'bg-orange-500 text-white'
                  : 'border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10'
              }`}
            >
              {mode === 'customize' ? 'Done Editing' : 'Customize'}
            </button>
          </div>
        </div>

        {/* Profile Selector */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {layouts.map((prof) => {
            const active = prof.id === activeLayout.id;
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => {
                  onSelectLayout(prof.id);
                  setDraftName(prof.name);
                  setEditingName(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {prof.name}
              </button>
            );
          })}
        </div>

        {/* Profile Actions */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-white/5 text-xs">
          {editingName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-1.5 flex-1">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="flex-1 min-w-0 h-8 px-2 rounded-md border border-zinc-300 dark:border-white/15 bg-zinc-50 dark:bg-[#0B0D10] text-xs"
              />
              <button type="submit" className="px-2.5 h-8 rounded-md bg-orange-500 text-white font-semibold">
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraftName(activeLayout.name);
                setEditingName(true);
              }}
              className="text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 truncate text-left"
            >
              Rename "{activeLayout.name}"
            </button>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDuplicateLayout}
              className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 hover:text-orange-500 font-medium"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Clone</span>
            </button>
            <button
              type="button"
              onClick={onResetLayout}
              className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 hover:text-orange-500 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </section>

      {/* Remote Chassis Color Palette & Background Theme Picker */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Palette className="w-4 h-4 text-orange-500 shrink-0" />
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              Chassis Palette
            </h3>
          </div>
          {(activeChassisTheme !== 'studio' || resolvedAccent.hex.toLowerCase() !== '#f97316') && (
            <button
              type="button"
              onClick={() =>
                onUpdateLayoutAppearance({ chassisTheme: 'studio', chassisAccent: 'orange' })
              }
              className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-orange-500 whitespace-nowrap"
            >
              Reset Colors
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3.5">
          {/* Accent Color Swatches + Custom Color Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Accent Color
              </span>
              <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400 uppercase">
                {resolvedAccent.hex}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {CHASSIS_ACCENT_PRESETS.map((preset) => {
                const isSelected = resolvedAccent.hex.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-label={`Set chassis accent to ${preset.label}`}
                    aria-pressed={isSelected}
                    title={preset.label}
                    onClick={() => onUpdateLayoutAppearance({ chassisAccent: preset.id })}
                    style={{ backgroundColor: preset.hex }}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#13161B] ring-zinc-900 dark:ring-white border-white/40'
                        : 'border-black/15 dark:border-white/15'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white drop-shadow-sm" />}
                  </button>
                );
              })}

              <label
                title="Choose custom accent hex color"
                className="relative w-8 h-8 rounded-lg border border-dashed border-zinc-300 dark:border-white/25 hover:border-orange-500 flex items-center justify-center cursor-pointer overflow-hidden"
              >
                <span className="sr-only">Custom accent color picker</span>
                <input
                  type="color"
                  aria-label="Custom chassis accent color"
                  value={resolvedAccent.hex}
                  onChange={(e) => onUpdateLayoutAppearance({ chassisAccent: e.target.value })}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Plus className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-300 pointer-events-none" />
              </label>
            </div>
          </div>

          {/* Chassis Background Theme Selector */}
          <div>
            <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              Chassis Finish
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {CHASSIS_BACKGROUND_THEMES.map((themeOption) => {
                const isSelected = activeChassisTheme === themeOption.id;
                return (
                  <button
                    key={themeOption.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onUpdateLayoutAppearance({ chassisTheme: themeOption.id })}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-orange-500 bg-orange-500/10 text-zinc-900 dark:text-white'
                        : 'border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        background: themeOption.swatchBg,
                        borderColor: themeOption.swatchBorder,
                      }}
                      className="w-3.5 h-3.5 rounded-full border shrink-0"
                    />
                    <span className="truncate">{themeOption.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Selected Widget Inspector (when in Customize mode & widget selected) */}
      {mode === 'customize' && selectedWidget && (
        <section className="rounded-2xl border border-orange-500/35 bg-white dark:bg-[#13161B] p-4">
          <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
            Edit Selected Block
          </h3>
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Button Label
              </label>
              <input
                type="text"
                value={selectedWidget.label}
                onChange={(e) => onUpdateWidget(selectedWidget.id, { label: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Column Width (4-col grid)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {([1, 2, 3, 4] as const).map((spanVal) => (
                  <button
                    key={spanVal}
                    type="button"
                    onClick={() => onUpdateWidget(selectedWidget.id, { span: spanVal })}
                    className={`h-8 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                      selectedWidget.span === spanVal
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {spanVal}x
                  </button>
                ))}
              </div>
            </div>

            {selectedWidget.type === 'button' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Mapped TV Command
                  </label>
                  <select
                    value={selectedWidget.action ?? 'Home'}
                    onChange={(e) =>
                      onUpdateWidget(selectedWidget.id, {
                        action: e.target.value as RemoteActionKey,
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs font-medium"
                  >
                    {(Object.keys(BASE_ONN_COMMANDS) as RemoteActionKey[]).map((key) => (
                      <option key={key} value={key}>
                        {BASE_ONN_COMMANDS[key].label} ({BASE_ONN_COMMANDS[key].ecpKey})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Keycap Finish
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['default', 'primary', 'danger', 'muted'] as ButtonAccent[]).map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => onUpdateWidget(selectedWidget.id, { accent: acc })}
                        className={`h-8 rounded-lg text-xs font-medium capitalize border transition-colors ${
                          (selectedWidget.accent ?? 'default') === acc
                            ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                            : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {acc}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Button Palette (Always visible in Edit mode, or Macros + Telemetry in Keys mode) */}
      {mode === 'customize' ? (
        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Add Controls
            </h3>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-100 dark:bg-[#0B0D10]">
              {(['all', 'clusters', 'keys'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPaletteFilter(f)}
                  className={`px-2 py-1 text-xs rounded-md capitalize font-medium ${
                    paletteFilter === f
                      ? 'bg-white dark:bg-[#1E232B] text-zinc-900 dark:text-white'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {filteredPalette.map((item, index) => (
              <button
                key={`${item.label}-${index}`}
                type="button"
                onClick={() => onAddWidget(item)}
                className="text-left p-2.5 rounded-xl border border-zinc-200 dark:border-white/10 hover:border-orange-500/60 bg-zinc-50 dark:bg-[#0E1116] transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {item.subLabel ?? `${item.span} col`}
                  </div>
                </div>
                <Plus className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              </button>
            ))}

            {/* Macro shortcuts to pin */}
            {macros.map((macro) => (
              <button
                key={macro.id}
                type="button"
                onClick={() =>
                  onAddWidget({
                    type: 'button',
                    label: macro.name,
                    action: 'MacroTrigger',
                    macroId: macro.id,
                    iconName: 'Zap',
                    span: 2,
                    accent: 'primary',
                    subLabel: `${macro.steps.length} steps`,
                  })
                }
                className="text-left p-2.5 rounded-xl border border-orange-500/25 hover:border-orange-500 bg-orange-500/5 transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {macro.name}
                  </div>
                  <div className="text-[11px] text-orange-600 dark:text-orange-400 truncate">
                    Macro · {macro.steps.length} steps
                  </div>
                </div>
                <Plus className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* One-Tap Macros */}
          <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Quick Scenes & Macros
            </h3>
            <div className="flex flex-col gap-2">
              {macros.map((macro) => (
                <button
                  key={macro.id}
                  type="button"
                  onClick={() => onTriggerMacro(macro)}
                  className="w-full text-left px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {macro.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {macro.steps.map((s) => s.label).join(' → ')}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                    Run
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Wi-Fi & Onn Command Log */}
          <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Signal History
              </h3>
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                {activeDevice.protocol} · {activeCodeBank.fourDigitCodes[0]}
              </span>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 py-4 text-center">
                Press any remote key to transmit a Wi-Fi or Onn IR-bridge command.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-zinc-100 dark:divide-white/5 max-h-56 overflow-y-auto">
                {logs.slice(0, 8).map((entry) => (
                  <div key={entry.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {entry.actionLabel}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {entry.codePayload}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
                        {entry.timestamp}
                      </div>
                      <div
                        className={`text-[11px] font-medium ${
                          entry.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
                        }`}
                      >
                        {entry.transport === 'wifi-lan' ? (entry.ok ? 'Wi-Fi OK' : 'Local Timeout') : 'Synced'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </aside>
  );
}
