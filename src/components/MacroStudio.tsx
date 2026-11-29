import { useState } from 'react';
import { ArrowDown, ArrowUp, Pin, Play, Plus, Trash2, Zap } from 'lucide-react';
import { BASE_ONN_COMMANDS } from '../data/onnCodes';
import type { MacroStep, RemoteActionKey, RemoteMacro, SmartTVDevice } from '../types/remote';

interface MacroStudioProps {
  macros: RemoteMacro[];
  activeDevice: SmartTVDevice;
  runningMacroId: string | null;
  runningStepIndex: number | null;
  onRunMacro: (macro: RemoteMacro) => void;
  onSaveMacro: (macro: RemoteMacro) => void;
  onDeleteMacro: (macroId: string) => void;
  onPinMacroToRemote: (macro: RemoteMacro) => void;
}

const QUICK_STEP_ACTIONS: RemoteActionKey[] = [
  'PowerOn',
  'PowerOff',
  'Power',
  'InputHDMI1',
  'InputHDMI2',
  'InputHDMI3',
  'InputTuner',
  'Home',
  'VolumeUp',
  'VolumeDown',
  'VolumeMute',
  'PictureMode',
  'ClosedCaptions',
  'AppNetflix',
  'AppYouTube',
  'AppPrime',
  'AppDisney',
  'AppHulu',
  'Play',
  'Select',
  'Back',
];

