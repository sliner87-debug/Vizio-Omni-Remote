import { useState } from 'react';
import { Search, Send } from 'lucide-react';
import type { RemoteActionKey } from '../types/remote';

interface StreamSearchBoxProps {
  onSearchStream: (query: string, streamAction: RemoteActionKey) => void;
  onSendTextOnly?: (text: string) => void;
  lastCodeSent?: string;
}

const STREAM_TARGETS: Array<{
  action: RemoteActionKey;
  label: string;
  placeholder: string;
}> = [
  { action: 'AppYouTube', label: 'YouTube', placeholder: 'Search YouTube videos or channels...' },
  { action: 'AppNetflix', label: 'Netflix', placeholder: 'Search Netflix movies or series...' },
  { action: 'AppPrime', label: 'Prime', placeholder: 'Search Prime Video titles...' },
  { action: 'AppDisney', label: 'Disney+', placeholder: 'Search Disney+ movies or shows...' },
  { action: 'AppHulu', label: 'Hulu', placeholder: 'Search Hulu shows or live TV...' },
  { action: 'AppTubi', label: 'Tubi', placeholder: 'Search free movies on Tubi...' },
  { action: 'AppWatchFree', label: 'WatchFree+', placeholder: 'Search WatchFree+ channels...' },
  { action: 'Search', label: 'All TV', placeholder: 'Search across all TV streams...' },
];

export function StreamSearchBox({
  onSearchStream,
  onSendTextOnly,
  lastCodeSent,
}: StreamSearchBoxProps) {
  const [query, setQuery] = useState('');
  const [selectedTarget, setSelectedTarget] = useState<RemoteActionKey>('AppYouTube');
  const [recentQueries, setRecentQueries] = useState<Array<{ query: string; target: RemoteActionKey }>>([]);

  const activeTarget =
    STREAM_TARGETS.find((t) => t.action === selectedTarget) ?? STREAM_TARGETS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onSearchStream(trimmed, selectedTarget);
    setRecentQueries((prev) => {
      const deduped = prev.filter(
        (item) => !(item.query.toLowerCase() === trimmed.toLowerCase() && item.target === selectedTarget)
      );
      return [{ query: trimmed, target: selectedTarget }, ...deduped].slice(0, 4);
    });
    setQuery('');
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Search className="w-4 h-4 text-orange-500 shrink-0" />
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            Search YouTube &amp; Streams
          </h2>
        </div>
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
          {activeTarget.label}
        </span>
      </div>

      {/* Stream Platform Selector */}
      <div className="flex flex-wrap gap-1 mb-3">
        {STREAM_TARGETS.map((target) => {
          const isSelected = selectedTarget === target.action;
          return (
            <button
              key={target.action}
              type="button"
              onClick={() => setSelectedTarget(target.action)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-orange-500 text-white'
                  : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {target.label}
            </button>
          );
        })}
      </div>

      {/* Search Text Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={activeTarget.placeholder}
          aria-label="Search YouTube and other streaming apps"
          className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
        <button
          type="submit"
          disabled={!query.trim()}
          className="h-10 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search</span>
        </button>
        {onSendTextOnly && (
          <button
            type="button"
            disabled={!query.trim()}
            title="Type text directly into active TV field without switching apps"
            aria-label="Type text directly on TV"
            onClick={() => {
              const trimmed = query.trim();
              if (!trimmed) return;
              onSendTextOnly(trimmed);
              setQuery('');
            }}
            className="h-10 px-2.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] text-zinc-700 dark:text-zinc-200 hover:border-orange-500/50 text-xs font-medium inline-flex items-center justify-center disabled:opacity-40 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {/* Recent Stream Searches */}
      {recentQueries.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Recent:</span>
          {recentQueries.map((item, idx) => {
            const label = STREAM_TARGETS.find((t) => t.action === item.target)?.label ?? 'TV';
            return (
              <button
                key={`${item.target}-${item.query}-${idx}`}
                type="button"
                onClick={() => onSearchStream(item.query, item.target)}
                className="px-2 py-0.5 rounded-md border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 text-[11px] text-zinc-700 dark:text-zinc-300 truncate max-w-[160px]"
              >
                {label}: {item.query}
              </button>
            );
          })}
        </div>
      )}

      {lastCodeSent && (
        <div className="mt-2.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
          Last: {lastCodeSent}
        </div>
      )}
    </section>
  );
}
