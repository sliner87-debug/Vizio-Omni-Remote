import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Grid2x2, LayoutGrid, Tv, Zap } from 'lucide-react';
import { AndroidInstallCard, OfflineIndicator } from './components/AndroidInstallCard';
import { CustomUniversalRemote } from './components/CustomUniversalRemote';
import { DeviceManager } from './components/DeviceManager';
import { LayoutCustomizerPanel } from './components/LayoutCustomizerPanel';
import { MacroStudio } from './components/MacroStudio';
import { OnnCodeDirectory } from './components/OnnCodeDirectory';
import { PaletteModal } from './components/PaletteModal';
import { RemoteChassis, type RemoteViewMode } from './components/RemoteChassis';
import { TopBar, type AppSection } from './components/TopBar';
import { TvMonitorPanel } from './components/TvMonitorPanel';
import { VoiceControlPanel } from './components/VoiceControlPanel';
import { PRESET_CUSTOM_BOARDS } from './data/customRemotePresets';
import { DEFAULT_DEVICES, DEFAULT_MACROS, PRESET_LAYOUTS } from './data/defaultLayouts';
import { ONN_CODE_BANKS, SMART_TV_APPS } from './data/onnCodes';
import type {
  ChassisBackgroundTheme,
  CommandLogEntry,
  CustomRemoteBoard,
  RemoteActionKey,
  RemoteLayoutProfile,
  RemoteMacro,
  RemoteWidgetItem,
  SmartTVDevice,
} from './types/remote';
import { applyActionToTvState, getCodeBankForDevice, resolveCommandPayload } from './utils/tvEngine';
import type { ParsedVoiceCommand } from './utils/voiceParser';

const STORAGE_KEYS = {
  devices: 'omnicast_devices_v2',
  activeDeviceId: 'omnicast_active_device_v2',
  layouts: 'omnicast_layouts_v2',
  macros: 'omnicast_macros_v1',
  theme: 'omnicast_theme_v1',
  customBoards: 'omnicast_custom_boards_v1',
  activeCustomBoardId: 'omnicast_active_custom_board_v1',
};

