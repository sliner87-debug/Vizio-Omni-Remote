import { Wifi } from 'lucide-react';

export type AppSection = 'remote' | 'custom-remote' | 'onn-codes' | 'devices' | 'macros';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onScanWifi: () => void;
  isScanning: boolean;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'remote', label: 'Remote' },
  { id: 'custom-remote', label: 'Custom Remote' },
  { id: 'onn-codes', label: 'Onn Codes' },
  { id: 'devices', label: 'Devices' },
  { id: 'macros', label: 'Macros' },
];

export function TopBar({ activeSection, onNavigate, onScanWifi, isScanning }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-[#0B0D10]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('remote')}
          className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-sm"
        >
          OmniCast Remote
        </button>

        {/* Zone 2: Clean single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-sm ${
                  isActive
                    ? 'text-zinc-900 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[15px] h-[2px] bg-orange-500"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onScanWifi}
            disabled={isScanning}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-orange-500 hover:bg-orange-600 active:scale-[0.98] text-white transition-all whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            <Wifi className={`w-3.5 h-3.5 ${isScanning ? 'animate-pulse' : ''}`} />
            <span>{isScanning ? 'Scanning Wi-Fi...' : 'Scan Wi-Fi'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
