import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  KeyRound,
  Plus,
  RefreshCw,
  Trash2,
  Tv,
  Wifi,
  XCircle,
} from 'lucide-react';
import { ONN_CODE_BANKS } from '../data/onnCodes';
import type { RemoteLayoutProfile, SmartTVDevice, TVBrand, TVProtocol } from '../types/remote';

interface TcpPingSample {
  seq: number;
  ok: boolean;
  hostReachable: boolean;
  portOpen: boolean;
  latencyMs: number | null;
  status: 'open' | 'refused' | 'timeout' | 'unreachable';
}

interface ConnectionTestResult {
  ok: boolean;
  reachable: boolean;
  hostReachable: boolean;
  portOpen: boolean;
  ip: string;
  port: number;
  attempts: number;
  received: number;
  packetLossPct: number;
  minMs: number | null;
  avgMs: number | null;
  maxMs: number | null;
  samples: TcpPingSample[];
  diagnostic: string;
  error?: string;
}

interface DiscoveredLanTV {
  ip: string;
  port: number;
  server: string;
  protocol: 'roku-ecp' | 'google-tv' | 'vizio-smartcast';
}

interface DeviceManagerProps {
  devices: SmartTVDevice[];
  activeDeviceId: string;
  layouts: RemoteLayoutProfile[];
  discoveredDevices: DiscoveredLanTV[];
  isScanning: boolean;
  scanMessage: string | null;
  vizioPairedDeviceIds: string[];
  onScanWifi: () => void;
  onSelectDevice: (deviceId: string) => void;
  onAddDevice: (device: Omit<SmartTVDevice, 'id' | 'state'>) => void;
  onRemoveDevice: (deviceId: string) => void;
  onUpdateDevice: (deviceId: string, patch: Partial<SmartTVDevice>) => void;
  onSaveVizioAuthToken: (deviceId: string, token: string) => void;
}

interface PendingPinSession {
  deviceId: string;
  vizioDeviceId: string;
  pairingReqToken: number;
  challengeType: number;
}

