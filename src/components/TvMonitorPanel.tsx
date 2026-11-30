import { Monitor, Power, Volume2, VolumeX } from 'lucide-react';
import type { OnnCodeBank, RemoteActionKey, SmartTVDevice } from '../types/remote';
import { StreamSearchBox } from './StreamSearchBox';

interface TvMonitorPanelProps {
  devices: SmartTVDevice[];
  activeDevice: SmartTVDevice;
  activeCodeBank: OnnCodeBank;
  onSelectDevice: (deviceId: string) => void;
  onSendText: (text: string) => void;
  onSearchStream: (query: string, streamAction: RemoteActionKey) => void;
  onOpenOnnCodes: () => void;
  onOpenDevices: () => void;
}

export function TvMonitorPanel({
  devices,
  activeDevice,
  activeCodeBank,
  onSelectDevice,
  onSendText,
  onSearchStream,
  onOpenOnnCodes,
  onOpenDevices,
}: TvMonitorPanelProps) {
  const { state } = activeDevice;

  return (
    <aside className="flex flex-col gap-6">
      {/* Device Switcher */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Connected Wi-Fi TVs
          </h2>
          <button
            type="button"
            onClick={onOpenDevices}
            className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline whitespace-nowrap shrink-0"
          >
            Manage
          </button>
        </div>

        <div className="flex flex-col divide-y divide-zinc-100 dark:divide-white/5">
          {devices.map((dev) => {
            const isSelected = dev.id === activeDevice.id;
            return (
              <button
                key={dev.id}
                type="button"
                onClick={() => onSelectDevice(dev.id)}
                className={`w-full text-left py-2.5 px-2.5 -mx-1 rounded-xl transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-zinc-100 dark:bg-white/[0.07]'
                    : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        dev.state.power && dev.status === 'connected'
                          ? 'bg-emerald-500'
                          : dev.status === 'standby' || !dev.state.power
                          ? 'bg-amber-500'
                          : 'bg-zinc-500'
                      }`}
                    />
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {dev.name}
                    </span>
                  </div>
                  <div className="mt-0.5 pl-4 text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate">
                    {dev.ip}:{dev.port} · {dev.isVirtual ? 'Sandbox' : 'LAN'}
                  </div>
                </div>
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 shrink-0">
                  {dev.state.power ? 'On' : 'Standby'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Smart TV Screen Monitor */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Live Display State
          </h2>
          <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
            {activeDevice.brand} {activeDevice.room}
          </span>
        </div>

        {/* Television Bezel Preview */}
        <div className="rounded-xl border border-zinc-800 bg-[#07090C] p-4 text-zinc-100 relative overflow-hidden">
          {state.power ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">{state.input}</span>
                <span className="font-mono tabular-nums">
                  {state.pictureMode}
                  {state.captions ? ' · CC' : ''}
                  {state.sleepMinutes > 0 ? ` · ${state.sleepMinutes}m` : ''}
                </span>
              </div>

              <div className="py-3 border-y border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-display font-semibold text-white truncate">
                    {state.currentApp}
                  </div>
                  <div className="text-xs text-zinc-400 truncate mt-0.5">
                    {state.osdNotice}
                  </div>
                </div>
                <Monitor className="w-6 h-6 text-orange-400 shrink-0" />
              </div>

              {/* Volume OSD Bar */}
              <div className="flex items-center gap-2.5">
                {state.muted ? (
                  <VolumeX className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-zinc-300 shrink-0" />
                )}
                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      state.muted ? 'bg-amber-500' : 'bg-orange-500'
                    }`}
                    style={{ width: `${state.muted ? 0 : state.volume}%` }}
                  />
                </div>
                <span className="text-xs font-mono tabular-nums text-zinc-300 w-8 text-right">
                  {state.muted ? 'MUTE' : state.volume}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-8 flex flex-col items-center justify-center text-center gap-2">
              <Power className="w-5 h-5 text-zinc-600" />
              <div className="text-xs font-medium text-zinc-400">Display in Standby</div>
              <div className="text-xs text-zinc-600">Press Power on remote to wake</div>
            </div>
          )}
        </div>

        {/* Active Onn Code Bank Summary */}
        <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-white/5 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <div className="text-zinc-500 dark:text-zinc-400 truncate">
              Code Bank: <span className="text-zinc-900 dark:text-zinc-200 font-medium">{activeCodeBank.name}</span>
            </div>
            <div className="font-mono text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
              4-Digit {activeCodeBank.fourDigitCodes[0]} · 5-Digit {activeCodeBank.fiveDigitCodes[0]} · {activeCodeBank.customCode}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOnnCodes}
            className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline whitespace-nowrap shrink-0"
          >
            Change
          </button>
        </div>
      </section>

      {/* Search YouTube & Other Streaming Apps + Direct TV Keyboard */}
      <StreamSearchBox
        onSearchStream={onSearchStream}
        onSendTextOnly={onSendText}
        lastCodeSent={state.lastCodeSent}
      />
    </aside>
  );
}
