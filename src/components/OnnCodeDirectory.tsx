import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Radio, Search, Zap } from 'lucide-react';
import { BASE_ONN_COMMANDS, ONN_CODE_BANKS, ONN_TV_MODELS } from '../data/onnCodes';
import type { OnnCodeBank, RemoteActionKey, SmartTVDevice } from '../types/remote';

interface OnnCodeDirectoryProps {
  activeDevice: SmartTVDevice;
  onAssignCodeBank: (deviceId: string, codeBankId: string) => void;
  onTestAction: (action: RemoteActionKey, codeBankId: string) => void;
}

type SeriesFilter = 'All' | OnnCodeBank['series'];

export function OnnCodeDirectory({
  activeDevice,
  onAssignCodeBank,
  onTestAction,
}: OnnCodeDirectoryProps) {
  const [query, setQuery] = useState('');
  const [seriesFilter, setSeriesFilter] = useState<SeriesFilter>('All');
  const [expandedBankId, setExpandedBankId] = useState<string | null>(activeDevice.codeBankId);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredBanks = ONN_CODE_BANKS.filter((bank) => {
    if (seriesFilter !== 'All' && bank.series !== seriesFilter) return false;
    if (!normalizedQuery) return true;
    const bankMatch =
      bank.name.toLowerCase().includes(normalizedQuery) ||
      bank.series.toLowerCase().includes(normalizedQuery) ||
      bank.customCode.toLowerCase().includes(normalizedQuery) ||
      bank.fourDigitCodes.some((c) => c.includes(normalizedQuery)) ||
      bank.fiveDigitCodes.some((c) => c.includes(normalizedQuery));
    const modelMatch = ONN_TV_MODELS.some(
      (m) =>
        m.codeBankId === bank.id &&
        (m.modelNumber.toLowerCase().includes(normalizedQuery) ||
          m.name.toLowerCase().includes(normalizedQuery) ||
          m.primaryFourDigit.includes(normalizedQuery) ||
          m.primaryFiveDigit.includes(normalizedQuery))
    );
    return bankMatch || modelMatch;
  });

  const filteredModels = ONN_TV_MODELS.filter((model) => {
    if (seriesFilter !== 'All' && model.series !== seriesFilter) return false;
    if (!normalizedQuery) return true;
    return (
      model.modelNumber.toLowerCase().includes(normalizedQuery) ||
      model.name.toLowerCase().includes(normalizedQuery) ||
      model.primaryFourDigit.includes(normalizedQuery) ||
      model.primaryFiveDigit.includes(normalizedQuery) ||
      model.screenSize.toLowerCase().includes(normalizedQuery)
    );
  });

  const sampleKeys: RemoteActionKey[] = [
    'Power',
    'PowerOn',
    'PowerOff',
    'VolumeUp',
    'VolumeDown',
    'VolumeMute',
    'Up',
    'Down',
    'Left',
    'Right',
    'Select',
    'Back',
    'Home',
    'Info',
    'InputHDMI1',
    'InputHDMI2',
    'InputHDMI3',
    'InputTuner',
    'Play',
    'ChannelUp',
    'ChannelDown',
    'ClosedCaptions',
  ];

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-8">
      {/* Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Preprogrammed Onn Brand Smart TV Codes
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
            Every Onn. Powered by VIZIO (55S4V1), Roku TV, Google TV, 4K UHD LED, Classic ONA series, and Soundbar code set is built in for immediate Wi-Fi SmartCast, ECP, and IR-bridge control.
          </p>
        </div>

        <div className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
          Active TV: <span className="font-semibold text-zinc-900 dark:text-zinc-100">{activeDevice.name}</span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#13161B] border border-zinc-200 dark:border-white/10">
          {(['All', 'Vizio OS', 'Roku TV', 'Google TV', '4K UHD', 'Classic LED', 'Audio'] as SeriesFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSeriesFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                seriesFilter === tab
                  ? 'bg-white dark:bg-[#1E232B] text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search model (55S4V1) or code (1758)..."
            aria-label="Search Onn TV models and codes"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Code Banks Grid */}
      <section>
        <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Onn. Preprogrammed Code Banks
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredBanks.map((bank) => {
            const isAssigned = activeDevice.codeBankId === bank.id;
            const isExpanded = expandedBankId === bank.id;
            return (
              <div
                key={bank.id}
                className={`rounded-2xl border p-5 bg-white dark:bg-[#13161B] transition-colors ${
                  isAssigned
                    ? 'border-orange-500/60'
                    : 'border-zinc-200 dark:border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                      {bank.series} · {bank.irProtocol} · Port {bank.defaultPort}
                    </div>
                    <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {bank.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAssignCodeBank(activeDevice.id, bank.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      isAssigned
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-orange-500 hover:bg-orange-600 text-white'
                    }`}
                  >
                    {isAssigned ? <Check className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                    <span>{isAssigned ? 'Active on TV' : 'Bind to TV'}</span>
                  </button>
                </div>

                <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {bank.description}
                </p>

                {/* Universal 4-Digit / 5-Digit / Custom Code Summary */}
                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-white/5 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">4-Digit Codes</div>
                    <div className="font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                      {bank.fourDigitCodes.join(', ')}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">5-Digit Codes</div>
                    <div className="font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                      {bank.fiveDigitCodes.slice(0, 3).join(', ')}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">NEC Header</div>
                    <div className="font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                      {bank.customCode}
                    </div>
                  </div>
                </div>

                {/* Test Pulse & Expand Matrix Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTestAction('Power', bank.id)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 text-xs font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5"
                    >
                      <Radio className="w-3 h-3 text-orange-500" />
                      <span>Test Power</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTestAction('VolumeUp', bank.id)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 text-xs font-medium text-zinc-800 dark:text-zinc-200"
                    >
                      Test Vol +
                    </button>
                    <button
                      type="button"
                      onClick={() => onTestAction('VolumeMute', bank.id)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 text-xs font-medium text-zinc-800 dark:text-zinc-200"
                    >
                      Test Mute
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedBankId(isExpanded ? null : bank.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-orange-500"
                  >
                    <span>{isExpanded ? 'Hide Keymap' : 'View Keymap'}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Expanded Keymap Table */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-white/10 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-white/10">
                          <th className="pb-2 font-medium">Function</th>
                          <th className="pb-2 font-medium">
                            {bank.protocol === 'vizio-smartcast' ? 'SmartCast CS/Code' : 'Roku ECP'}
                          </th>
                          <th className="pb-2 font-medium">Android Key</th>
                          <th className="pb-2 font-medium text-right">NEC Frame</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                        {sampleKeys.map((keyName) => {
                          const def = BASE_ONN_COMMANDS[keyName];
                          const mapped = bank.commands[keyName];
                          const vizioKey = mapped?.vizioKey ?? def.vizioKey;
                          return (
                            <tr key={keyName} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                              <td className="py-1.5 font-medium text-zinc-900 dark:text-zinc-100">
                                {def.label}
                              </td>
                              <td className="py-1.5 font-mono text-zinc-600 dark:text-zinc-300">
                                {bank.protocol === 'vizio-smartcast' && vizioKey
                                  ? `CS:${vizioKey.codeset} / C:${vizioKey.code}`
                                  : mapped?.ecpKey ?? def.ecpKey}
                              </td>
                              <td className="py-1.5 font-mono text-zinc-500 dark:text-zinc-400">
                                {mapped?.androidKeyCode ?? def.androidKeyCode}
                              </td>
                              <td className="py-1.5 font-mono tabular-nums text-right text-orange-600 dark:text-orange-400">
                                {mapped?.necHex ?? def.necHex}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported Onn Model Lookup Table */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            Onn. TV & Streaming Model Lookup
          </h2>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            {filteredModels.length} preprogrammed models
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400">
                <th className="py-2.5 pr-4 font-medium">Model Number</th>
                <th className="py-2.5 pr-4 font-medium">Device Description</th>
                <th className="py-2.5 pr-4 font-medium">Series</th>
                <th className="py-2.5 pr-4 font-medium">4-Digit</th>
                <th className="py-2.5 pr-4 font-medium">5-Digit</th>
                <th className="py-2.5 font-medium text-right">Setup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
              {filteredModels.map((model) => {
                const isBound = activeDevice.codeBankId === model.codeBankId;
                return (
                  <tr key={model.modelNumber} className="hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-4 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                      {model.modelNumber}
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-700 dark:text-zinc-300">
                      {model.name} <span className="text-zinc-400">({model.yearRange})</span>
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {model.series} · {model.wifiCapable ? 'Wi-Fi' : 'IR Bridge'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                      {model.primaryFourDigit}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                      {model.primaryFiveDigit}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onAssignCodeBank(activeDevice.id, model.codeBankId)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                          isBound
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90'
                        }`}
                      >
                        {isBound ? 'Applied' : 'Apply Code'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