export function DeviceManager({
  devices,
  activeDeviceId,
  layouts,
  discoveredDevices,
  isScanning,
  scanMessage,
  vizioPairedDeviceIds,
  onScanWifi,
  onSelectDevice,
  onAddDevice,
  onRemoveDevice,
  onUpdateDevice,
  onSaveVizioAuthToken,
}: DeviceManagerProps) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState<TVBrand>('Onn.');
  const [model, setModel] = useState('55S4V1 (Onn. Powered by VIZIO 55" 4K)');
  const [ip, setIp] = useState('192.168.1.');
  const [port, setPort] = useState('7345');
  const [protocol, setProtocol] = useState<TVProtocol>('vizio-smartcast');
  const [room, setRoom] = useState('Living Room');
  const [codeBankId, setCodeBankId] = useState('onn-vizio-os');
  const [isVirtual, setIsVirtual] = useState(false);
  const [probeStatus, setProbeStatus] = useState<string | null>(null);
  const [isProbing, setIsProbing] = useState(false);

  // Vizio SmartCast 4-digit PIN pairing state per device
  const [pendingPin, setPendingPin] = useState<PendingPinSession | null>(null);
  const [pinCode, setPinCode] = useState('');
  const [pinStatusByDevice, setPinStatusByDevice] = useState<Record<string, string>>({});
  const [pinBusyDeviceId, setPinBusyDeviceId] = useState<string | null>(null);

  // Network latency Connection Test state per device and for manual IP form
  const [pingBusyDeviceId, setPingBusyDeviceId] = useState<string | null>(null);
  const [pingResultByDevice, setPingResultByDevice] = useState<Record<string, ConnectionTestResult>>({});
  const [isManualPinging, setIsManualPinging] = useState(false);
  const [manualPingResult, setManualPingResult] = useState<ConnectionTestResult | null>(null);

  const handleProtocolChange = (nextProtocol: TVProtocol) => {
    setProtocol(nextProtocol);
    if (nextProtocol === 'vizio-smartcast') {
      setPort('7345');
      setCodeBankId('onn-vizio-os');
      setModel('55S4V1 (Onn. Powered by VIZIO 55" 4K)');
    } else if (nextProtocol === 'roku-ecp') {
      setPort('8060');
      setCodeBankId('onn-roku-4k');
      setModel('100012587 (55" 4K Roku TV)');
    } else if (nextProtocol === 'google-tv') {
      setPort('6466');
      setCodeBankId('onn-google-tv');
      setModel('100135728 (Google TV)');
    } else {
      setPort('8060');
    }
  };

  const handleProbeIp = async () => {
    setIsProbing(true);
    setProbeStatus(null);
    try {
      const res = await fetch('/api/wifi/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip: ip.trim(),
          port: Number(port) || (protocol === 'vizio-smartcast' ? 7345 : 8060),
          protocol,
        }),
      });
      const data = await res.json();
      if (data.reachable) {
        setProbeStatus(
          `Found ${data.friendlyName || data.modelName || 'Smart TV'} over Wi-Fi${data.isOnn ? ' (Onn. Verified)' : ''}.`
        );
        if (data.friendlyName && !name.trim()) setName(data.friendlyName);
        if (data.modelName) setModel(data.modelName);
      } else {
        setProbeStatus(
          data.error ||
            data.message ||
            'No direct LAN response from this server host. You can still pair as a Wi-Fi target or enable Sandbox Simulation.'
        );
      }
    } catch {
      setProbeStatus('Probe timed out. You can still add the TV manually.');
    } finally {
      setIsProbing(false);
    }
  };

  const executeConnectionTest = async (
    targetIp: string,
    targetPort: number,
    targetProtocol: TVProtocol
  ): Promise<ConnectionTestResult> => {
    try {
      const res = await fetch('/api/wifi/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip: targetIp.trim(),
          port: targetPort,
          protocol: targetProtocol,
          attempts: 3,
        }),
      });
      const data = (await res.json()) as ConnectionTestResult;
      if (!res.ok) {
        return {
          ok: false,
          reachable: false,
          hostReachable: false,
          portOpen: false,
          ip: targetIp.trim(),
          port: targetPort,
          attempts: 3,
          received: 0,
          packetLossPct: 100,
          minMs: null,
          avgMs: null,
          maxMs: null,
          samples: [],
          diagnostic: data.error || 'Enter a valid private LAN IPv4 address (192.168.x.x, 10.x.x.x, or 172.16-31.x.x).',
        };
      }
      return data;
    } catch {
      return {
        ok: false,
        reachable: false,
        hostReachable: false,
        portOpen: false,
        ip: targetIp.trim(),
        port: targetPort,
        attempts: 3,
        received: 0,
        packetLossPct: 100,
        minMs: null,
        avgMs: null,
        maxMs: null,
        samples: [],
        diagnostic: 'Connection test request failed before reaching the local server.',
      };
    }
  };

  const handleRunDeviceConnectionTest = async (dev: SmartTVDevice) => {
    setPingBusyDeviceId(dev.id);
    const result = await executeConnectionTest(dev.ip, dev.port, dev.protocol);
    setPingResultByDevice((prev) => ({ ...prev, [dev.id]: result }));
    setPingBusyDeviceId(null);
  };

  const handleRunManualConnectionTest = async () => {
    setIsManualPinging(true);
    const targetPort = Number(port) || (protocol === 'vizio-smartcast' ? 7345 : 8060);
    const result = await executeConnectionTest(ip, targetPort, protocol);
    setManualPingResult(result);
    setIsManualPinging(false);
  };

  const handleRequestVizioPin = async (dev: SmartTVDevice) => {
    setPinBusyDeviceId(dev.id);
    setPinStatusByDevice((prev) => ({ ...prev, [dev.id]: 'Requesting 4-digit PIN on TV screen...' }));
    try {
      const res = await fetch('/api/wifi/vizio/pair/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip: dev.ip,
          port: dev.port || 7345,
          deviceName: 'OmniCast Remote',
        }),
      });
      const data = await res.json();
      if (data.ok && data.pairingReqToken !== undefined) {
        setPendingPin({
          deviceId: dev.id,
          vizioDeviceId: data.deviceId,
          pairingReqToken: Number(data.pairingReqToken),
          challengeType: Number(data.challengeType ?? 1),
        });
        setPinCode('');
        setPinStatusByDevice((prev) => ({
          ...prev,
          [dev.id]: 'Check your Onn. 55S4V1 screen and enter the 4-digit PIN below.',
        }));
      } else {
        setPinStatusByDevice((prev) => ({
          ...prev,
          [dev.id]: data.error || 'TV did not respond on port 7345.',
        }));
      }
    } catch {
      setPinStatusByDevice((prev) => ({
        ...prev,
        [dev.id]: 'Could not reach TV over local Wi-Fi.',
      }));
    } finally {
      setPinBusyDeviceId(null);
    }
  };

  const handleCompleteVizioPin = async (dev: SmartTVDevice) => {
    if (!pendingPin || pendingPin.deviceId !== dev.id) return;
    setPinBusyDeviceId(dev.id);
    try {
      const res = await fetch('/api/wifi/vizio/pair/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip: dev.ip,
          port: dev.port || 7345,
          deviceId: pendingPin.vizioDeviceId,
          pairingReqToken: pendingPin.pairingReqToken,
          challengeType: pendingPin.challengeType,
          pin: pinCode.trim(),
        }),
      });
      const data = await res.json();
      if (data.ok && data.authToken) {
        onSaveVizioAuthToken(dev.id, data.authToken);
        setPendingPin(null);
        setPinCode('');
        setPinStatusByDevice((prev) => ({
          ...prev,
          [dev.id]: 'Paired over Wi-Fi SmartCast! Commands will now transmit live to your TV.',
        }));
      } else {
        setPinStatusByDevice((prev) => ({
          ...prev,
          [dev.id]: data.error || 'PIN did not match. Try requesting a new PIN.',
        }));
      }
    } catch {
      setPinStatusByDevice((prev) => ({
        ...prev,
        [dev.id]: 'Pairing request failed. Check your TV Wi-Fi IP.',
      }));
    } finally {
      setPinBusyDeviceId(null);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !ip.trim()) return;
    onAddDevice({
      name: name.trim(),
      brand,
      model: model.trim() || `${brand} Smart TV`,
      ip: ip.trim(),
      port: Number(port) || (protocol === 'vizio-smartcast' ? 7345 : 8060),
      protocol,
      mac: '00:00:00:00:00:00',
      room: room.trim() || 'Room',
      isVirtual,
      status: 'connected',
      codeBankId,
      layoutId:
        protocol === 'vizio-smartcast'
          ? 'layout-onn-vizio-55s4v1'
          : layouts[0]?.id ?? 'layout-everyday',
    });
    setName('');
    setProbeStatus('Device added and ready for control.');
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8">
      {/* Page Title & Wi-Fi Discovery Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Wi-Fi Smart Devices
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            Control your Onn. Powered by VIZIO 55S4V1 over SmartCast (HTTPS :7345), discover Roku ECP & Google TV sets on local Wi-Fi, or pair by IP address.
          </p>
        </div>

        <button
          type="button"
          onClick={onScanWifi}
          disabled={isScanning}
          className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          <span>{isScanning ? 'Scanning Local Wi-Fi...' : 'Scan Local Wi-Fi'}</span>
        </button>
      </div>

      {scanMessage && (
        <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] px-4 py-3 text-xs text-zinc-700 dark:text-zinc-300 flex items-center justify-between gap-4">
          <span>{scanMessage}</span>
          <span className="font-mono text-zinc-500 dark:text-zinc-400 shrink-0">SmartCast :7345 · ECP :8060</span>
        </div>
      )}

      {/* Discovered LAN Devices (if any found) */}
      {discoveredDevices.length > 0 && (
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
            Discovered on Wi-Fi Network
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {discoveredDevices.map((d) => (
              <div
                key={`${d.ip}:${d.port}`}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {d.ip}:{d.port}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {d.protocol} · {d.server}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAddDevice({
                      name: d.protocol === 'vizio-smartcast' ? `Onn. VIZIO TV (${d.ip})` : `Wi-Fi TV (${d.ip})`,
                      brand: 'Onn.',
                      model: d.protocol === 'vizio-smartcast' ? '55S4V1 (Vizio OS)' : d.server,
                      ip: d.ip,
                      port: d.port,
                      protocol: d.protocol,
                      mac: 'LAN',
                      room: 'Living Room',
                      isVirtual: false,
                      status: 'connected',
                      codeBankId:
                        d.protocol === 'vizio-smartcast'
                          ? 'onn-vizio-os'
                          : d.protocol === 'roku-ecp'
                          ? 'onn-roku-4k'
                          : 'onn-google-tv',
                      layoutId:
                        d.protocol === 'vizio-smartcast'
                          ? 'layout-onn-vizio-55s4v1'
                          : layouts[0]?.id ?? 'layout-everyday',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-orange-500 text-white text-xs font-semibold shrink-0"
                >
                  Pair
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Paired Devices Grid + Manual Pair Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Paired Televisions & Receivers
          </h2>
          {devices.map((dev) => {
            const isActive = dev.id === activeDeviceId;
            const isVizio = dev.protocol === 'vizio-smartcast';
            const isVizioPaired = vizioPairedDeviceIds.includes(dev.id);
            const hasPendingPin = pendingPin?.deviceId === dev.id;
            const pinStatus = pinStatusByDevice[dev.id];

            return (
              <div
                key={dev.id}
                className={`rounded-2xl border p-5 bg-white dark:bg-[#13161B] transition-colors ${
                  isActive ? 'border-orange-500/60' : 'border-zinc-200 dark:border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                      <Tv className="w-5 h-5 text-orange-500" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {dev.name}
                        </h3>
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {dev.brand} · {dev.model} · {dev.room}
                      </div>
                      <div className="font-mono text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                        {dev.ip}:{dev.port} · {dev.protocol} · {dev.isVirtual ? 'Interactive Sandbox' : 'Direct Wi-Fi LAN'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleRunDeviceConnectionTest(dev)}
                      disabled={pingBusyDeviceId === dev.id}
                      className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 text-xs font-semibold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Activity className={`w-3.5 h-3.5 text-orange-500 ${pingBusyDeviceId === dev.id ? 'animate-pulse' : ''}`} />
                      <span>{pingBusyDeviceId === dev.id ? 'Pinging...' : 'Connection Test'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectDevice(dev.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" />}
                      <span>{isActive ? 'Active Target' : 'Control TV'}</span>
                    </button>

                    {devices.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveDevice(dev.id)}
                        aria-label={`Remove ${dev.name}`}
                        className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-500 hover:text-red-500 hover:border-red-500/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Network Latency Connection Test Result */}
                {pingResultByDevice[dev.id] && (() => {
                  const ping = pingResultByDevice[dev.id];
                  return (
                    <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-white/5 flex flex-col gap-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-semibold">
                          {ping.portOpen ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span className="text-emerald-600 dark:text-emerald-400">
                                Port {ping.port} Open · Connected
                              </span>
                            </>
                          ) : ping.hostReachable ? (
                            <>
                              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                              <span className="text-amber-600 dark:text-amber-400">
                                Host Reachable · Port {ping.port} Closed
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                              <span className="text-red-600 dark:text-red-400">
                                Unreachable / Timed Out
                              </span>
                            </>
                          )}
                        </div>

                        <div className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                          <span>Avg: {ping.avgMs !== null ? `${ping.avgMs} ms` : '—'}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Min/Max:{' '}
                            {ping.minMs !== null && ping.maxMs !== null
                              ? `${ping.minMs}/${ping.maxMs} ms`
                              : '—'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Loss: {ping.packetLossPct}%</span>
                        </div>
                      </div>

                      {ping.samples.length > 0 && (
                        <div className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-2">
                          {ping.samples.map((s) => (
                            <span key={s.seq}>
                              #{s.seq}:{' '}
                              {s.latencyMs !== null
                                ? `${s.latencyMs} ms (${s.status})`
                                : s.status}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {ping.diagnostic}
                      </p>
                    </div>
                  );
                })()}

                {/* Per-TV Code Bank & Layout Assignment */}
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-white/5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Assigned Onn. / TV Code Bank
                    </label>
                    <select
                      value={dev.codeBankId}
                      onChange={(e) => {
                        const bank = ONN_CODE_BANKS.find((b) => b.id === e.target.value);
                        onUpdateDevice(dev.id, {
                          codeBankId: e.target.value,
                          protocol: bank?.protocol ?? dev.protocol,
                          port: bank?.defaultPort ?? dev.port,
                        });
                      }}
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs font-medium"
                    >
                      {ONN_CODE_BANKS.map((bank) => (
                        <option key={bank.id} value={bank.id}>
                          {bank.name} ({bank.fourDigitCodes[0]})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Default Remote Button Layout
                    </label>
                    <select
                      value={dev.layoutId}
                      onChange={(e) => onUpdateDevice(dev.id, { layoutId: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-xs font-medium"
                    >
                      {layouts.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Vizio SmartCast Local Wi-Fi IP & 4-Digit PIN Pairing */}
                {isVizio && (
                  <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-white/5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        <KeyRound className="w-3.5 h-3.5 text-orange-500" />
                        <span>Vizio SmartCast Wi-Fi Pairing (Port {dev.port})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateDevice(dev.id, { isVirtual: !dev.isVirtual })}
                        className="text-[11px] font-medium text-orange-600 dark:text-orange-400 hover:underline"
                      >
                        {dev.isVirtual ? 'Switch to Direct LAN' : 'Switch to Sandbox'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={dev.ip}
                        onChange={(e) => onUpdateDevice(dev.id, { ip: e.target.value })}
                        placeholder="TV Wi-Fi IP (e.g. 192.168.1.50)"
                        aria-label={`Wi-Fi IP address for ${dev.name}`}
                        className="flex-1 min-w-[160px] h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRequestVizioPin(dev)}
                        disabled={pinBusyDeviceId === dev.id}
                        className="h-9 px-3 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shrink-0 disabled:opacity-60"
                      >
                        {pinBusyDeviceId === dev.id
                          ? 'Contacting TV...'
                          : isVizioPaired
                          ? 'Re-Pair PIN'
                          : 'Request TV PIN'}
                      </button>
                    </div>

                    {hasPendingPin && (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={pinCode}
                          onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="4-digit TV PIN"
                          aria-label="4-digit TV pairing PIN"
                          className="w-36 h-9 px-2.5 rounded-lg border border-orange-500/40 bg-zinc-50 dark:bg-[#0B0D10] font-mono text-sm tracking-widest text-center"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCompleteVizioPin(dev)}
                          disabled={pinCode.length !== 4 || pinBusyDeviceId === dev.id}
                          className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40"
                        >
                          Confirm PIN
                        </button>
                      </div>
                    )}

                    {pinStatus && (
                      <div className="text-[11px] text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-[#0B0D10] border border-zinc-200 dark:border-white/10 rounded-lg px-2.5 py-2">
                        {pinStatus}
                      </div>
                    )}
                    {isVizioPaired && !pinStatus && (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        SmartCast session paired for this browser session.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Manual Wi-Fi Pairing Form */}
        <form
          onSubmit={handleAddSubmit}
          className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-5 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-orange-500" />
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Pair Smart TV by IP Address
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Wi-Fi IP Address
              </label>
              <input
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="192.168.1.45"
                required
                className="w-full h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Port
              </label>
              <input
                type="text"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="7345"
                className="w-full h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleProbeIp}
              disabled={isProbing}
              className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#1B2028] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/10"
            >
              {isProbing ? 'Querying TV...' : 'Query TV Info'}
            </button>

            <button
              type="button"
              onClick={() => void handleRunManualConnectionTest()}
              disabled={isManualPinging}
              className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#1B2028] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-orange-500/50 inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Activity className={`w-3.5 h-3.5 text-orange-500 ${isManualPinging ? 'animate-pulse' : ''}`} />
              <span>{isManualPinging ? 'Pinging...' : 'Connection Test'}</span>
            </button>
          </div>

          {probeStatus && (
            <div className="text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-[#0B0D10] border border-zinc-200 dark:border-white/10 rounded-lg p-2.5">
              {probeStatus}
            </div>
          )}

          {manualPingResult && (
            <div className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#0B0D10] border border-zinc-200 dark:border-white/10 rounded-lg p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  {manualPingResult.portOpen ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Port {manualPingResult.port} Open
                      </span>
                    </>
                  ) : manualPingResult.hostReachable ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-amber-600 dark:text-amber-400">
                        Host Up · Port Closed
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      <span className="text-red-600 dark:text-red-400">Timed Out</span>
                    </>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
                  {manualPingResult.avgMs !== null ? `${manualPingResult.avgMs} ms avg` : 'No reply'} · Loss {manualPingResult.packetLossPct}%
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {manualPingResult.diagnostic}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                TV Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Onn. VIZIO 55S4V1"
                required
                className="w-full h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Room
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Living Room"
                className="w-full h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Brand
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value as TVBrand)}
                className="w-full h-10 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
              >
                {(['Onn.', 'Vizio', 'Samsung', 'LG', 'Sony', 'TCL', 'Hisense'] as TVBrand[]).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Wi-Fi Protocol
              </label>
              <select
                value={protocol}
                onChange={(e) => handleProtocolChange(e.target.value as TVProtocol)}
                className="w-full h-10 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
              >
                <option value="vizio-smartcast">Vizio SmartCast (Onn. Powered by VIZIO)</option>
                <option value="roku-ecp">Roku ECP (Onn. Roku TV)</option>
                <option value="google-tv">Google TV / Android TV</option>
                <option value="onn-ir-bridge">Onn. Wi-Fi IR Bridge</option>
                <option value="samsung-tizen">Samsung Tizen WS</option>
                <option value="lg-webos">LG webOS SSAP</option>
                <option value="sony-ircc">Sony Bravia IRCC</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Preprogrammed Onn. / Universal Code Bank
            </label>
            <select
              value={codeBankId}
              onChange={(e) => setCodeBankId(e.target.value)}
              className="w-full h-10 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm"
            >
              {ONN_CODE_BANKS.map((bank) => (
                <option key={bank.id} value={bank.id}>
                  {bank.name} (Code {bank.fourDigitCodes[0]})
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isVirtual}
              onChange={(e) => setIsVirtual(e.target.checked)}
              className="rounded border-zinc-300 text-orange-500 focus:ring-orange-500"
            />
            <span>Run in Interactive Sandbox Mode (simulate screen state without physical LAN TV)</span>
          </label>

          <button
            type="submit"
            className="h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Save & Connect TV</span>
          </button>
        </form>
      </div>
    </div>
  );
}
