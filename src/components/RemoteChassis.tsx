import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Asterisk,
  Captions,
  ChevronDown,
  ChevronUp,
  FastForward,
  Gamepad2,
  Home,
  Monitor,
  Moon,
  MoveDown,
  MoveUp,
  Pause,
  Play,
  Plus,
  Power,
  Rewind,
  RotateCcw,
  Search,
  Sliders,
  Speaker,
  Trash2,
  Tv,
  Volume1,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getChassisThemeSpec, resolveChassisAccent } from '../data/chassisThemes';
import { SMART_TV_APPS } from '../data/onnCodes';
import type {
  RemoteActionKey,
  RemoteLayoutProfile,
  RemoteMacro,
  RemoteWidgetItem,
  SmartTVDevice,
} from '../types/remote';

export type RemoteViewMode = 'buttons' | 'touchpad' | 'customize';

interface RemoteChassisProps {
  device: SmartTVDevice;
  layout: RemoteLayoutProfile;
  macros: RemoteMacro[];
  mode: RemoteViewMode;
  selectedWidgetId: string | null;
  isTransmitting: boolean;
  onModeChange: (mode: RemoteViewMode) => void;
  onDispatchAction: (action: RemoteActionKey, customLabel?: string, macroId?: string) => void;
  onSelectWidget: (widgetId: string) => void;
  onMoveWidget: (widgetId: string, direction: 'up' | 'down') => void;
  onRemoveWidget: (widgetId: string) => void;
  onOpenPaletteModal: () => void;
}

function renderIcon(name?: string, className = 'w-4 h-4') {
  switch (name) {
    case 'Power':
      return <Power className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'VolumeX':
      return <VolumeX className={className} />;
    case 'Volume1':
      return <Volume1 className={className} />;
    case 'Volume2':
      return <Volume2 className={className} />;
    case 'Monitor':
      return <Monitor className={className} />;
    case 'ArrowLeft':
      return <ArrowLeft className={className} />;
    case 'Asterisk':
      return <Asterisk className={className} />;
    case 'Tv':
      return <Tv className={className} />;
    case 'Captions':
      return <Captions className={className} />;
    case 'Moon':
      return <Moon className={className} />;
    case 'Sliders':
      return <Sliders className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Speaker':
      return <Speaker className={className} />;
    case 'Play':
      return <Play className={className} />;
    case 'RotateCcw':
      return <RotateCcw className={className} />;
    case 'Search':
      return <Search className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    default:
      return <Zap className={className} />;
  }
}