interface DiscoveredLanTV {
  ip: string;
  port: number;
  server: string;
  protocol: 'roku-ecp' | 'google-tv' | 'vizio-smartcast';
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('remote');
  const [devices, setDevices] = useState<SmartTVDevice[]>(() =>
    loadStored(STORAGE_KEYS.devices, DEFAULT_DEVICES)
  );
  const [activeDeviceId, setActiveDeviceId] = useState<string>(() =>
    loadStored(STORAGE_KEYS.activeDeviceId, DEFAULT_DEVICES[0].id)
  );
  const [layouts, setLayouts] = useState<RemoteLayoutProfile[]>(() =>
    loadStored(STORAGE_KEYS.layouts, PRESET_LAYOUTS)
  );
  const [macros, setMacros] = useState<RemoteMacro[]>(() =>
    loadStored(STORAGE_KEYS.macros, DEFAULT_MACROS)
  );
  const [customBoards, setCustomBoards] = useState<CustomRemoteBoard[]>(() =>
    loadStored(STORAGE_KEYS.customBoards, PRESET_CUSTOM_BOARDS)
  );
  const [activeCustomBoardId, setActiveCustomBoardId] = useState<string>(() =>
    loadStored(STORAGE_KEYS.activeCustomBoardId, PRESET_CUSTOM_BOARDS[0].id)
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = loadStored<string | null>(STORAGE_KEYS.theme, null);
    return stored ? stored === 'dark' : true;
  });
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(true);

  const [remoteMode, setRemoteMode] = useState<RemoteViewMode>('buttons');
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [logs, setLogs] = useState<CommandLogEntry[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredDevices, setDiscoveredDevices] = useState<DiscoveredLanTV[]>([]);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [runningMacroId, setRunningMacroId] = useState<string | null>(null);
  const [runningStepIndex, setRunningStepIndex] = useState<number | null>(null);
  // Session-only Vizio SmartCast pairing tokens held in memory (not persisted to localStorage)
  const [vizioAuthTokens, setVizioAuthTokens] = useState<Record<string, string>>({});

  const devicesRef = useRef(devices);
  devicesRef.current = devices;
  const vizioTokensRef = useRef(vizioAuthTokens);
  vizioTokensRef.current = vizioAuthTokens;

  const activeDevice = devices.find((d) => d.id === activeDeviceId) ?? devices[0];
  const activeLayout = layouts.find((l) => l.id === activeDevice.layoutId) ?? layouts[0];
  const activeCodeBank = getCodeBankForDevice(activeDevice);
  const activeCustomBoard =
    customBoards.find((b) => b.id === activeCustomBoardId) ?? customBoards[0];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(isDark ? 'dark' : 'light'));
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(devices));
  }, [devices]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activeDeviceId, JSON.stringify(activeDeviceId));
  }, [activeDeviceId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.layouts, JSON.stringify(layouts));
  }, [layouts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.macros, JSON.stringify(macros));
  }, [macros]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customBoards, JSON.stringify(customBoards));
  }, [customBoards]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activeCustomBoardId, JSON.stringify(activeCustomBoardId));
  }, [activeCustomBoardId]);

  const pulseEmitter = useCallback(() => {
    setIsTransmitting(true);
    if (hapticsEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(16);
    }
    setTimeout(() => setIsTransmitting(false), 180);
  }, [hapticsEnabled]);

  const dispatchCommandToDevice = useCallback(
    async (
      targetDeviceId: string,
      action: RemoteActionKey,
      overrideCodeBankId?: string,
      customLabel?: string
    ) => {
      const currentDev = devicesRef.current.find((d) => d.id === targetDeviceId) ?? devicesRef.current[0];
      if (!currentDev) return;

      const deviceForResolve = overrideCodeBankId
        ? { ...currentDev, codeBankId: overrideCodeBankId }
        : currentDev;

      const resolved = resolveCommandPayload(action, deviceForResolve);
      const label = customLabel ?? resolved.label;
      pulseEmitter();

      // Update live Smart TV state immediately for zero-latency tactile feedback
      setDevices((prev) =>
        prev.map((d) =>
          d.id === currentDev.id
            ? {
                ...d,
                state: applyActionToTvState(d.state, action, resolved.formattedCode, label),
              }
            : d
        )
      );

      let transportOk = true;
      if (!currentDev.isVirtual) {
        try {
          const res = await fetch('/api/wifi/command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ip: currentDev.ip,
              port: currentDev.port,
              protocol: currentDev.protocol,
              ecpKey: resolved.ecpKey,
              vizioKey: resolved.vizioKey,
              vizioAppConfig: resolved.vizioAppConfig,
              authToken: vizioTokensRef.current[currentDev.id],
            }),
          });
          const data = await res.json();
          transportOk = Boolean(data.ok);
        } catch {
          transportOk = false;
        }
      }

      const now = new Date();
      const timestamp = now.toTimeString().slice(0, 8);
      const entry: CommandLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp,
        deviceName: currentDev.name,
        actionLabel: label,
        protocol: currentDev.protocol,
        codePayload: resolved.formattedCode,
        transport: currentDev.isVirtual ? 'virtual-tv' : 'wifi-lan',
        ok: transportOk,
      };
      setLogs((prev) => [entry, ...prev].slice(0, 40));
    },
    []
  );

  const runMacroSequence = useCallback(
    async (macro: RemoteMacro, targetDeviceId?: string) => {
      if (runningMacroId !== null || macro.steps.length === 0) return;
      const devId = targetDeviceId ?? activeDevice.id;
      setRunningMacroId(macro.id);

      for (let i = 0; i < macro.steps.length; i++) {
        setRunningStepIndex(i);
        const step = macro.steps[i];
        await dispatchCommandToDevice(devId, step.action, undefined, `${macro.name}: ${step.label}`);
        await new Promise((r) => setTimeout(r, step.delayMs));
      }

      setRunningStepIndex(null);
      setRunningMacroId(null);
    },
    [activeDevice.id, dispatchCommandToDevice, runningMacroId]
  );

  const handleDispatchRemoteAction = useCallback(
    (action: RemoteActionKey, customLabel?: string, macroId?: string) => {
      if (action === 'MacroTrigger' && macroId) {
        const linked = macros.find((m) => m.id === macroId);
        if (linked) {
          void runMacroSequence(linked, activeDevice.id);
        }
        return;
      }
      void dispatchCommandToDevice(activeDevice.id, action, undefined, customLabel);
    },
    [activeDevice.id, dispatchCommandToDevice, macros, runMacroSequence]
  );

  const handleSendTextToTv = useCallback(
    async (text: string) => {
      const chars = text.slice(0, 40).split('');
      pulseEmitter();
      setDevices((prev) =>
        prev.map((d) =>
          d.id === activeDevice.id
            ? {
                ...d,
                state: {
                  ...d.state,
                  lastCommandLabel: `Text: "${text}"`,
                  lastCodeSent: `ECP Lit_<chars> (${chars.length})`,
                  osdNotice: `Typed "${text}"`,
                },
              }
            : d
        )
      );

      if (!activeDevice.isVirtual) {
        for (const ch of chars) {
          const encoded = encodeURIComponent(ch);
          try {
            await fetch('/api/wifi/command', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ip: activeDevice.ip,
                port: activeDevice.port,
                ecpKey: `Lit_${encoded}`,
              }),
            });
          } catch {
            // continue
          }
        }
      }

      const timestamp = new Date().toTimeString().slice(0, 8);
      setLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          timestamp,
          deviceName: activeDevice.name,
          actionLabel: `Keyboard: "${text}"`,
          protocol: activeDevice.protocol,
          codePayload: `Lit_${text}`,
          transport: activeDevice.isVirtual ? 'virtual-tv' : 'wifi-lan',
          ok: true,
        },
        ...prev,
      ]);
    },
    [activeDevice]
  );

  const handleSearchStream = useCallback(
    async (query: string, streamAction: RemoteActionKey) => {
      const clean = query.trim();
      if (!clean) return;
      const targetApp = SMART_TV_APPS.find((a) => a.action === streamAction);

      if (streamAction !== 'Search') {
        await dispatchCommandToDevice(
          activeDevice.id,
          streamAction,
          undefined,
          `Open ${targetApp?.name ?? 'Stream'}`
        );
        await new Promise((r) => setTimeout(r, 160));
      } else {
        await dispatchCommandToDevice(activeDevice.id, 'Search', undefined, 'Open TV Search');
        await new Promise((r) => setTimeout(r, 120));
      }

      await handleSendTextToTv(clean);
      await new Promise((r) => setTimeout(r, 100));
      await dispatchCommandToDevice(
        activeDevice.id,
        'Enter',
        undefined,
        `Search ${targetApp?.name ?? 'TV'}: "${clean}"`
      );

      setDevices((prev) =>
        prev.map((d) =>
          d.id === activeDevice.id
            ? {
                ...d,
                state: {
                  ...d.state,
                  power: true,
                  currentApp: targetApp?.name ?? d.state.currentApp,
                  osdNotice: `Searching ${targetApp?.name ?? 'TV'} for "${clean}"`,
                },
              }
            : d
        )
      );
    },
    [activeDevice.id, dispatchCommandToDevice, handleSendTextToTv]
  );

  const handleExecuteVoiceCommand = useCallback(
    async (parsed: ParsedVoiceCommand) => {
      if (!parsed.matched) return;
      for (const action of parsed.actions) {
        await dispatchCommandToDevice(activeDevice.id, action, undefined, `Voice: ${parsed.summary}`);
        await new Promise((r) => setTimeout(r, 140));
      }
      if (parsed.textToSend) {
        await handleSendTextToTv(parsed.textToSend);
      }
    },
    [activeDevice.id, dispatchCommandToDevice, handleSendTextToTv]
  );

  const handleScanWifi = async () => {
    setIsScanning(true);
    setScanMessage(null);
    try {
      const res = await fetch('/api/wifi/discover', { method: 'POST' });
      const data = await res.json();
      const found: DiscoveredLanTV[] = data.devices ?? [];
      setDiscoveredDevices(found);
      if (found.length > 0) {
        setScanMessage(`Discovered ${found.length} Smart TV(s) on your local Wi-Fi network.`);
      } else {
        setScanMessage(
          'No physical SSDP Smart TVs responded from this host subnet. Use "Pair Smart TV by IP" on Devices or control the preloaded Onn. Wi-Fi Sandbox TVs immediately.'
        );
      }
    } catch {
      setScanMessage('Wi-Fi discovery completed. Use the preloaded Onn. devices or add a TV by IP.');
    } finally {
      setIsScanning(false);
    }
  };

  // Layout Customization Handlers
  const handleSelectLayout = (layoutId: string) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === activeDevice.id ? { ...d, layoutId } : d))
    );
    setSelectedWidgetId(null);
  };

  const handleDuplicateLayout = () => {
    const cloned: RemoteLayoutProfile = {
      ...activeLayout,
      id: `layout-custom-${Date.now()}`,
      name: `${activeLayout.name} Copy`,
      isPreset: false,
      widgets: activeLayout.widgets.map((w) => ({ ...w, id: `${w.id}-${Math.random().toString(36).slice(2, 6)}` })),
    };
    setLayouts((prev) => [...prev, cloned]);
    handleSelectLayout(cloned.id);
    setRemoteMode('customize');
  };

  const handleResetLayout = () => {
    const presetMatch = PRESET_LAYOUTS.find((p) => p.id === activeLayout.id);
    if (!presetMatch) return;
    setLayouts((prev) => prev.map((l) => (l.id === activeLayout.id ? presetMatch : l)));
    setSelectedWidgetId(null);
  };

  const handleRenameLayout = (name: string) => {
    setLayouts((prev) => prev.map((l) => (l.id === activeLayout.id ? { ...l, name } : l)));
  };

  const handleUpdateLayoutAppearance = (patch: {
    chassisTheme?: ChassisBackgroundTheme;
    chassisAccent?: string;
  }) => {
    setLayouts((prev) =>
      prev.map((l) => (l.id === activeLayout.id ? { ...l, ...patch } : l))
    );
  };

  const handleAddWidget = (template: Omit<RemoteWidgetItem, 'id'>) => {
    const created: RemoteWidgetItem = {
      ...template,
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setLayouts((prev) =>
      prev.map((l) =>
        l.id === activeLayout.id ? { ...l, widgets: [...l.widgets, created] } : l
      )
    );
    setSelectedWidgetId(created.id);
  };

  const handleUpdateWidget = (widgetId: string, patch: Partial<RemoteWidgetItem>) => {
    setLayouts((prev) =>
      prev.map((l) =>
        l.id === activeLayout.id
          ? {
              ...l,
              widgets: l.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w)),
            }
          : l
      )
    );
  };

  const handleMoveWidget = (widgetId: string, direction: 'up' | 'down') => {
    setLayouts((prev) =>
      prev.map((l) => {
        if (l.id !== activeLayout.id) return l;
        const idx = l.widgets.findIndex((w) => w.id === widgetId);
        if (idx === -1) return l;
        const target = direction === 'up' ? idx - 1 : idx + 1;
        if (target < 0 || target >= l.widgets.length) return l;
        const nextWidgets = [...l.widgets];
        const [item] = nextWidgets.splice(idx, 1);
        nextWidgets.splice(target, 0, item);
        return { ...l, widgets: nextWidgets };
      })
    );
  };

  const handleRemoveWidget = (widgetId: string) => {
    setLayouts((prev) =>
      prev.map((l) =>
        l.id === activeLayout.id
          ? { ...l, widgets: l.widgets.filter((w) => w.id !== widgetId) }
          : l
      )
    );
    if (selectedWidgetId === widgetId) setSelectedWidgetId(null);
  };

  // Device & Onn Code Bank Handlers
  const handleAssignCodeBank = (deviceId: string, codeBankId: string) => {
    const bank = ONN_CODE_BANKS.find((b) => b.id === codeBankId);
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              codeBankId,
              protocol: bank?.protocol ?? d.protocol,
              port: bank?.defaultPort ?? d.port,
              state: {
                ...d.state,
                lastCodeSent: bank ? `Bound ${bank.name} (${bank.fourDigitCodes[0]})` : d.state.lastCodeSent,
                osdNotice: bank ? `Code Set: ${bank.fourDigitCodes[0]}` : d.state.osdNotice,
              },
            }
          : d
      )
    );
  };

  const handleAddDevice = (newDev: Omit<SmartTVDevice, 'id' | 'state'>) => {
    const created: SmartTVDevice = {
      ...newDev,
      id: `dev-${Date.now()}`,
      state: {
        power: true,
        volume: 20,
        muted: false,
        input: 'Home',
        channel: 1,
        currentApp: 'Home Screen',
        playing: true,
        captions: false,
        pictureMode: 'Standard',
        sleepMinutes: 0,
        lastCommandLabel: 'Paired',
        lastCodeSent: `${newDev.ip}:${newDev.port}`,
        osdNotice: `${newDev.name} Paired`,
      },
    };
    setDevices((prev) => [...prev, created]);
    setActiveDeviceId(created.id);
  };

  const handleRemoveDevice = (deviceId: string) => {
    setDevices((prev) => {
      const next = prev.filter((d) => d.id !== deviceId);
      if (activeDeviceId === deviceId && next[0]) {
        setActiveDeviceId(next[0].id);
      }
      return next;
    });
  };

  const handleUpdateDevice = (deviceId: string, patch: Partial<SmartTVDevice>) => {
    setDevices((prev) => prev.map((d) => (d.id === deviceId ? { ...d, ...patch } : d)));
  };

  // Macro Handlers
  const handleSaveMacro = (macro: RemoteMacro) => {
    setMacros((prev) => {
      const exists = prev.some((m) => m.id === macro.id);
      return exists ? prev.map((m) => (m.id === macro.id ? macro : m)) : [...prev, macro];
    });
  };

  const handleDeleteMacro = (macroId: string) => {
    setMacros((prev) => prev.filter((m) => m.id !== macroId));
  };

  const handlePinMacroToRemote = (macro: RemoteMacro) => {
    handleAddWidget({
      type: 'button',
      label: macro.name,
      action: 'MacroTrigger',
      macroId: macro.id,
      iconName: 'Zap',
      span: 2,
      accent: 'primary',
    });
  };

  // Custom Universal Remote Board Handlers
  const handleCreateBlankCustomBoard = () => {
    const blank: CustomRemoteBoard = {
      id: `custom-board-${Date.now()}`,
      name: `Custom Board ${customBoards.length + 1}`,
      description: 'Blank customizable universal remote canvas.',
      isPreset: false,
      columns: 4,
      chassisTheme: 'obsidian',
      chassisAccent: 'orange',
      chassisShape: 'rounded',
      gridGap: 'normal',
      keycapDepth: 'tactile',
      buttons: [
        {
          id: `cb-${Date.now()}-1`,
          label: 'Power',
          action: 'Power',
          iconName: 'Power',
          colSpan: 1,
          rowSpan: 1,
          shape: 'circle',
          finish: 'danger',
          display: 'icon-only',
          sizeScale: 'standard',
        },
        {
          id: `cb-${Date.now()}-2`,
          label: 'Home',
          action: 'Home',
          iconName: 'Home',
          colSpan: 2,
          rowSpan: 1,
          shape: 'pill',
          finish: 'primary',
          display: 'icon-label',
          sizeScale: 'standard',
        },
        {
          id: `cb-${Date.now()}-3`,
          label: 'Mute',
          action: 'VolumeMute',
          iconName: 'VolumeX',
          colSpan: 1,
          rowSpan: 1,
          shape: 'circle',
          finish: 'muted',
          display: 'icon-only',
          sizeScale: 'standard',
        },
      ],
    };
    setCustomBoards((prev) => [...prev, blank]);
    setActiveCustomBoardId(blank.id);
  };

  const handleDuplicateCustomBoard = () => {
    const cloned: CustomRemoteBoard = {
      ...activeCustomBoard,
      id: `custom-board-${Date.now()}`,
      name: `${activeCustomBoard.name} Copy`,
      isPreset: false,
      buttons: activeCustomBoard.buttons.map((b) => ({
        ...b,
        id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      })),
    };
    setCustomBoards((prev) => [...prev, cloned]);
    setActiveCustomBoardId(cloned.id);
  };

  const handleResetCustomBoard = () => {
    const preset = PRESET_CUSTOM_BOARDS.find((p) => p.id === activeCustomBoard.id);
    if (!preset) return;
    setCustomBoards((prev) => prev.map((b) => (b.id === preset.id ? preset : b)));
  };

  const handleDeleteCustomBoard = (boardId: string) => {
    setCustomBoards((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((b) => b.id !== boardId);
      if (activeCustomBoardId === boardId && next[0]) {
        setActiveCustomBoardId(next[0].id);
      }
      return next;
    });
  };

  const handleImportCustomBoard = (board: CustomRemoteBoard) => {
    setCustomBoards((prev) => [...prev, board]);
    setActiveCustomBoardId(board.id);
  };

  const handleUpdateCustomBoard = (boardId: string, patch: Partial<CustomRemoteBoard>) => {
    setCustomBoards((prev) => prev.map((b) => (b.id === boardId ? { ...b, ...patch } : b)));
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-[#0B0D10] text-zinc-900 dark:text-zinc-100">
      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onScanWifi={() => {
          void handleScanWifi();
          if (activeSection !== 'devices') setActiveSection('devices');
        }}
        isScanning={isScanning}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-10">
        {activeSection === 'remote' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Connected Wi-Fi TVs, Live Screen OSD & Voice Remote Control */}
            <div className="lg:col-span-4 flex flex-col gap-6 order-2 lg:order-1">
              <TvMonitorPanel
                devices={devices}
                activeDevice={activeDevice}
                activeCodeBank={activeCodeBank}
                onSelectDevice={setActiveDeviceId}
                onSendText={(txt) => void handleSendTextToTv(txt)}
                onSearchStream={(q, act) => void handleSearchStream(q, act)}
                onOpenOnnCodes={() => setActiveSection('onn-codes')}
                onOpenDevices={() => setActiveSection('devices')}
              />
              <VoiceControlPanel onExecuteParsedCommand={(parsed) => void handleExecuteVoiceCommand(parsed)} />
              <AndroidInstallCard
                hapticsEnabled={hapticsEnabled}
                onToggleHaptics={() => setHapticsEnabled((h) => !h)}
              />
            </div>

            {/* Center Focal Anchor: Tactile Hardware Remote Chassis */}
            <div className="lg:col-span-4 order-1 lg:order-2">
              <RemoteChassis
                device={activeDevice}
                layout={activeLayout}
                macros={macros}
                mode={remoteMode}
                selectedWidgetId={selectedWidgetId}
                isTransmitting={isTransmitting}
                onModeChange={(nextMode) => {
                  setRemoteMode(nextMode);
                  if (nextMode !== 'customize') setSelectedWidgetId(null);
                }}
                onDispatchAction={handleDispatchRemoteAction}
                onSelectWidget={setSelectedWidgetId}
                onMoveWidget={handleMoveWidget}
                onRemoveWidget={handleRemoveWidget}
                onOpenPaletteModal={() => setIsPaletteOpen(true)}
              />
            </div>

            {/* Right Column: Button Layout Studio, Macros & Signal Telemetry */}
            <div className="lg:col-span-4 order-3">
              <LayoutCustomizerPanel
                layouts={layouts}
                activeLayout={activeLayout}
                activeDevice={activeDevice}
                activeCodeBank={activeCodeBank}
                macros={macros}
                mode={remoteMode}
                selectedWidgetId={selectedWidgetId}
                logs={logs}
                isDark={isDark}
                onToggleTheme={() => setIsDark((d) => !d)}
                onSelectLayout={handleSelectLayout}
                onDuplicateLayout={handleDuplicateLayout}
                onResetLayout={handleResetLayout}
                onRenameLayout={handleRenameLayout}
                onUpdateLayoutAppearance={handleUpdateLayoutAppearance}
                onAddWidget={handleAddWidget}
                onUpdateWidget={handleUpdateWidget}
                onTriggerMacro={(macro) => void runMacroSequence(macro, activeDevice.id)}
                onToggleEditMode={() =>
                  setRemoteMode((m) => (m === 'customize' ? 'buttons' : 'customize'))
                }
              />
            </div>
          </div>
        )}

        {activeSection === 'custom-remote' && (
          <CustomUniversalRemote
            boards={customBoards}
            activeBoard={activeCustomBoard}
            devices={devices}
            activeDevice={activeDevice}
            activeCodeBank={activeCodeBank}
            macros={macros}
            isTransmitting={isTransmitting}
            onSelectDevice={setActiveDeviceId}
            onSelectBoard={setActiveCustomBoardId}
            onCreateBlankBoard={handleCreateBlankCustomBoard}
            onDuplicateBoard={handleDuplicateCustomBoard}
            onResetBoard={handleResetCustomBoard}
            onDeleteBoard={handleDeleteCustomBoard}
            onImportBoard={handleImportCustomBoard}
            onUpdateBoard={handleUpdateCustomBoard}
            onDispatchAction={handleDispatchRemoteAction}
            onSearchStream={(q, act) => void handleSearchStream(q, act)}
            onSendText={(txt) => void handleSendTextToTv(txt)}
          />
        )}

        {activeSection === 'onn-codes' && (
          <OnnCodeDirectory
            activeDevice={activeDevice}
            onAssignCodeBank={handleAssignCodeBank}
            onTestAction={(action, bankId) => void dispatchCommandToDevice(activeDevice.id, action, bankId)}
          />
        )}

        {activeSection === 'devices' && (
          <DeviceManager
            devices={devices}
            activeDeviceId={activeDevice.id}
            layouts={layouts}
            discoveredDevices={discoveredDevices}
            isScanning={isScanning}
            scanMessage={scanMessage}
            vizioPairedDeviceIds={Object.keys(vizioAuthTokens)}
            onScanWifi={() => void handleScanWifi()}
            onSelectDevice={(id) => {
              setActiveDeviceId(id);
              setActiveSection('remote');
            }}
            onAddDevice={handleAddDevice}
            onRemoveDevice={handleRemoveDevice}
            onUpdateDevice={handleUpdateDevice}
            onSaveVizioAuthToken={(deviceId, token) => {
              setVizioAuthTokens((prev) => ({ ...prev, [deviceId]: token }));
              handleUpdateDevice(deviceId, { isVirtual: false, status: 'connected' });
            }}
          />
        )}

        {activeSection === 'macros' && (
          <MacroStudio
            macros={macros}
            activeDevice={activeDevice}
            runningMacroId={runningMacroId}
            runningStepIndex={runningStepIndex}
            onRunMacro={(macro) => void runMacroSequence(macro, activeDevice.id)}
            onSaveMacro={handleSaveMacro}
            onDeleteMacro={handleDeleteMacro}
            onPinMacroToRemote={handlePinMacroToRemote}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (<= 15% mobile height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-zinc-200 dark:border-white/10 bg-white/95 dark:bg-[#0B0D10]/95 backdrop-blur-md grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'remote', label: 'Remote', icon: LayoutGrid },
            { id: 'custom-remote', label: 'Custom', icon: Grid2x2 },
            { id: 'onn-codes', label: 'Onn Codes', icon: BookOpen },
            { id: 'devices', label: 'Devices', icon: Tv },
            { id: 'macros', label: 'Macros', icon: Zap },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-orange-500' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <PaletteModal
        isOpen={isPaletteOpen}
        macros={macros}
        onClose={() => setIsPaletteOpen(false)}
        onAddWidget={handleAddWidget}
      />
      <OfflineIndicator />
    </div>
  );
}
