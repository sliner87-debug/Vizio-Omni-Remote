import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Asterisk,
  Captions,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Copy,
  CornerDownLeft,
  Download,
  FastForward,
  Gamepad2,
  Grid2x2,
  Hash,
  Home,
  Monitor,
  Moon,
  Palette,
  Pause,
  Play,
  Plus,
  Power,
  Rewind,
  RotateCcw,
  Search,
  Sliders,
  SlidersHorizontal,
  Speaker,
  Trash2,
  Tv,
  Upload,
  Volume1,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CHASSIS_ACCENT_PRESETS,
  CHASSIS_BACKGROUND_THEMES,
  getChassisThemeSpec,
  resolveChassisAccent,
} from '../data/chassisThemes';
import { StreamSearchBox } from './StreamSearchBox';
import {
  CUSTOM_BUTTON_CATALOG,
  CUSTOM_ICON_OPTIONS,
  PRESET_CUSTOM_BOARDS,
} from '../data/customRemotePresets';
import { BASE_ONN_COMMANDS } from '../data/onnCodes';
import type {
  ChassisBackgroundTheme,
  CustomButtonDisplay,
  CustomButtonFinish,
  CustomButtonShape,
  CustomButtonSizeScale,
  CustomChassisShape,
  CustomGridGap,
  CustomKeycapDepth,
  CustomRemoteBoard,
  CustomRemoteButton,
  OnnCodeBank,
  RemoteActionKey,
  RemoteMacro,
  SmartTVDevice,
} from '../types/remote';

interface CustomUniversalRemoteProps {
  boards: CustomRemoteBoard[];
  activeBoard: CustomRemoteBoard;
  devices: SmartTVDevice[];
  activeDevice: SmartTVDevice;
  activeCodeBank: OnnCodeBank;
  macros: RemoteMacro[];
  isTransmitting: boolean;
  onSelectDevice: (deviceId: string) => void;
  onSelectBoard: (boardId: string) => void;
  onCreateBlankBoard: () => void;
  onDuplicateBoard: () => void;
  onResetBoard: () => void;
  onDeleteBoard: (boardId: string) => void;
  onImportBoard: (board: CustomRemoteBoard) => void;
  onUpdateBoard: (boardId: string, patch: Partial<CustomRemoteBoard>) => void;
  onDispatchAction: (action: RemoteActionKey, customLabel?: string, macroId?: string) => void;
  onSearchStream: (query: string, streamAction: RemoteActionKey) => void;
  onSendText: (text: string) => void;
}

function renderCustomIcon(name?: string, className = 'w-4 h-4') {
  switch (name) {
    case 'Power':
      return <Power className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'ArrowUp':
      return <ArrowUp className={className} />;
    case 'ArrowDown':
      return <ArrowDown className={className} />;
    case 'ArrowLeft':
      return <ArrowLeft className={className} />;
    case 'ArrowRight':
      return <ArrowRight className={className} />;
    case 'CircleDot':
      return <CircleDot className={className} />;
    case 'CornerDownLeft':
      return <CornerDownLeft className={className} />;
    case 'Volume2':
      return <Volume2 className={className} />;
    case 'Volume1':
      return <Volume1 className={className} />;
    case 'VolumeX':
      return <VolumeX className={className} />;
    case 'ChevronUp':
      return <ChevronUp className={className} />;
    case 'ChevronDown':
      return <ChevronDown className={className} />;
    case 'Play':
      return <Play className={className} />;
    case 'Pause':
      return <Pause className={className} />;
    case 'Rewind':
      return <Rewind className={className} />;
    case 'FastForward':
      return <FastForward className={className} />;
    case 'RotateCcw':
      return <RotateCcw className={className} />;
    case 'Tv':
      return <Tv className={className} />;
    case 'Monitor':
      return <Monitor className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Sliders':
      return <Sliders className={className} />;
    case 'Speaker':
      return <Speaker className={className} />;
    case 'Captions':
      return <Captions className={className} />;
    case 'Moon':
      return <Moon className={className} />;
    case 'Search':
      return <Search className={className} />;
    case 'Asterisk':
      return <Asterisk className={className} />;
    case 'Hash':
      return <Hash className={className} />;
    case 'Zap':
    default:
      return <Zap className={className} />;
  }
}

function getContrastForHex(hex: string): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex.trim()) ? hex.trim() : '#3F3F46';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.6 ? '#09090B' : '#FFFFFF';
}

const SHAPE_OPTIONS: Array<{ id: CustomButtonShape; label: string }> = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'pill', label: 'Pill' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
  { id: 'soft', label: 'Soft' },
  { id: 'chamfer', label: 'Chamfer' },
];

const FINISH_OPTIONS: Array<{ id: CustomButtonFinish; label: string; swatch: string }> = [
  { id: 'default', label: 'Surface', swatch: '#52525B' },
  { id: 'primary', label: 'Accent', swatch: '#F97316' },
  { id: 'danger', label: 'Crimson', swatch: '#EF4444' },
  { id: 'muted', label: 'Muted', swatch: '#71717A' },
  { id: 'emerald', label: 'Emerald', swatch: '#10B981' },
  { id: 'amber', label: 'Amber', swatch: '#F59E0B' },
  { id: 'cobalt', label: 'Cobalt', swatch: '#3B82F6' },
  { id: 'dark-glass', label: 'Stealth', swatch: '#18181B' },
];

