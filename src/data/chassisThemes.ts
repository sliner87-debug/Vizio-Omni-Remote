import type { ChassisBackgroundTheme } from '../types/remote';

export interface ChassisAccentPreset {
  id: string;
  label: string;
  hex: string;
}

export const CHASSIS_ACCENT_PRESETS: ChassisAccentPreset[] = [
  { id: 'orange', label: 'Signal Orange', hex: '#F97316' },
  { id: 'sky', label: 'Electric Cyan', hex: '#0EA5E9' },
  { id: 'emerald', label: 'Matrix Green', hex: '#10B981' },
  { id: 'rose', label: 'Crimson Glow', hex: '#F43F5E' },
  { id: 'amber', label: 'Warm Amber', hex: '#F59E0B' },
  { id: 'indigo', label: 'Cobalt Blue', hex: '#6366F1' },
];

export interface ChassisThemeSpec {
  id: ChassisBackgroundTheme;
  label: string;
  swatchBg: string;
  swatchBorder: string;
  bodyClass: string;
  headerBorderClass: string;
  titleTextClass: string;
  mutedTextClass: string;
  keyClass: string;
  dpadWellClass: string;
  tabContainerClass: string;
  tabActiveClass: string;
  tabInactiveClass: string;
  touchpadSurfaceClass: string;
  streamingKeyClass: string;
  mutedKeyClass: string;
}

export const CHASSIS_BACKGROUND_THEMES: ChassisThemeSpec[] = [
  {
    id: 'studio',
    label: 'Auto Studio',
    swatchBg: 'linear-gradient(135deg, #F4F4F5 50%, #13161B 50%)',
    swatchBorder: '#71717A',
    bodyClass: 'border-zinc-300 dark:border-white/12 bg-white dark:bg-[#13161B]',
    headerBorderClass: 'border-zinc-100 dark:border-white/10',
    titleTextClass: 'text-zinc-600 dark:text-zinc-300',
    mutedTextClass: 'text-zinc-500 dark:text-zinc-400',
    keyClass:
      'bg-zinc-100 dark:bg-[#1B2028] text-zinc-900 dark:text-zinc-100 border-zinc-200 dark:border-white/10 hover:bg-zinc-200/70 dark:hover:bg-[#232934]',
    dpadWellClass: 'bg-zinc-100 dark:bg-[#1A1E26] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200',
    tabContainerClass: 'bg-zinc-100 dark:bg-[#0B0D10] border-zinc-200 dark:border-white/10',
    tabActiveClass: 'bg-white dark:bg-[#1E232B] text-zinc-900 dark:text-white shadow-sm',
    tabInactiveClass: 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200',
    touchpadSurfaceClass:
      'border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#0E1116] active:bg-zinc-200/70 dark:active:bg-[#161B23]',
    streamingKeyClass:
      'bg-zinc-900 dark:bg-[#1E232B] text-white border-zinc-700 dark:border-white/15 hover:bg-zinc-800 dark:hover:bg-[#252B35]',
    mutedKeyClass:
      'bg-zinc-200/80 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border-zinc-300/60 dark:border-white/10 hover:bg-zinc-200 dark:hover:bg-white/10',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    swatchBg: '#13161B',
    swatchBorder: '#3F3F46',
    bodyClass: 'border-white/12 bg-[#13161B] text-zinc-100',
    headerBorderClass: 'border-white/10',
    titleTextClass: 'text-zinc-300',
    mutedTextClass: 'text-zinc-400',
    keyClass: 'bg-[#1B2028] text-zinc-100 border-white/10 hover:bg-[#232934]',
    dpadWellClass: 'bg-[#1A1E26] border-white/10 text-zinc-200',
    tabContainerClass: 'bg-[#0B0D10] border-white/10',
    tabActiveClass: 'bg-[#1E232B] text-white shadow-sm',
    tabInactiveClass: 'text-zinc-400 hover:text-zinc-200',
    touchpadSurfaceClass: 'border-white/10 bg-[#0E1116] active:bg-[#161B23]',
    streamingKeyClass: 'bg-[#1E232B] text-white border-white/15 hover:bg-[#252B35]',
    mutedKeyClass: 'bg-white/[0.06] text-zinc-300 border-white/10 hover:bg-white/10',
  },
  {
    id: 'graphite',
    label: 'Graphite',
    swatchBg: '#222731',
    swatchBorder: '#52525B',
    bodyClass: 'border-white/15 bg-[#222731] text-zinc-100',
    headerBorderClass: 'border-white/12',
    titleTextClass: 'text-zinc-200',
    mutedTextClass: 'text-zinc-400',
    keyClass: 'bg-[#2C3340] text-zinc-100 border-white/12 hover:bg-[#353D4C]',
    dpadWellClass: 'bg-[#1D222B] border-white/12 text-zinc-200',
    tabContainerClass: 'bg-[#171B22] border-white/10',
    tabActiveClass: 'bg-[#2C3340] text-white shadow-sm',
    tabInactiveClass: 'text-zinc-400 hover:text-zinc-100',
    touchpadSurfaceClass: 'border-white/12 bg-[#1A1E26] active:bg-[#242A35]',
    streamingKeyClass: 'bg-[#29303D] text-white border-white/15 hover:bg-[#333C4B]',
    mutedKeyClass: 'bg-white/[0.08] text-zinc-200 border-white/12 hover:bg-white/14',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    swatchBg: '#0F172A',
    swatchBorder: '#334155',
    bodyClass: 'border-slate-700/60 bg-[#0F172A] text-slate-100',
    headerBorderClass: 'border-slate-700/60',
    titleTextClass: 'text-slate-300',
    mutedTextClass: 'text-slate-400',
    keyClass: 'bg-[#1E293B] text-slate-100 border-slate-700/70 hover:bg-[#273549]',
    dpadWellClass: 'bg-[#162033] border-slate-700/70 text-slate-200',
    tabContainerClass: 'bg-[#090E1A] border-slate-800',
    tabActiveClass: 'bg-[#1E293B] text-white shadow-sm',
    tabInactiveClass: 'text-slate-400 hover:text-slate-200',
    touchpadSurfaceClass: 'border-slate-700/70 bg-[#0B1120] active:bg-[#131C31]',
    streamingKeyClass: 'bg-[#1A2438] text-white border-slate-600/60 hover:bg-[#23314B]',
    mutedKeyClass: 'bg-slate-800/70 text-slate-300 border-slate-700/70 hover:bg-slate-800',
  },
  {
    id: 'titanium',
    label: 'Titanium',
    swatchBg: '#E4E4E7',
    swatchBorder: '#A1A1AA',
    bodyClass: 'border-zinc-400/70 bg-[#E4E4E7] text-zinc-900',
    headerBorderClass: 'border-zinc-300',
    titleTextClass: 'text-zinc-700',
    mutedTextClass: 'text-zinc-600',
    keyClass: 'bg-[#F4F4F5] text-zinc-900 border-zinc-300 hover:bg-white',
    dpadWellClass: 'bg-[#D4D4D8] border-zinc-400/60 text-zinc-800',
    tabContainerClass: 'bg-zinc-300/80 border-zinc-400/50',
    tabActiveClass: 'bg-white text-zinc-900 shadow-sm',
    tabInactiveClass: 'text-zinc-600 hover:text-zinc-900',
    touchpadSurfaceClass: 'border-zinc-300 bg-[#D4D4D8] active:bg-[#C7C7CC]',
    streamingKeyClass: 'bg-zinc-800 text-white border-zinc-700 hover:bg-zinc-700',
    mutedKeyClass: 'bg-zinc-300/80 text-zinc-800 border-zinc-400/60 hover:bg-zinc-300',
  },
  {
    id: 'ivory',
    label: 'Ivory',
    swatchBg: '#FAF9F6',
    swatchBorder: '#D6D3CD',
    bodyClass: 'border-stone-300 bg-[#FAF9F6] text-stone-900',
    headerBorderClass: 'border-stone-200',
    titleTextClass: 'text-stone-700',
    mutedTextClass: 'text-stone-500',
    keyClass: 'bg-[#F1EFEA] text-stone-900 border-stone-300/80 hover:bg-[#E7E4DC]',
    dpadWellClass: 'bg-[#EFECE6] border-stone-300 text-stone-800',
    tabContainerClass: 'bg-stone-200/80 border-stone-300/80',
    tabActiveClass: 'bg-white text-stone-900 shadow-sm',
    tabInactiveClass: 'text-stone-600 hover:text-stone-900',
    touchpadSurfaceClass: 'border-stone-300 bg-[#EFECE6] active:bg-[#E5E1D8]',
    streamingKeyClass: 'bg-stone-900 text-stone-50 border-stone-700 hover:bg-stone-800',
    mutedKeyClass: 'bg-stone-200/90 text-stone-700 border-stone-300 hover:bg-stone-300/70',
  },
];