export function RemoteChassis({
  device,
  layout,
  macros,
  mode,
  selectedWidgetId,
  isTransmitting,
  onModeChange,
  onDispatchAction,
  onSelectWidget,
  onMoveWidget,
  onRemoveWidget,
  onOpenPaletteModal,
}: RemoteChassisProps) {
  const [gestureFeedback, setGestureFeedback] = useState<string>('Swipe to navigate · Tap to select');
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const themeSpec = getChassisThemeSpec(layout.chassisTheme);
  const accentSpec = resolveChassisAccent(layout.chassisAccent);

  const chassisCssVars = {
    '--chassis-accent': accentSpec.hex,
    '--chassis-accent-text': accentSpec.contrastText,
    '--chassis-accent-soft': accentSpec.softBg,
    '--chassis-accent-border': accentSpec.softBorder,
    '--chassis-accent-glow': accentSpec.glowShadow,
  } as React.CSSProperties;

  // Keyboard shortcuts when in control mode and not focused on an input
  useEffect(() => {
    if (mode === 'customize') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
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

  const handleTouchStart = (clientX: number, clientY: number) => {
    touchStartRef.current = { x: clientX, y: clientY };
  };

  const handleTouchEnd = (clientX: number, clientY: number) => {
    if (!touchStartRef.current) return;
    const dx = clientX - touchStartRef.current.x;
    const dy = clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      setGestureFeedback('Tap → Select (OK)');
      onDispatchAction('Select');
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) {
        setGestureFeedback('Swipe Right → Nav Right');
        onDispatchAction('Right');
      } else {
        setGestureFeedback('Swipe Left → Nav Left');
        onDispatchAction('Left');
      }
    } else {
      if (dy > 0) {
        setGestureFeedback('Swipe Down → Nav Down');
        onDispatchAction('Down');
      } else {
        setGestureFeedback('Swipe Up → Nav Up');
        onDispatchAction('Up');
      }
    }
  };

  const getSpanClass = (span: RemoteWidgetItem['span']) => {
    switch (span) {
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

  const getAccentClasses = (accent: RemoteWidgetItem['accent']) => {
    switch (accent) {
      case 'danger':
        return 'bg-red-500/12 dark:bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/25 hover:bg-red-500/20';
      case 'primary':
        return 'bg-[var(--chassis-accent)] text-[var(--chassis-accent-text)] border-white/25 hover:brightness-110 shadow-sm';
      case 'muted':
        return themeSpec.mutedKeyClass;
      case 'streaming':
        return themeSpec.streamingKeyClass;
      default:
        return themeSpec.keyClass;
    }
  };

  const renderWidget = (widget: RemoteWidgetItem, idx: number) => {
    const isCustomize = mode === 'customize';
    const isSelected = isCustomize && selectedWidgetId === widget.id;

    const editWrapperClass = isCustomize
      ? `relative group rounded-xl p-1 transition-all ${
          isSelected
            ? 'ring-2 ring-[var(--chassis-accent)] bg-[var(--chassis-accent-soft)]'
            : 'ring-1 ring-dashed ring-zinc-300 dark:ring-white/15 hover:ring-[var(--chassis-accent)]'
        }`
      : '';

    const renderEditControls = () => {
      if (!isCustomize) return null;
      return (
        <div className="absolute -top-2.5 right-1 z-20 flex items-center gap-0.5 rounded-md bg-zinc-900 text-white border border-white/15 px-1 py-0.5 shadow-md">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMoveWidget(widget.id, 'up');
            }}
            disabled={idx === 0}
            aria-label={`Move ${widget.label} earlier`}
            className="p-0.5 hover:text-orange-400 disabled:opacity-30"
          >
            <MoveUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMoveWidget(widget.id, 'down');
            }}
            disabled={idx === layout.widgets.length - 1}
            aria-label={`Move ${widget.label} later`}
            className="p-0.5 hover:text-orange-400 disabled:opacity-30"
          >
            <MoveDown className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveWidget(widget.id);
            }}
            aria-label={`Remove ${widget.label}`}
            className="p-0.5 hover:text-red-400"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      );
    };

    const handleInteraction = (action?: RemoteActionKey, label?: string, macroId?: string) => {
      if (isCustomize) {
        onSelectWidget(widget.id);
        return;
      }
      if (action) {
        onDispatchAction(action, label, macroId);
      }
    };

    if (widget.type === 'dpad') {
      return (
        <div
          key={widget.id}
          onClick={() => isCustomize && onSelectWidget(widget.id)}
          className={`${getSpanClass(widget.span)} ${editWrapperClass}`}
        >
          {renderEditControls()}
          <div className="my-1 flex items-center justify-center">
            <div className={`relative w-52 h-52 rounded-full border shadow-inner flex items-center justify-center ${themeSpec.dpadWellClass}`}>
              {/* Up */}
              <button
                type="button"
                onClick={() => handleInteraction('Up')}
                aria-label="Navigate Up"
                className="hardware-key absolute top-2 left-1/2 -translate-x-1/2 w-14 h-12 rounded-t-2xl flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chassis-accent)]"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              {/* Down */}
              <button
                type="button"
                onClick={() => handleInteraction('Down')}
                aria-label="Navigate Down"
                className="hardware-key absolute bottom-2 left-1/2 -translate-x-1/2 w-14 h-12 rounded-b-2xl flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chassis-accent)]"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              {/* Left */}
              <button
                type="button"
                onClick={() => handleInteraction('Left')}
                aria-label="Navigate Left"
                className="hardware-key absolute left-2 top-1/2 -translate-y-1/2 w-12 h-14 rounded-l-2xl flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chassis-accent)]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              {/* Right */}
              <button
                type="button"
                onClick={() => handleInteraction('Right')}
                aria-label="Navigate Right"
                className="hardware-key absolute right-2 top-1/2 -translate-y-1/2 w-12 h-14 rounded-r-2xl flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chassis-accent)]"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
              {/* Center OK */}
              <button
                type="button"
                onClick={() => handleInteraction('Select')}
                aria-label="OK / Select"
                className="hardware-key w-20 h-20 rounded-full bg-[var(--chassis-accent)] hover:brightness-110 text-[var(--chassis-accent-text)] font-display font-bold text-sm tracking-wide shadow-md border border-white/25 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (widget.type === 'rockers') {
      return (
        <div
          key={widget.id}
          onClick={() => isCustomize && onSelectWidget(widget.id)}
          className={`${getSpanClass(widget.span)} ${editWrapperClass}`}
        >
          {renderEditControls()}
          <div className="grid grid-cols-3 gap-2.5 items-stretch">
            {/* Volume Rocker */}
            <div className={`rounded-xl border flex flex-col overflow-hidden ${themeSpec.keyClass}`}>
              <button
                type="button"
                onClick={() => handleInteraction('VolumeUp')}
                aria-label="Volume Up"
                className="hardware-key min-h-[44px] flex-1 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
              >
                <Plus className="w-4 h-4" />
              </button>
              <div className={`py-1 text-center text-[11px] font-semibold border-y select-none ${themeSpec.mutedTextClass} ${themeSpec.headerBorderClass}`}>
                VOL
              </div>
              <button
                type="button"
                onClick={() => handleInteraction('VolumeDown')}
                aria-label="Volume Down"
                className="hardware-key min-h-[44px] flex-1 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 font-bold text-base"
              >
                −
              </button>
            </div>

            {/* Center Quick Mute + Replay */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleInteraction('VolumeMute')}
                className={`hardware-key flex-1 min-h-[46px] rounded-xl border flex flex-col items-center justify-center gap-0.5 text-xs font-medium ${themeSpec.keyClass}`}
              >
                <VolumeX className="w-4 h-4" />
                <span>Mute</span>
              </button>
              <button
                type="button"
                onClick={() => handleInteraction('InstantReplay')}
                className={`hardware-key flex-1 min-h-[46px] rounded-xl border flex flex-col items-center justify-center gap-0.5 text-xs font-medium ${themeSpec.keyClass}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>10s</span>
              </button>
            </div>

            {/* Channel Rocker */}
            <div className={`rounded-xl border flex flex-col overflow-hidden ${themeSpec.keyClass}`}>
              <button
                type="button"
                onClick={() => handleInteraction('ChannelUp')}
                aria-label="Channel Up"
                className="hardware-key min-h-[44px] flex-1 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <div className={`py-1 text-center text-[11px] font-semibold border-y select-none ${themeSpec.mutedTextClass} ${themeSpec.headerBorderClass}`}>
                CH
              </div>
              <button
                type="button"
                onClick={() => handleInteraction('ChannelDown')}
                aria-label="Channel Down"
                className="hardware-key min-h-[44px] flex-1 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (widget.type === 'transport') {
      return (
        <div
          key={widget.id}
          onClick={() => isCustomize && onSelectWidget(widget.id)}
          className={`${getSpanClass(widget.span)} ${editWrapperClass}`}
        >
          {renderEditControls()}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => handleInteraction('InstantReplay')}
              aria-label="Instant Replay"
              className={`hardware-key min-h-[44px] rounded-xl border flex items-center justify-center ${themeSpec.keyClass}`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleInteraction('Rev')}
              aria-label="Rewind"
              className={`hardware-key min-h-[44px] rounded-xl border flex items-center justify-center ${themeSpec.keyClass}`}
            >
              <Rewind className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleInteraction('Play')}
              aria-label="Play or Pause"
              className={`hardware-key min-h-[44px] rounded-xl border flex items-center justify-center ${themeSpec.keyClass}`}
            >
              {device.state.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleInteraction('Fwd')}
              aria-label="Fast Forward"
              className={`hardware-key min-h-[44px] rounded-xl border flex items-center justify-center ${themeSpec.keyClass}`}
            >
              <FastForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }

    if (widget.type === 'numpad') {
      const digits: Array<{ label: string; action: RemoteActionKey }> = [
        { label: '1', action: 'Num1' },
        { label: '2', action: 'Num2' },
        { label: '3', action: 'Num3' },
        { label: '4', action: 'Num4' },
        { label: '5', action: 'Num5' },
        { label: '6', action: 'Num6' },
        { label: '7', action: 'Num7' },
        { label: '8', action: 'Num8' },
        { label: '9', action: 'Num9' },
        { label: 'Back', action: 'Back' },
        { label: '0', action: 'Num0' },
        { label: 'Enter', action: 'Enter' },
      ];
      return (
        <div
          key={widget.id}
          onClick={() => isCustomize && onSelectWidget(widget.id)}
          className={`${getSpanClass(widget.span)} ${editWrapperClass}`}
        >
          {renderEditControls()}
          <div className="grid grid-cols-3 gap-2">
            {digits.map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => handleInteraction(d.action)}
                className={`hardware-key min-h-[44px] rounded-xl border font-mono text-sm font-semibold tabular-nums ${themeSpec.keyClass}`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (widget.type === 'app-row') {
      const appActions = widget.apps ?? ['AppNetflix', 'AppYouTube', 'AppPrime', 'AppDisney'];
      return (
        <div
          key={widget.id}
          onClick={() => isCustomize && onSelectWidget(widget.id)}
          className={`${getSpanClass(widget.span)} ${editWrapperClass}`}
        >
          {renderEditControls()}
          <div className="grid grid-cols-2 gap-2">
            {appActions.map((act) => {
              const appMeta = SMART_TV_APPS.find((a) => a.action === act);
              if (!appMeta) return null;
              return (
                <button
                  key={act}
                  type="button"
                  onClick={() => handleInteraction(act)}
                  className={`hardware-key min-h-[44px] px-3 rounded-xl border flex items-center justify-between gap-2 text-xs font-semibold ${themeSpec.keyClass}`}
                >
                  <span className="truncate">{appMeta.name}</span>
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: appMeta.accentColor }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Standard single button (or macro button)
    const linkedMacro = widget.macroId ? macros.find((m) => m.id === widget.macroId) : undefined;
    const buttonLabel = linkedMacro ? linkedMacro.name : widget.label;

    return (
      <div
        key={widget.id}
        onClick={() => isCustomize && onSelectWidget(widget.id)}
        className={`${getSpanClass(widget.span)} ${editWrapperClass}`}
      >
        {renderEditControls()}
        <button
          type="button"
          onClick={() =>
            handleInteraction(
              widget.action ?? (linkedMacro ? 'MacroTrigger' : 'Home'),
              buttonLabel,
              widget.macroId
            )
          }
          className={`hardware-key w-full min-h-[46px] px-2.5 py-2 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chassis-accent)] ${getAccentClasses(
            widget.accent
          )}`}
        >
          {renderIcon(widget.iconName, 'w-3.5 h-3.5 shrink-0')}
          <span className="truncate">{buttonLabel}</span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center">
      {/* Machined Hardware Remote Body */}
      <div
        style={chassisCssVars}
        className={`w-full max-w-[380px] rounded-[2rem] border shadow-2xl shadow-black/10 dark:shadow-black/50 p-5 flex flex-col gap-4 transition-colors duration-200 ${themeSpec.bodyClass}`}
      >
        {/* Top Emitter & Mode Switch */}
        <div className={`flex items-center justify-between gap-2 pb-3 border-b ${themeSpec.headerBorderClass}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              style={
                isTransmitting
                  ? { backgroundColor: accentSpec.hex, boxShadow: accentSpec.glowShadow }
                  : undefined
              }
              className={`w-2 h-2 rounded-full transition-colors duration-150 ${
                isTransmitting ? '' : 'bg-zinc-400/50 dark:bg-zinc-600'
              }`}
            />
            <span className={`text-xs font-medium truncate ${themeSpec.titleTextClass}`}>
              {layout.name}
            </span>
          </div>

          {/* Segmented Mode Control */}
          <div
            role="tablist"
            aria-label="Remote chassis mode"
            className={`flex items-center p-0.5 rounded-lg border shrink-0 ${themeSpec.tabContainerClass}`}
          >
            {(
              [
                { id: 'buttons', label: 'Keys' },
                { id: 'touchpad', label: 'Pad' },
                { id: 'customize', label: 'Edit' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => onModeChange(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === tab.id ? themeSpec.tabActiveClass : themeSpec.tabInactiveClass
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Touchpad Gesture Mode OR Customizable Button Grid */}
        {mode === 'touchpad' ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onDispatchAction('Power')}
                className="hardware-key min-h-[44px] rounded-xl border border-red-500/25 bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center gap-1.5 text-xs font-semibold"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Power</span>
              </button>
              <button
                type="button"
                onClick={() => onDispatchAction('Back')}
                className={`hardware-key min-h-[44px] rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold ${themeSpec.keyClass}`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => onDispatchAction('Home')}
                className={`hardware-key min-h-[44px] rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold ${themeSpec.keyClass}`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
            </div>

            {/* Capacitive Gesture Touchpad */}
            <div
              role="application"
              aria-label="Touchpad navigation surface"
              onMouseDown={(e) => handleTouchStart(e.clientX, e.clientY)}
              onMouseUp={(e) => handleTouchEnd(e.clientX, e.clientY)}
              onTouchStart={(e) => {
                const t = e.touches[0];
                handleTouchStart(t.clientX, t.clientY);
              }}
              onTouchEnd={(e) => {
                const t = e.changedTouches[0];
                handleTouchEnd(t.clientX, t.clientY);
              }}
              className={`h-64 rounded-2xl border flex flex-col items-center justify-center gap-2 select-none cursor-pointer transition-colors ${themeSpec.touchpadSurfaceClass}`}
            >
              <div className={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-mono ${themeSpec.headerBorderClass} ${themeSpec.mutedTextClass}`}>
                OK
              </div>
              <div className={`text-xs font-medium ${themeSpec.titleTextClass}`}>
                {gestureFeedback}
              </div>
              <div className={`text-[11px] ${themeSpec.mutedTextClass}`}>
                Arrow keys & Enter also active
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onDispatchAction('VolumeDown')}
                className={`hardware-key min-h-[46px] rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold ${themeSpec.keyClass}`}
              >
                <Volume1 className="w-4 h-4" />
                <span>Vol -</span>
              </button>
              <button
                type="button"
                onClick={() => onDispatchAction('Play')}
                className="hardware-key min-h-[46px] rounded-xl border border-white/25 bg-[var(--chassis-accent)] hover:brightness-110 text-[var(--chassis-accent-text)] flex items-center justify-center gap-1.5 text-xs font-semibold"
              >
                {device.state.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{device.state.playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDispatchAction('VolumeUp')}
                className={`hardware-key min-h-[46px] rounded-xl border flex items-center justify-center gap-1.5 text-xs font-semibold ${themeSpec.keyClass}`}
              >
                <Volume2 className="w-4 h-4" />
                <span>Vol +</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {mode === 'customize' && (
              <div
                style={{
                  backgroundColor: accentSpec.softBg,
                  borderColor: accentSpec.softBorder,
                }}
                className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 ${themeSpec.titleTextClass}`}
              >
                <span>Tap any block to edit, reorder, or remove.</span>
                <button
                  type="button"
                  onClick={onOpenPaletteModal}
                  style={{ color: accentSpec.hex }}
                  className="font-semibold underline whitespace-nowrap shrink-0"
                >
                  + Add Block
                </button>
              </div>
            )}

            <div className="grid grid-cols-4 gap-2.5">
              {layout.widgets.map((widget, idx) => renderWidget(widget, idx))}
            </div>

            {mode === 'customize' && (
              <button
                type="button"
                onClick={onOpenPaletteModal}
                className={`mt-1 w-full min-h-[44px] rounded-xl border border-dashed hover:border-[var(--chassis-accent)] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${themeSpec.headerBorderClass} ${themeSpec.titleTextClass}`}
              >
                <Plus className="w-4 h-4" />
                <span>Add Button or Cluster</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