const CATALOG_CATEGORIES: Array<{
  id: 'all' | 'power' | 'nav' | 'audio' | 'media' | 'input' | 'numpad' | 'apps' | 'macros';
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'nav', label: 'Nav' },
  { id: 'audio', label: 'Audio' },
  { id: 'input', label: 'Inputs' },
  { id: 'media', label: 'Media' },
  { id: 'power', label: 'Power' },
  { id: 'numpad', label: '0–9' },
  { id: 'apps', label: 'Apps' },
  { id: 'macros', label: 'Macros' },
];

export function CustomUniversalRemote({
  boards,
  activeBoard,
  devices,
  activeDevice,
  activeCodeBank,
  macros,
  isTransmitting,
  onSelectDevice,
  onSelectBoard,
  onCreateBlankBoard,
  onDuplicateBoard,
  onResetBoard,
  onDeleteBoard,
  onImportBoard,
  onUpdateBoard,
  onDispatchAction,
  onSearchStream,
  onSendText,
}: CustomUniversalRemoteProps) {
  const [mode, setMode] = useState<'use' | 'customize'>('customize');
  const [selectedButtonId, setSelectedButtonId] = useState<string | null>(
    activeBoard.buttons[0]?.id ?? null
  );
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [editingBoardName, setEditingBoardName] = useState(false);
  const [draftBoardName, setDraftBoardName] = useState(activeBoard.name);
  const [rightPanelTab, setRightPanelTab] = useState<'inspector' | 'catalog'>('inspector');
  const [catalogCategory, setCatalogCategory] =
    useState<(typeof CATALOG_CATEGORIES)[number]['id']>('all');
  const [catalogQuery, setCatalogQuery] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedButton =
    activeBoard.buttons.find((b) => b.id === selectedButtonId) ?? null;
  const swapSourceButton =
    activeBoard.buttons.find((b) => b.id === swapSourceId) ?? null;

  const themeSpec = getChassisThemeSpec(activeBoard.chassisTheme);
  const accentSpec = resolveChassisAccent(activeBoard.chassisAccent);
  const isPresetMatch = PRESET_CUSTOM_BOARDS.some((p) => p.id === activeBoard.id);

  // Sync selection when switching boards
  useEffect(() => {
    setDraftBoardName(activeBoard.name);
    setEditingBoardName(false);
    setSwapSourceId(null);
    if (!activeBoard.buttons.some((b) => b.id === selectedButtonId)) {
      setSelectedButtonId(activeBoard.buttons[0]?.id ?? null);
    }
  }, [activeBoard.id, activeBoard.name, activeBoard.buttons, selectedButtonId]);

  // Keyboard shortcuts in Use mode
  useEffect(() => {
    if (mode !== 'use') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          onDispatchAction('Up');
          break;
        case 'ArrowDown':
          e.preventDefault();
          onDispatchAction('Down');
          break;
        case 'ArrowLeft':
          e.preventDefault();
          onDispatchAction('Left');
          break;
        case 'ArrowRight':
          e.preventDefault();
          onDispatchAction('Right');
          break;
        case 'Enter':
          e.preventDefault();
          onDispatchAction('Select');
          break;
        case 'Backspace':
        case 'Escape':
          e.preventDefault();
          onDispatchAction('Back');
          break;
        case 'm':
        case 'M':
          onDispatchAction('VolumeMute');
          break;
        case '+':
        case '=':
          onDispatchAction('VolumeUp');
          break;
        case '-':
          onDispatchAction('VolumeDown');
          break;
        case ' ':
          e.preventDefault();
          onDispatchAction('Play');
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onDispatchAction]);

  const swapButtonsById = (idA: string, idB: string) => {
    if (idA === idB) return;
    const idxA = activeBoard.buttons.findIndex((b) => b.id === idA);
    const idxB = activeBoard.buttons.findIndex((b) => b.id === idB);
    if (idxA === -1 || idxB === -1) return;
    const next = [...activeBoard.buttons];
    const temp = next[idxA];
    next[idxA] = next[idxB];
    next[idxB] = temp;
    onUpdateBoard(activeBoard.id, { buttons: next });
  };

  const nudgeButton = (buttonId: string, delta: -1 | 1) => {
    const idx = activeBoard.buttons.findIndex((b) => b.id === buttonId);
    if (idx === -1) return;
    const target = idx + delta;
    if (target < 0 || target >= activeBoard.buttons.length) return;
    const next = [...activeBoard.buttons];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onUpdateBoard(activeBoard.id, { buttons: next });
  };

  const updateButton = (buttonId: string, patch: Partial<CustomRemoteButton>) => {
    onUpdateBoard(activeBoard.id, {
      buttons: activeBoard.buttons.map((b) => (b.id === buttonId ? { ...b, ...patch } : b)),
    });
  };

  const addButtonFromTemplate = (
    template: Omit<CustomRemoteButton, 'id'>
  ) => {
    const created: CustomRemoteButton = {
      ...template,
      colSpan: Math.min(template.colSpan, activeBoard.columns) as 1 | 2 | 3 | 4,
      id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    onUpdateBoard(activeBoard.id, {
      buttons: [...activeBoard.buttons, created],
    });
    setSelectedButtonId(created.id);
    setRightPanelTab('inspector');
  };

  const duplicateButton = (btn: CustomRemoteButton) => {
    const idx = activeBoard.buttons.findIndex((b) => b.id === btn.id);
    const copy: CustomRemoteButton = {
      ...btn,
      id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${btn.label}`,
    };
    const next = [...activeBoard.buttons];
    next.splice(idx + 1, 0, copy);
    onUpdateBoard(activeBoard.id, { buttons: next });
    setSelectedButtonId(copy.id);
  };

  const deleteButton = (buttonId: string) => {
    const next = activeBoard.buttons.filter((b) => b.id !== buttonId);
    onUpdateBoard(activeBoard.id, { buttons: next });
    if (swapSourceId === buttonId) setSwapSourceId(null);
    if (selectedButtonId === buttonId) {
      setSelectedButtonId(next[0]?.id ?? null);
    }
  };

  const handleSaveBoardName = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftBoardName.trim()) {
      onUpdateBoard(activeBoard.id, { name: draftBoardName.trim() });
    }
    setEditingBoardName(false);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeBoard, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBoard.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-remote.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<CustomRemoteBoard>;
      if (!parsed || !Array.isArray(parsed.buttons) || typeof parsed.name !== 'string') {
        setImportFeedback('Invalid remote JSON format.');
        return;
      }
      const imported: CustomRemoteBoard = {
        id: `custom-board-${Date.now()}`,
        name: `${parsed.name} (Imported)`,
        description: parsed.description ?? 'Imported custom remote layout',
        isPreset: false,
        columns:
          parsed.columns === 3 || parsed.columns === 4 || parsed.columns === 5 || parsed.columns === 6
            ? parsed.columns
            : 4,
        chassisTheme: parsed.chassisTheme ?? 'obsidian',
        chassisAccent: parsed.chassisAccent ?? 'orange',
        chassisShape: parsed.chassisShape ?? 'rounded',
        gridGap: parsed.gridGap ?? 'normal',
        keycapDepth: parsed.keycapDepth ?? 'tactile',
        buttons: parsed.buttons,
      };
      onImportBoard(imported);
      setImportFeedback(`Imported "${imported.name}"`);
    } catch {
      setImportFeedback('Could not parse JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  const chassisCssVars = {
    '--chassis-accent': accentSpec.hex,
    '--chassis-accent-text': accentSpec.contrastText,
    '--chassis-accent-soft': accentSpec.softBg,
    '--chassis-accent-border': accentSpec.softBorder,
  } as React.CSSProperties;

  const gridColumnsClass =
    activeBoard.columns === 3
      ? 'grid-cols-3'
      : activeBoard.columns === 5
      ? 'grid-cols-5'
      : activeBoard.columns === 6
      ? 'grid-cols-6'
      : 'grid-cols-4';

  const gridGapClass =
    activeBoard.gridGap === 'tight'
      ? 'gap-1.5'
      : activeBoard.gridGap === 'wide'
      ? 'gap-3.5'
      : 'gap-2.5';

  const chassisRadiusClass =
    activeBoard.chassisShape === 'sharp'
      ? 'rounded-2xl'
      : activeBoard.chassisShape === 'ergonomic'
      ? 'rounded-[2.75rem]'
      : 'rounded-[2rem]';

  const getColSpanClass = (span: number) => {
    const clamped = Math.min(span, activeBoard.columns);
    switch (clamped) {
      case 1:
        return 'col-span-1';
      case 2:
        return 'col-span-2';
      case 3:
        return 'col-span-3';
      case 4:
      default:
        return 'col-span-4';
    }
  };

  const getRowSpanClass = (rowSpan: 1 | 2 | 3) => {
    switch (rowSpan) {
      case 2:
        return 'row-span-2';
      case 3:
        return 'row-span-3';
      case 1:
      default:
        return 'row-span-1';
    }
  };

  const getShapeStyleAndClass = (shape: CustomButtonShape) => {
    switch (shape) {
      case 'pill':
        return { className: 'rounded-full', style: undefined };
      case 'circle':
        return { className: 'rounded-full', style: undefined };
      case 'square':
        return { className: 'rounded-md', style: undefined };
      case 'soft':
        return { className: 'rounded-2xl', style: undefined };
      case 'chamfer':
        return {
          className: 'rounded-none',
          style: {
            clipPath:
              'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)',
          } as React.CSSProperties,
        };
      case 'rounded':
      default:
        return { className: 'rounded-xl', style: undefined };
    }
  };

  const getFinishStyleAndClass = (
    finish: CustomButtonFinish,
    customColor?: string
  ): { className: string; style?: React.CSSProperties } => {
    switch (finish) {
      case 'primary':
        return {
          className:
            'bg-[var(--chassis-accent)] text-[var(--chassis-accent-text)] border-white/25 hover:brightness-110',
        };
      case 'danger':
        return {
          className:
            'bg-red-500/15 text-red-500 dark:text-red-400 border-red-500/30 hover:bg-red-500/25',
        };
      case 'muted':
        return { className: themeSpec.mutedKeyClass };
      case 'emerald':
        return {
          className:
            'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25',
        };
      case 'amber':
        return {
          className:
            'bg-amber-500/18 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/25',
        };
      case 'cobalt':
        return {
          className:
            'bg-blue-500/18 text-blue-700 dark:text-blue-300 border-blue-500/30 hover:bg-blue-500/25',
        };
      case 'dark-glass':
        return {
          className:
            'bg-zinc-900 text-zinc-100 border-white/15 hover:bg-zinc-800',
        };
      case 'custom': {
        const hex = customColor && /^#[0-9a-fA-F]{6}$/.test(customColor) ? customColor : '#6366F1';
        return {
          className: 'border-white/20 hover:brightness-110',
          style: {
            backgroundColor: hex,
            color: getContrastForHex(hex),
          },
        };
      }
      case 'default':
      default:
        return { className: themeSpec.keyClass };
    }
  };

  const filteredCatalog = CUSTOM_BUTTON_CATALOG.filter((item) => {
    if (catalogCategory === 'macros') return false;
    if (catalogCategory !== 'all' && item.category !== catalogCategory) return false;
    if (catalogQuery.trim()) {
      const q = catalogQuery.trim().toLowerCase();
      return (
        item.label.toLowerCase().includes(q) ||
        item.action.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredMacros =
    catalogCategory === 'all' || catalogCategory === 'macros'
      ? macros.filter((m) =>
          catalogQuery.trim()
            ? m.name.toLowerCase().includes(catalogQuery.trim().toLowerCase())
            : true
        )
      : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Active TV Bar, Saved Custom Boards & Chassis Geometry */}
      <aside className="lg:col-span-3 flex flex-col gap-5 order-2 lg:order-1">
        {/* Target Smart TV Status & Switcher */}
        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Tv className="w-4 h-4 text-orange-500 shrink-0" />
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                Target Smart TV
              </h2>
            </div>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
              {activeCodeBank.fourDigitCodes[0]}
            </span>
          </div>

          <select
            aria-label="Target Smart TV"
            value={activeDevice.id}
            onChange={(e) => onSelectDevice(e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs font-medium text-zinc-900 dark:text-zinc-100 mb-3"
          >
            {devices.map((dev) => (
              <option key={dev.id} value={dev.id}>
                {dev.name} ({dev.ip})
              </option>
            ))}
          </select>

          <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-950 text-zinc-100 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={activeDevice.state.power ? 'text-emerald-400 font-semibold' : 'text-zinc-400'}>
                {activeDevice.state.power ? 'Power On' : 'Standby'}
              </span>
              <span className="font-mono tabular-nums text-zinc-300">
                Vol {activeDevice.state.muted ? 'Muted' : activeDevice.state.volume} · {activeDevice.state.input}
              </span>
            </div>
            <div className="text-xs font-medium text-white truncate">
              {activeDevice.state.osdNotice}
            </div>
            <div className="font-mono text-[11px] text-zinc-400 truncate">
              {activeDevice.state.lastCodeSent}
            </div>
          </div>
        </section>

        {/* Search YouTube & Other Streaming Apps */}
        <StreamSearchBox
          onSearchStream={onSearchStream}
          onSendTextOnly={onSendText}
        />

        {/* Custom Remote Boards */}
        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Grid2x2 className="w-4 h-4 text-orange-500 shrink-0" />
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                Custom Remotes
              </h2>
            </div>
            <button
              type="button"
              onClick={onCreateBlankBoard}
              className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          <div className="flex flex-col gap-1.5 mb-3">
            {boards.map((board) => {
              const active = board.id === activeBoard.id;
              return (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => onSelectBoard(board.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'border-orange-500 bg-orange-500/10 text-zinc-900 dark:text-white font-semibold'
                      : 'border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20'
                  }`}
                >
                  <span className="truncate">{board.name}</span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                    {board.columns}c · {board.buttons.length}k
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-white/5 flex flex-col gap-2.5 text-xs">
            {editingBoardName ? (
              <form onSubmit={handleSaveBoardName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draftBoardName}
                  onChange={(e) => setDraftBoardName(e.target.value)}
                  className="flex-1 min-w-0 h-8 px-2 rounded-md border border-zinc-300 dark:border-white/15 bg-zinc-50 dark:bg-[#0B0D10] text-xs"
                />
                <button
                  type="submit"
                  className="px-2.5 h-8 rounded-md bg-orange-500 text-white font-semibold"
                >
                  Save
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftBoardName(activeBoard.name);
                  setEditingBoardName(true);
                }}
                className="text-left text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 truncate"
              >
                Rename "{activeBoard.name}"
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDuplicateBoard}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 hover:border-orange-500/50 text-zinc-700 dark:text-zinc-200 font-medium whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Clone</span>
              </button>

              {isPresetMatch ? (
                <button
                  type="button"
                  onClick={onResetBoard}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 hover:border-orange-500/50 text-zinc-700 dark:text-zinc-200 font-medium whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              ) : (
                boards.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteBoard(activeBoard.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/25 hover:bg-red-500/10 text-red-600 dark:text-red-400 font-medium whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 hover:border-orange-500/50 text-zinc-700 dark:text-zinc-200 font-medium whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 hover:border-orange-500/50 text-zinc-700 dark:text-zinc-200 font-medium whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>

            {importFeedback && (
              <p className="text-[11px] text-orange-500 font-medium">{importFeedback}</p>
            )}
          </div>
        </section>

        {/* Grid & Chassis Geometry */}
        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4 flex flex-col gap-3.5">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-orange-500 shrink-0" />
            <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Chassis & Grid
            </h2>
          </div>

          {/* Grid Columns */}
          <div>
            <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              Grid Columns
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {([3, 4, 5, 6] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onUpdateBoard(activeBoard.id, { columns: cols })}
                  className={`h-8 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                    activeBoard.columns === cols
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {cols} col
                </button>
              ))}
            </div>
          </div>

          {/* Button Gap + Keycap Depth */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                Button Gap
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['tight', 'normal', 'wide'] as CustomGridGap[]).map((gap) => (
                  <button
                    key={gap}
                    type="button"
                    onClick={() => onUpdateBoard(activeBoard.id, { gridGap: gap })}
                    className={`h-8 rounded-lg text-[11px] font-medium capitalize border transition-colors ${
                      activeBoard.gridGap === gap
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                        : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {gap}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                Key Depth
              </span>
              <div className="grid grid-cols-2 gap-1">
                {(['flat', 'tactile'] as CustomKeycapDepth[]).map((depth) => (
                  <button
                    key={depth}
                    type="button"
                    onClick={() => onUpdateBoard(activeBoard.id, { keycapDepth: depth })}
                    className={`h-8 rounded-lg text-[11px] font-medium capitalize border transition-colors ${
                      activeBoard.keycapDepth === depth
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                        : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {depth}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Chassis Outline Shape */}
          <div>
            <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              Remote Body Shape
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['sharp', 'rounded', 'ergonomic'] as CustomChassisShape[]).map((shape) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => onUpdateBoard(activeBoard.id, { chassisShape: shape })}
                  className={`h-8 rounded-lg text-xs font-medium capitalize border transition-colors ${
                    activeBoard.chassisShape === shape
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                      : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {shape}
                </button>
              ))}
            </div>
          </div>

          {/* Chassis Accent */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Accent Color
              </span>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 uppercase">
                {accentSpec.hex}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {CHASSIS_ACCENT_PRESETS.map((preset) => {
                const selected = accentSpec.hex.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-label={`Accent ${preset.label}`}
                    onClick={() => onUpdateBoard(activeBoard.id, { chassisAccent: preset.id })}
                    style={{ backgroundColor: preset.hex }}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-transform hover:scale-105 ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#13161B] ring-zinc-900 dark:ring-white border-white/40'
                        : 'border-black/15 dark:border-white/15'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                );
              })}
              <label
                title="Custom accent color"
                className="relative w-7 h-7 rounded-lg border border-dashed border-zinc-300 dark:border-white/25 hover:border-orange-500 flex items-center justify-center cursor-pointer overflow-hidden"
              >
                <input
                  type="color"
                  aria-label="Custom chassis accent color"
                  value={accentSpec.hex}
                  onChange={(e) => onUpdateBoard(activeBoard.id, { chassisAccent: e.target.value })}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Plus className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-300 pointer-events-none" />
              </label>
            </div>
          </div>

          {/* Chassis Finish */}
          <div>
            <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
              Chassis Finish
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {CHASSIS_BACKGROUND_THEMES.map((themeOpt) => {
                const selected = activeBoard.chassisTheme === themeOpt.id;
                return (
                  <button
                    key={themeOpt.id}
                    type="button"
                    onClick={() =>
                      onUpdateBoard(activeBoard.id, {
                        chassisTheme: themeOpt.id as ChassisBackgroundTheme,
                      })
                    }
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-orange-500 bg-orange-500/10 text-zinc-900 dark:text-white'
                        : 'border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        background: themeOpt.swatchBg,
                        borderColor: themeOpt.swatchBorder,
                      }}
                      className="w-3 h-3 rounded-full border shrink-0"
                    />
                    <span className="truncate">{themeOpt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </aside>

      {/* Center Column: Interactive Customizable Remote Chassis */}
      <section className="lg:col-span-5 flex flex-col items-center order-1 lg:order-2">
        <div
          style={chassisCssVars}
          className={`w-full max-w-[440px] ${chassisRadiusClass} border shadow-2xl shadow-black/10 dark:shadow-black/50 p-5 flex flex-col gap-4 transition-colors duration-200 ${themeSpec.bodyClass}`}
        >
          {/* Remote Header & Mode Switch */}
          <div className={`flex items-center justify-between gap-2 pb-3 border-b ${themeSpec.headerBorderClass}`}>
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                style={
                  isTransmitting
                    ? { backgroundColor: accentSpec.hex, boxShadow: accentSpec.glowShadow }
                    : undefined
                }
                className={`w-2 h-2 rounded-full transition-colors duration-150 shrink-0 ${
                  isTransmitting ? '' : 'bg-zinc-400/50 dark:bg-zinc-600'
                }`}
              />
              <span className={`text-xs font-semibold truncate ${themeSpec.titleTextClass}`}>
                {activeBoard.name}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Custom remote mode"
              className={`flex items-center p-0.5 rounded-lg border shrink-0 ${themeSpec.tabContainerClass}`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'use'}
                onClick={() => {
                  setMode('use');
                  setSwapSourceId(null);
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'use' ? themeSpec.tabActiveClass : themeSpec.tabInactiveClass
                }`}
              >
                Use Remote
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'customize'}
                onClick={() => setMode('customize')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'customize' ? themeSpec.tabActiveClass : themeSpec.tabInactiveClass
                }`}
              >
                Customize
              </button>
            </div>
          </div>

          {/* Swap / Customize Status Prompt */}
          {mode === 'customize' && (
            <div
              style={{
                backgroundColor: accentSpec.softBg,
                borderColor: accentSpec.softBorder,
              }}
              className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 ${themeSpec.titleTextClass}`}
            >
              {swapSourceButton ? (
                <>
                  <span className="truncate font-medium">
                    Tap any button to swap with <strong>{swapSourceButton.label}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSwapSourceId(null)}
                    className="font-semibold underline whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span className="truncate">
                    Drag any button onto another to swap, or tap to resize &amp; reshape.
                  </span>
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('catalog')}
                    style={{ color: accentSpec.hex }}
                    className="font-semibold underline whitespace-nowrap shrink-0"
                  >
                    + Add Key
                  </button>
                </>
              )}
            </div>
          )}

          {/* Dense Customizable Button Grid */}
          {activeBoard.buttons.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-zinc-400/30">
              <p className={`text-xs mb-3 ${themeSpec.mutedTextClass}`}>
                This custom remote board is empty. Add TV keys from the Button Library.
              </p>
              <button
                type="button"
                onClick={() => setRightPanelTab('catalog')}
                className="px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold"
              >
                Browse Button Library
              </button>
            </div>
          ) : (
            <div
              className={`grid ${gridColumnsClass} ${gridGapClass} grid-flow-dense auto-rows-[54px]`}
            >
              {activeBoard.buttons.map((btn) => {
                const isCustomize = mode === 'customize';
                const isSelected = isCustomize && selectedButtonId === btn.id;
                const isSwapSource = isCustomize && swapSourceId === btn.id;
                const isDragTarget = isCustomize && dragOverId === btn.id && draggedId !== btn.id;

                const shapeSpec = getShapeStyleAndClass(btn.shape);
                const finishSpec = getFinishStyleAndClass(btn.finish, btn.customColor);
                const linkedMacro = btn.macroId
                  ? macros.find((m) => m.id === btn.macroId)
                  : undefined;
                const resolvedLabel = linkedMacro ? linkedMacro.name : btn.label;

                const iconSizeClass =
                  btn.sizeScale === 'large'
                    ? 'w-5 h-5'
                    : btn.sizeScale === 'compact'
                    ? 'w-3.5 h-3.5'
                    : 'w-4 h-4';

                const textSizeClass =
                  btn.sizeScale === 'large'
                    ? 'text-sm font-bold'
                    : btn.sizeScale === 'compact'
                    ? 'text-[11px] font-semibold'
                    : 'text-xs font-semibold';

                const depthClass =
                  activeBoard.keycapDepth === 'tactile'
                    ? 'shadow-[0_3px_0_0_rgba(0,0,0,0.28)] active:translate-y-[1px] active:shadow-none'
                    : '';

                const isVerticalTall = btn.rowSpan > 1 && btn.colSpan === 1;
                const isTrueCircle = btn.shape === 'circle' && btn.colSpan === btn.rowSpan;

                return (
                  <div
                    key={btn.id}
                    draggable={isCustomize}
                    onDragStart={(e) => {
                      if (!isCustomize) return;
                      setDraggedId(btn.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', btn.id);
                    }}
                    onDragOver={(e) => {
                      if (!isCustomize || !draggedId || draggedId === btn.id) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      setDragOverId(btn.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === btn.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      if (!isCustomize) return;
                      e.preventDefault();
                      const sourceId = draggedId || e.dataTransfer.getData('text/plain');
                      if (sourceId && sourceId !== btn.id) {
                        swapButtonsById(sourceId, btn.id);
                        setSelectedButtonId(sourceId);
                      }
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`relative group flex items-center justify-center ${getColSpanClass(
                      btn.colSpan
                    )} ${getRowSpanClass(btn.rowSpan)} ${
                      draggedId === btn.id ? 'opacity-45' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isCustomize) {
                          if (swapSourceId) {
                            if (swapSourceId !== btn.id) {
                              swapButtonsById(swapSourceId, btn.id);
                              setSelectedButtonId(btn.id);
                            }
                            setSwapSourceId(null);
                            return;
                          }
                          setSelectedButtonId(btn.id);
                          setRightPanelTab('inspector');
                          return;
                        }
                        onDispatchAction(btn.action, resolvedLabel, btn.macroId);
                      }}
                      aria-label={resolvedLabel}
                      style={{
                        ...shapeSpec.style,
                        ...finishSpec.style,
                      }}
                      className={`hardware-key relative flex items-center justify-center border transition-all overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chassis-accent)] ${
                        isTrueCircle ? 'h-full aspect-square max-w-full' : 'w-full h-full'
                      } ${
                        isVerticalTall || btn.rowSpan > 1
                          ? 'flex-col gap-1 px-2 py-2'
                          : 'flex-row gap-1.5 px-2.5 py-1.5'
                      } ${shapeSpec.className} ${finishSpec.className} ${depthClass} ${
                        isDragTarget
                          ? 'ring-2 ring-emerald-400 scale-[1.03]'
                          : isSwapSource
                          ? 'ring-2 ring-amber-400 animate-pulse'
                          : isSelected
                          ? 'ring-2 ring-[var(--chassis-accent)] ring-offset-2 ring-offset-black/20'
                          : isCustomize
                          ? 'hover:ring-1 hover:ring-[var(--chassis-accent)] cursor-grab active:cursor-grabbing'
                          : ''
                      }`}
                    >
                      {btn.display !== 'label-only' &&
                        renderCustomIcon(btn.iconName, `${iconSizeClass} shrink-0`)}

                      {btn.display !== 'icon-only' && (
                        <span className={`flex flex-col items-center leading-tight min-w-0 max-w-full`}>
                          <span className={`${textSizeClass} truncate max-w-full`}>
                            {resolvedLabel}
                          </span>
                          {btn.subLabel && (
                            <span className="text-[10px] opacity-75 truncate max-w-full">
                              {btn.subLabel}
                            </span>
                          )}
                        </span>
                      )}
                    </button>

                    {/* Quick floating swap/delete badge on selected button */}
                    {isSelected && !swapSourceId && (
                      <div className="absolute -top-2.5 right-1 z-20 flex items-center gap-0.5 rounded-md bg-zinc-900 text-white border border-white/15 px-1 py-0.5 shadow-md">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSwapSourceId(btn.id);
                          }}
                          title="Swap with another button"
                          aria-label={`Swap ${resolvedLabel}`}
                          className="p-0.5 hover:text-amber-400"
                        >
                          <ArrowLeftRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteButton(btn.id);
                          }}
                          title="Remove button"
                          aria-label={`Remove ${resolvedLabel}`}
                          className="p-0.5 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer info inside chassis */}
          <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${themeSpec.headerBorderClass} ${themeSpec.mutedTextClass}`}>
            <span>
              {activeDevice.name} · {activeBoard.columns}-col grid
            </span>
            <span className="font-mono tabular-nums">{activeBoard.buttons.length} keys</span>
          </div>
        </div>
      </section>

      {/* Right Column: Selected Button Inspector + Button Library */}
      <aside className="lg:col-span-4 flex flex-col gap-5 order-3">
        <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
          {/* Inspector / Catalog Tabs */}
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-4 h-4 text-orange-500 shrink-0" />
              <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                Button Studio
              </h2>
            </div>

            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-100 dark:bg-[#0B0D10] shrink-0">
              <button
                type="button"
                onClick={() => setRightPanelTab('inspector')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  rightPanelTab === 'inspector'
                    ? 'bg-white dark:bg-[#1E232B] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Edit Button
              </button>
              <button
                type="button"
                onClick={() => setRightPanelTab('catalog')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  rightPanelTab === 'catalog'
                    ? 'bg-white dark:bg-[#1E232B] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                Add Keys
              </button>
            </div>
          </div>

          {rightPanelTab === 'inspector' ? (
            selectedButton ? (
              <div className="flex flex-col gap-4">
                {/* Swap & Position Quick Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('customize');
                      setSwapSourceId((curr) =>
                        curr === selectedButton.id ? null : selectedButton.id
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      swapSourceId === selectedButton.id
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/30 hover:bg-orange-500/20'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>
                      {swapSourceId === selectedButton.id ? 'Pick Target...' : 'Swap Button'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => nudgeButton(selectedButton.id, -1)}
                      aria-label="Move button earlier"
                      className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-orange-500/50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => nudgeButton(selectedButton.id, 1)}
                      aria-label="Move button later"
                      className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-orange-500/50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateButton(selectedButton)}
                      aria-label="Duplicate button"
                      className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:border-orange-500/50"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteButton(selectedButton.id)}
                      aria-label="Delete button"
                      className="w-8 h-8 rounded-lg border border-red-500/25 flex items-center justify-center text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Size Controls: Width (colSpan) + Height (rowSpan) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Width (Cols)
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {([1, 2, 3, 4] as const).map((w) => {
                        const disabled = w > activeBoard.columns;
                        return (
                          <button
                            key={w}
                            type="button"
                            disabled={disabled}
                            onClick={() => updateButton(selectedButton.id, { colSpan: w })}
                            className={`h-8 rounded-lg text-xs font-mono font-semibold border transition-colors disabled:opacity-30 ${
                              selectedButton.colSpan === w
                                ? 'bg-orange-500 text-white border-orange-500'
                                : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            {w}x
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Height (Rows)
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {([1, 2, 3] as const).map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => updateButton(selectedButton.id, { rowSpan: h })}
                          className={`h-8 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                            selectedButton.rowSpan === h
                              ? 'bg-orange-500 text-white border-orange-500'
                              : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {h}r
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Button Shape Picker */}
                <div>
                  <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Button Shape
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SHAPE_OPTIONS.map((opt) => {
                      const active = selectedButton.shape === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateButton(selectedButton.id, { shape: opt.id })}
                          className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                              : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Text & Icon Scale + Display Mode */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Display Mode
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'icon-label', label: 'Both' },
                          { id: 'icon-only', label: 'Icon' },
                          { id: 'label-only', label: 'Text' },
                        ] as Array<{ id: CustomButtonDisplay; label: string }>
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => updateButton(selectedButton.id, { display: d.id })}
                          className={`h-8 rounded-lg text-[11px] font-medium border transition-colors ${
                            selectedButton.display === d.id
                              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                              : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Content Scale
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'compact', label: 'S' },
                          { id: 'standard', label: 'M' },
                          { id: 'large', label: 'L' },
                        ] as Array<{ id: CustomButtonSizeScale; label: string }>
                      ).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => updateButton(selectedButton.id, { sizeScale: s.id })}
                          className={`h-8 rounded-lg text-xs font-semibold border transition-colors ${
                            selectedButton.sizeScale === s.id
                              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                              : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Color & Finish */}
                <div>
                  <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Button Color &amp; Finish
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {FINISH_OPTIONS.map((fin) => {
                      const active = selectedButton.finish === fin.id;
                      return (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() => updateButton(selectedButton.id, { finish: fin.id })}
                          className={`h-8 px-2 rounded-lg text-[11px] font-medium border flex items-center gap-1.5 transition-colors ${
                            active
                              ? 'border-orange-500 bg-orange-500/10 text-zinc-900 dark:text-white'
                              : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: fin.swatch }}
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                          />
                          <span className="truncate">{fin.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Hex Color Picker */}
                  <div className="flex items-center gap-2">
                    <label className="relative flex-1 h-8 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] px-2.5 flex items-center justify-between gap-2 cursor-pointer text-xs">
                      <span className="text-zinc-600 dark:text-zinc-300">Custom Key Color</span>
                      <span className="flex items-center gap-1.5 font-mono text-[11px]">
                        <span
                          style={{ backgroundColor: selectedButton.customColor ?? '#6366F1' }}
                          className="w-4 h-4 rounded border border-white/20"
                        />
                        {selectedButton.customColor ?? '#6366F1'}
                      </span>
                      <input
                        type="color"
                        aria-label="Custom button color"
                        value={selectedButton.customColor ?? '#6366F1'}
                        onChange={(e) =>
                          updateButton(selectedButton.id, {
                            finish: 'custom',
                            customColor: e.target.value,
                          })
                        }
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Label, Sublabel & Mapped Command */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={selectedButton.label}
                      onChange={(e) =>
                        updateButton(selectedButton.id, { label: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Sub-label (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Console"
                      value={selectedButton.subLabel ?? ''}
                      onChange={(e) =>
                        updateButton(selectedButton.id, {
                          subLabel: e.target.value || undefined,
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Mapped TV Command or Macro
                  </label>
                  <select
                    value={
                      selectedButton.action === 'MacroTrigger' && selectedButton.macroId
                        ? `macro:${selectedButton.macroId}`
                        : selectedButton.action
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.startsWith('macro:')) {
                        const macroId = val.slice(6);
                        const found = macros.find((m) => m.id === macroId);
                        updateButton(selectedButton.id, {
                          action: 'MacroTrigger',
                          macroId,
                          label: found?.name ?? selectedButton.label,
                        });
                      } else {
                        updateButton(selectedButton.id, {
                          action: val as RemoteActionKey,
                          macroId: undefined,
                        });
                      }
                    }}
                    className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs font-medium"
                  >
                    <optgroup label="TV Commands">
                      {(Object.keys(BASE_ONN_COMMANDS) as RemoteActionKey[])
                        .filter((k) => k !== 'MacroTrigger')
                        .map((key) => (
                          <option key={key} value={key}>
                            {BASE_ONN_COMMANDS[key].label} ({BASE_ONN_COMMANDS[key].ecpKey})
                          </option>
                        ))}
                    </optgroup>
                    {macros.length > 0 && (
                      <optgroup label="Macros">
                        {macros.map((m) => (
                          <option key={m.id} value={`macro:${m.id}`}>
                            Macro: {m.name} ({m.steps.length} steps)
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                {/* Icon Picker */}
                <div>
                  <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Button Icon
                  </span>
                  <div className="grid grid-cols-7 gap-1 max-h-36 overflow-y-auto p-1 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10]">
                    {CUSTOM_ICON_OPTIONS.map((iconOpt) => {
                      const active = selectedButton.iconName === iconOpt.id;
                      return (
                        <button
                          key={iconOpt.id}
                          type="button"
                          title={iconOpt.label}
                          aria-label={`Select icon ${iconOpt.label}`}
                          onClick={() =>
                            updateButton(selectedButton.id, { iconName: iconOpt.id })
                          }
                          className={`h-8 rounded-md flex items-center justify-center transition-colors ${
                            active
                              ? 'bg-orange-500 text-white'
                              : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10'
                          }`}
                        >
                          {renderCustomIcon(iconOpt.id, 'w-3.5 h-3.5')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
                Select any button on the remote to swap, resize, reshape, or recolor it.
              </div>
            )
          ) : (
            /* Add Keys Catalog */
            <div className="flex flex-col gap-3">
              <input
                type="search"
                value={catalogQuery}
                onChange={(e) => setCatalogQuery(e.target.value)}
                placeholder="Search TV keys, apps, or macros..."
                className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs"
              />

              <div className="flex flex-wrap gap-1">
                {CATALOG_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCatalogCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      catalogCategory === cat.id
                        ? 'bg-orange-500 text-white'
                        : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
                {filteredCatalog.map((item, idx) => (
                  <button
                    key={`${item.action}-${idx}`}
                    type="button"
                    onClick={() =>
                      addButtonFromTemplate({
                        label: item.label,
                        subLabel: item.subLabel,
                        action: item.action,
                        iconName: item.iconName,
                        colSpan: item.colSpan,
                        rowSpan: item.rowSpan,
                        shape: item.shape,
                        finish: item.finish,
                        display: 'icon-label',
                        sizeScale: 'standard',
                      })
                    }
                    className="text-left p-2.5 rounded-xl border border-zinc-200 dark:border-white/10 hover:border-orange-500/60 bg-zinc-50 dark:bg-[#0E1116] transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-zinc-500 dark:text-zinc-300 shrink-0">
                        {renderCustomIcon(item.iconName, 'w-3.5 h-3.5')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {item.colSpan}x{item.rowSpan} · {item.shape}
                        </div>
                      </div>
                    </div>
                    <Plus className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                  </button>
                ))}

                {filteredMacros.map((macro) => (
                  <button
                    key={macro.id}
                    type="button"
                    onClick={() =>
                      addButtonFromTemplate({
                        label: macro.name,
                        subLabel: `${macro.steps.length} steps`,
                        action: 'MacroTrigger',
                        macroId: macro.id,
                        iconName: 'Zap',
                        colSpan: 2,
                        rowSpan: 1,
                        shape: 'pill',
                        finish: 'primary',
                        display: 'icon-label',
                        sizeScale: 'standard',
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
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}