export function getChassisThemeSpec(themeId?: ChassisBackgroundTheme): ChassisThemeSpec {
  return CHASSIS_BACKGROUND_THEMES.find((t) => t.id === themeId) ?? CHASSIS_BACKGROUND_THEMES[0];
}

export interface ResolvedChassisAccent {
  hex: string;
  contrastText: string;
  softBg: string;
  softBorder: string;
  glowShadow: string;
}

export function resolveChassisAccent(accent?: string): ResolvedChassisAccent {
  const preset = CHASSIS_ACCENT_PRESETS.find((p) => p.id === accent || p.hex.toLowerCase() === accent?.toLowerCase());
  const rawHex = preset ? preset.hex : accent && /^#[0-9a-fA-F]{6}$/.test(accent.trim()) ? accent.trim() : '#F97316';

  const r = parseInt(rawHex.slice(1, 3), 16);
  const g = parseInt(rawHex.slice(3, 5), 16);
  const b = parseInt(rawHex.slice(5, 7), 16);

  // Relative luminance check for WCAG AA button foreground contrast
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const contrastText = luminance > 0.62 ? '#09090B' : '#FFFFFF';

  return {
    hex: rawHex,
    contrastText,
    softBg: `rgba(${r}, ${g}, ${b}, 0.14)`,
    softBorder: `rgba(${r}, ${g}, ${b}, 0.36)`,
    glowShadow: `0 0 10px rgba(${r}, ${g}, ${b}, 0.85)`,
  };
}