export function MacroStudio({
  macros,
  activeDevice,
  runningMacroId,
  runningStepIndex,
  onRunMacro,
  onSaveMacro,
  onDeleteMacro,
  onPinMacroToRemote,
}: MacroStudioProps) {
  const [editingMacroId, setEditingMacroId] = useState<string>(macros[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [pinnedFeedback, setPinnedFeedback] = useState<string | null>(null);

  const selectedMacro = macros.find((m) => m.id === editingMacroId) ?? macros[0] ?? null;

  const handleCreateMacro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: RemoteMacro = {
      id: `macro-${Date.now()}`,
      name: newName.trim(),
      description: newDesc.trim() || 'Custom multi-step Smart TV sequence.',
      steps: [
        { id: `step-${Date.now()}-1`, action: 'PowerOn', label: 'Power On', delayMs: 400 },
        { id: `step-${Date.now()}-2`, action: 'InputHDMI1', label: 'HDMI 1', delayMs: 350 },
      ],
    };
    onSaveMacro(created);
    setEditingMacroId(created.id);
    setNewName('');
    setNewDesc('');
  };

  const updateSelectedSteps = (nextSteps: MacroStep[]) => {
    if (!selectedMacro) return;
    onSaveMacro({ ...selectedMacro, steps: nextSteps });
  };

  const handleAddStep = (action: RemoteActionKey) => {
    if (!selectedMacro) return;
    const def = BASE_ONN_COMMANDS[action];
    const nextStep: MacroStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      label: def.label,
      delayMs: 350,
    };
    updateSelectedSteps([...selectedMacro.steps, nextStep]);
  };

  const handleMoveStep = (index: number, dir: 'up' | 'down') => {
    if (!selectedMacro) return;
    const target = dir === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= selectedMacro.steps.length) return;
    const copy = [...selectedMacro.steps];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    updateSelectedSteps(copy);
  };

  const handlePin = (macro: RemoteMacro) => {
    onPinMacroToRemote(macro);
    setPinnedFeedback(`Added "${macro.name}" button to your active Remote layout.`);
    setTimeout(() => setPinnedFeedback(null), 3200);
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Macro Automation System
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            Build ordered sequences of TV commands—powering on displays, switching HDMI inputs, adjusting volume, and launching apps—then pin any macro to your custom remote layout.
          </p>
        </div>

        <div className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
          Target: <span className="font-semibold text-zinc-900 dark:text-zinc-100">{activeDevice.name}</span>
        </div>
      </div>

      {pinnedFeedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {pinnedFeedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Saved Macros List + Create Form */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4 flex flex-col gap-3">
            <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Saved Automation Sequences
            </h2>

            <div className="flex flex-col gap-2">
              {macros.map((macro) => {
                const isSelected = selectedMacro?.id === macro.id;
                const isRunning = runningMacroId === macro.id;
                return (
                  <div
                    key={macro.id}
                    onClick={() => setEditingMacroId(macro.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-orange-500/60 bg-orange-500/5'
                        : 'border-zinc-200 dark:border-white/10 hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {macro.name}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                          {macro.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRunMacro(macro);
                        }}
                        disabled={runningMacroId !== null}
                        className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
                      >
                        <Play className="w-3 h-3" />
                        <span>{isRunning ? 'Running...' : 'Run'}</span>
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono tabular-nums">{macro.steps.length} steps</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePin(macro);
                          }}
                          className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-200 hover:text-orange-500 font-medium"
                        >
                          <Pin className="w-3 h-3" />
                          <span>Pin to Remote</span>
                        </button>
                        {macros.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteMacro(macro.id);
                            }}
                            aria-label={`Delete ${macro.name}`}
                            className="text-zinc-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Create New Macro */}
          <form
            onSubmit={handleCreateMacro}
            className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4 flex flex-col gap-3"
          >
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Create New Macro
            </h3>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Macro name (e.g. Sunday Sports)"
              required
              className="h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
            />
            <button
              type="submit"
              className="h-10 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              <span>Create Macro Sequence</span>
            </button>
          </form>
        </div>

        {/* Right: Step Sequence Editor */}
        {selectedMacro && (
          <section className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-5 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200 dark:border-white/10">
              <div className="min-w-0 flex-1">
                <input
                  type="text"
                  value={selectedMacro.name}
                  onChange={(e) => onSaveMacro({ ...selectedMacro, name: e.target.value })}
                  aria-label="Macro title"
                  className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100 bg-transparent border-b border-transparent focus:border-orange-500 focus:outline-none w-full"
                />
                <input
                  type="text"
                  value={selectedMacro.description}
                  onChange={(e) => onSaveMacro({ ...selectedMacro, description: e.target.value })}
                  aria-label="Macro description"
                  className="text-xs text-zinc-500 dark:text-zinc-400 bg-transparent border-b border-transparent focus:border-orange-500 focus:outline-none w-full mt-1"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePin(selectedMacro)}
                  className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-orange-500/50 inline-flex items-center gap-1.5"
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span>Add Custom Button</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRunMacro(selectedMacro)}
                  disabled={runningMacroId !== null || selectedMacro.steps.length === 0}
                  className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{runningMacroId === selectedMacro.id ? 'Executing...' : 'Test Sequence'}</span>
                </button>
              </div>
            </div>

            {/* Ordered Steps */}
            <div className="flex flex-col gap-2.5">
              {selectedMacro.steps.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-white/10 rounded-xl">
                  No steps yet. Add TV actions below to build this sequence.
                </div>
              ) : (
                selectedMacro.steps.map((step, idx) => {
                  const isActiveStep =
                    runningMacroId === selectedMacro.id && runningStepIndex === idx;
                  return (
                    <div
                      key={step.id}
                      className={`p-3 rounded-xl border flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                        isActiveStep
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-md bg-zinc-200 dark:bg-white/10 font-mono text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <select
                          value={step.action}
                          onChange={(e) => {
                            const act = e.target.value as RemoteActionKey;
                            const nextSteps = selectedMacro.steps.map((s) =>
                              s.id === step.id
                                ? { ...s, action: act, label: BASE_ONN_COMMANDS[act].label }
                                : s
                            );
                            updateSelectedSteps(nextSteps);
                          }}
                          className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] text-xs font-medium"
                        >
                          {(Object.keys(BASE_ONN_COMMANDS) as RemoteActionKey[])
                            .filter((k) => k !== 'MacroTrigger')
                            .map((k) => (
                              <option key={k} value={k}>
                                {BASE_ONN_COMMANDS[k].label} ({BASE_ONN_COMMANDS[k].ecpKey})
                              </option>
                            ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-[11px] text-zinc-500 dark:text-zinc-400">Wait</label>
                        <select
                          value={step.delayMs}
                          onChange={(e) => {
                            const nextSteps = selectedMacro.steps.map((s) =>
                              s.id === step.id ? { ...s, delayMs: Number(e.target.value) } : s
                            );
                            updateSelectedSteps(nextSteps);
                          }}
                          className="h-9 px-2 rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] font-mono text-xs tabular-nums"
                        >
                          {[150, 250, 350, 500, 750, 1000, 1500, 2500].map((ms) => (
                            <option key={ms} value={ms}>
                              {ms}ms
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleMoveStep(idx, 'up')}
                          disabled={idx === 0}
                          aria-label="Move step up"
                          className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStep(idx, 'down')}
                          disabled={idx === selectedMacro.steps.length - 1}
                          aria-label="Move step down"
                          className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedSteps(selectedMacro.steps.filter((s) => s.id !== step.id))
                          }
                          aria-label="Remove step"
                          className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-500 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Add Step Palette */}
            <div className="pt-4 border-t border-zinc-200 dark:border-white/10">
              <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2.5">
                Append Action Step
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_STEP_ACTIONS.map((act) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => handleAddStep(act)}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/60 text-xs font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-orange-500" />
                    <span>{BASE_ONN_COMMANDS[act].label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
