import type { CustomRemoteBoard, CustomRemoteButton, RemoteActionKey } from '../types/remote';

export interface CustomCatalogItem {
  category: 'power' | 'nav' | 'audio' | 'media' | 'input' | 'numpad' | 'apps';
  label: string;
  subLabel?: string;
  action: RemoteActionKey;
  iconName: string;
  colSpan: 1 | 2 | 3 | 4;
  rowSpan: 1 | 2 | 3;
  shape: CustomRemoteButton['shape'];
  finish: CustomRemoteButton['finish'];
}

export const CUSTOM_ICON_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'Power', label: 'Power' },
  { id: 'Home', label: 'Home' },
  { id: 'ArrowUp', label: 'Up' },
  { id: 'ArrowDown', label: 'Down' },
  { id: 'ArrowLeft', label: 'Left' },
  { id: 'ArrowRight', label: 'Right' },
  { id: 'CircleDot', label: 'OK / Dot' },
  { id: 'CornerDownLeft', label: 'Back / Return' },
  { id: 'Volume2', label: 'Vol +' },
  { id: 'Volume1', label: 'Vol -' },
  { id: 'VolumeX', label: 'Mute' },
  { id: 'ChevronUp', label: 'Ch +' },
  { id: 'ChevronDown', label: 'Ch -' },
  { id: 'Play', label: 'Play' },
  { id: 'Pause', label: 'Pause' },
  { id: 'Rewind', label: 'Rewind' },
  { id: 'FastForward', label: 'Forward' },
  { id: 'RotateCcw', label: 'Replay' },
  { id: 'Tv', label: 'TV / Input' },
  { id: 'Monitor', label: 'HDMI' },
  { id: 'Gamepad2', label: 'Console' },
  { id: 'Sliders', label: 'Picture' },
  { id: 'Speaker', label: 'Audio' },
  { id: 'Captions', label: 'Captions' },
  { id: 'Moon', label: 'Sleep' },
  { id: 'Search', label: 'Search' },
  { id: 'Asterisk', label: 'Menu' },
  { id: 'Hash', label: 'Number' },
  { id: 'Zap', label: 'Macro' },
];

export const CUSTOM_BUTTON_CATALOG: CustomCatalogItem[] = [
  { category: 'power', label: 'Power', action: 'Power', iconName: 'Power', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'danger' },
  { category: 'power', label: 'Power On', action: 'PowerOn', iconName: 'Power', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'emerald' },
  { category: 'power', label: 'Power Off', action: 'PowerOff', iconName: 'Power', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'danger' },
  { category: 'power', label: 'Sleep', action: 'Sleep', iconName: 'Moon', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'power', label: 'Search', action: 'Search', iconName: 'Search', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'default' },
  { category: 'power', label: 'Menu', action: 'Info', iconName: 'Asterisk', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'power', label: 'CC', action: 'ClosedCaptions', iconName: 'Captions', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default' },
  { category: 'power', label: 'Picture', action: 'PictureMode', iconName: 'Sliders', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },

  { category: 'nav', label: 'Home', action: 'Home', iconName: 'Home', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'primary' },
  { category: 'nav', label: 'Back', action: 'Back', iconName: 'CornerDownLeft', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'nav', label: 'Up', action: 'Up', iconName: 'ArrowUp', colSpan: 1, rowSpan: 1, shape: 'soft', finish: 'default' },
  { category: 'nav', label: 'Down', action: 'Down', iconName: 'ArrowDown', colSpan: 1, rowSpan: 1, shape: 'soft', finish: 'default' },
  { category: 'nav', label: 'Left', action: 'Left', iconName: 'ArrowLeft', colSpan: 1, rowSpan: 1, shape: 'soft', finish: 'default' },
  { category: 'nav', label: 'Right', action: 'Right', iconName: 'ArrowRight', colSpan: 1, rowSpan: 1, shape: 'soft', finish: 'default' },
  { category: 'nav', label: 'OK', action: 'Select', iconName: 'CircleDot', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'primary' },

  { category: 'audio', label: 'Vol +', action: 'VolumeUp', iconName: 'Volume2', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default' },
  { category: 'audio', label: 'Vol -', action: 'VolumeDown', iconName: 'Volume1', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default' },
  { category: 'audio', label: 'Mute', action: 'VolumeMute', iconName: 'VolumeX', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'muted' },
  { category: 'audio', label: 'Ch +', action: 'ChannelUp', iconName: 'ChevronUp', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default' },
  { category: 'audio', label: 'Ch -', action: 'ChannelDown', iconName: 'ChevronDown', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default' },
  { category: 'audio', label: 'Audio', action: 'AudioMode', iconName: 'Speaker', colSpan: 2, rowSpan: 1, shape: 'rounded', finish: 'default' },

  { category: 'media', label: 'Play/Pause', action: 'Play', iconName: 'Play', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'primary' },
  { category: 'media', label: 'Pause', action: 'Pause', iconName: 'Pause', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'media', label: 'Rewind', action: 'Rev', iconName: 'Rewind', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'media', label: 'Fast Fwd', action: 'Fwd', iconName: 'FastForward', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'media', label: '10s Back', action: 'InstantReplay', iconName: 'RotateCcw', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'default' },

  { category: 'input', label: 'Input', action: 'InputCycle', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'default' },
  { category: 'input', label: 'HDMI 1', action: 'InputHDMI1', iconName: 'Monitor', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default' },
  { category: 'input', label: 'HDMI 2', action: 'InputHDMI2', iconName: 'Monitor', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default' },
  { category: 'input', label: 'HDMI 3', action: 'InputHDMI3', iconName: 'Monitor', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default' },
  { category: 'input', label: 'AV In', action: 'InputAV1', iconName: 'Tv', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default' },
  { category: 'input', label: 'Live TV', action: 'InputTuner', iconName: 'Tv', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },

  { category: 'numpad', label: '1', action: 'Num1', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '2', action: 'Num2', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '3', action: 'Num3', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '4', action: 'Num4', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '5', action: 'Num5', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '6', action: 'Num6', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '7', action: 'Num7', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '8', action: 'Num8', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '9', action: 'Num9', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: '0', action: 'Num0', iconName: 'Hash', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default' },
  { category: 'numpad', label: 'Enter', action: 'Enter', iconName: 'CornerDownLeft', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'primary' },

  { category: 'apps', label: 'WatchFree+', action: 'AppWatchFree', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'amber' },
  { category: 'apps', label: 'Netflix', action: 'AppNetflix', iconName: 'Play', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'danger' },
  { category: 'apps', label: 'YouTube', action: 'AppYouTube', iconName: 'Play', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'dark-glass' },
  { category: 'apps', label: 'Prime Video', action: 'AppPrime', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'cobalt' },
  { category: 'apps', label: 'Disney+', action: 'AppDisney', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'cobalt' },
  { category: 'apps', label: 'Hulu', action: 'AppHulu', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'emerald' },
  { category: 'apps', label: 'Max', action: 'AppMax', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'cobalt' },
  { category: 'apps', label: 'Tubi', action: 'AppTubi', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'danger' },
];

export const PRESET_CUSTOM_BOARDS: CustomRemoteBoard[] = [
  {
    id: 'custom-board-omnigrid',
    name: 'OmniGrid Universal',
    description: 'Modular 4-column remote with circular, pill, and chamfered keys. Swap, resize, and reshape any button.',
    isPreset: true,
    columns: 4,
    chassisTheme: 'obsidian',
    chassisAccent: 'orange',
    chassisShape: 'rounded',
    gridGap: 'normal',
    keycapDepth: 'tactile',
    buttons: [
      { id: 'cb-1', label: 'Power', action: 'Power', iconName: 'Power', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'danger', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cb-2', label: 'Input', action: 'InputCycle', iconName: 'Tv', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-label', sizeScale: 'standard' },
      { id: 'cb-3', label: 'Mute', action: 'VolumeMute', iconName: 'VolumeX', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'muted', display: 'icon-only', sizeScale: 'standard' },

      { id: 'cb-4', label: 'Home', action: 'Home', iconName: 'Home', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'primary', display: 'icon-label', sizeScale: 'standard' },
      { id: 'cb-5', label: 'Back', action: 'Back', iconName: 'CornerDownLeft', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default', display: 'icon-label', sizeScale: 'standard' },
      { id: 'cb-6', label: 'Menu', action: 'Info', iconName: 'Asterisk', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default', display: 'icon-label', sizeScale: 'standard' },

      { id: 'cb-7', label: 'Vol +', action: 'VolumeUp', iconName: 'Volume2', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-label', sizeScale: 'standard' },
      { id: 'cb-8', label: 'Up', action: 'Up', iconName: 'ArrowUp', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cb-9', label: 'Ch +', action: 'ChannelUp', iconName: 'ChevronUp', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-label', sizeScale: 'standard' },

      { id: 'cb-10', label: 'Left', action: 'Left', iconName: 'ArrowLeft', colSpan: 1, rowSpan: 1, shape: 'soft', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cb-11', label: 'OK', action: 'Select', iconName: 'CircleDot', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'primary', display: 'label-only', sizeScale: 'large' },
      { id: 'cb-12', label: 'Right', action: 'Right', iconName: 'ArrowRight', colSpan: 1, rowSpan: 1, shape: 'soft', finish: 'default', display: 'icon-only', sizeScale: 'standard' },

      { id: 'cb-13', label: 'Vol -', action: 'VolumeDown', iconName: 'Volume1', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-label', sizeScale: 'standard' },
      { id: 'cb-14', label: 'Down', action: 'Down', iconName: 'ArrowDown', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cb-15', label: 'Ch -', action: 'ChannelDown', iconName: 'ChevronDown', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-label', sizeScale: 'standard' },

      { id: 'cb-16', label: 'Rewind', action: 'Rev', iconName: 'Rewind', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cb-17', label: 'Play / Pause', action: 'Play', iconName: 'Play', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'dark-glass', display: 'icon-label', sizeScale: 'standard' },
      { id: 'cb-18', label: 'Fwd', action: 'Fwd', iconName: 'FastForward', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default', display: 'icon-only', sizeScale: 'standard' },

      { id: 'cb-19', label: 'HDMI 1', action: 'InputHDMI1', iconName: 'Monitor', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'label-only', sizeScale: 'compact' },
      { id: 'cb-20', label: 'HDMI 2', action: 'InputHDMI2', iconName: 'Monitor', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'label-only', sizeScale: 'compact' },
      { id: 'cb-21', label: 'Picture', action: 'PictureMode', iconName: 'Sliders', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'label-only', sizeScale: 'compact' },
      { id: 'cb-22', label: 'CC', action: 'ClosedCaptions', iconName: 'Captions', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'label-only', sizeScale: 'compact' },

      { id: 'cb-23', label: 'Netflix', action: 'AppNetflix', iconName: 'Play', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'danger', display: 'label-only', sizeScale: 'standard' },
      { id: 'cb-24', label: 'YouTube', action: 'AppYouTube', iconName: 'Play', colSpan: 2, rowSpan: 1, shape: 'soft', finish: 'dark-glass', display: 'label-only', sizeScale: 'standard' },
    ],
  },
  {
    id: 'custom-board-bigkeys',
    name: 'Big Button Accessibility',
    description: 'High-visibility multi-row & wide keys built for effortless one-thumb control.',
    isPreset: true,
    columns: 4,
    chassisTheme: 'graphite',
    chassisAccent: 'emerald',
    chassisShape: 'ergonomic',
    gridGap: 'wide',
    keycapDepth: 'tactile',
    buttons: [
      { id: 'bk-1', label: 'Power', action: 'Power', iconName: 'Power', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'danger', display: 'icon-label', sizeScale: 'large' },
      { id: 'bk-2', label: 'Mute', action: 'VolumeMute', iconName: 'VolumeX', colSpan: 2, rowSpan: 1, shape: 'pill', finish: 'muted', display: 'icon-label', sizeScale: 'large' },

      { id: 'bk-3', label: 'Vol -', action: 'VolumeDown', iconName: 'Volume1', colSpan: 2, rowSpan: 2, shape: 'soft', finish: 'default', display: 'icon-label', sizeScale: 'large' },
      { id: 'bk-4', label: 'Vol +', action: 'VolumeUp', iconName: 'Volume2', colSpan: 2, rowSpan: 2, shape: 'soft', finish: 'emerald', display: 'icon-label', sizeScale: 'large' },

      { id: 'bk-5', label: 'Up', action: 'Up', iconName: 'ArrowUp', colSpan: 4, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-only', sizeScale: 'large' },
      { id: 'bk-6', label: 'Left', action: 'Left', iconName: 'ArrowLeft', colSpan: 1, rowSpan: 2, shape: 'rounded', finish: 'default', display: 'icon-only', sizeScale: 'large' },
      { id: 'bk-7', label: 'OK', action: 'Select', iconName: 'CircleDot', colSpan: 2, rowSpan: 2, shape: 'circle', finish: 'primary', display: 'label-only', sizeScale: 'large' },
      { id: 'bk-8', label: 'Right', action: 'Right', iconName: 'ArrowRight', colSpan: 1, rowSpan: 2, shape: 'rounded', finish: 'default', display: 'icon-only', sizeScale: 'large' },
      { id: 'bk-9', label: 'Down', action: 'Down', iconName: 'ArrowDown', colSpan: 4, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-only', sizeScale: 'large' },

      { id: 'bk-10', label: 'Back', action: 'Back', iconName: 'CornerDownLeft', colSpan: 2, rowSpan: 1, shape: 'rounded', finish: 'default', display: 'icon-label', sizeScale: 'large' },
      { id: 'bk-11', label: 'Home', action: 'Home', iconName: 'Home', colSpan: 2, rowSpan: 1, shape: 'rounded', finish: 'cobalt', display: 'icon-label', sizeScale: 'large' },
    ],
  },
  {
    id: 'custom-board-theater',
    name: 'Home Theater & AVR',
    description: 'Dedicated HDMI switching, Picture/DTS:X calibration, and tactile playback deck.',
    isPreset: true,
    columns: 4,
    chassisTheme: 'midnight',
    chassisAccent: 'sky',
    chassisShape: 'sharp',
    gridGap: 'tight',
    keycapDepth: 'flat',
    buttons: [
      { id: 'ht-1', label: 'Power', action: 'Power', iconName: 'Power', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'danger', display: 'icon-label', sizeScale: 'compact' },
      { id: 'ht-2', label: 'HDMI 1', subLabel: 'PS5', action: 'InputHDMI1', iconName: 'Gamepad2', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'cobalt', display: 'icon-label', sizeScale: 'compact' },
      { id: 'ht-3', label: 'HDMI 2', subLabel: 'Apple TV', action: 'InputHDMI2', iconName: 'Monitor', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'icon-label', sizeScale: 'compact' },
      { id: 'ht-4', label: 'eARC 3', subLabel: 'Soundbar', action: 'InputHDMI3', iconName: 'Speaker', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'icon-label', sizeScale: 'compact' },

      { id: 'ht-5', label: 'Picture', action: 'PictureMode', iconName: 'Sliders', colSpan: 2, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-label', sizeScale: 'standard' },
      { id: 'ht-6', label: 'DTS:X Audio', action: 'AudioMode', iconName: 'Speaker', colSpan: 2, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-label', sizeScale: 'standard' },

      { id: 'ht-7', label: 'Vol +', action: 'VolumeUp', iconName: 'Volume2', colSpan: 1, rowSpan: 2, shape: 'rounded', finish: 'primary', display: 'icon-label', sizeScale: 'standard' },
      { id: 'ht-8', label: 'Up', action: 'Up', iconName: 'ArrowUp', colSpan: 2, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'ht-9', label: 'Mute', action: 'VolumeMute', iconName: 'VolumeX', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'muted', display: 'icon-label', sizeScale: 'compact' },

      { id: 'ht-10', label: 'Left', action: 'Left', iconName: 'ArrowLeft', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'ht-11', label: 'OK', action: 'Select', iconName: 'CircleDot', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'primary', display: 'label-only', sizeScale: 'standard' },
      { id: 'ht-12', label: 'Right', action: 'Right', iconName: 'ArrowRight', colSpan: 1, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-only', sizeScale: 'standard' },

      { id: 'ht-13', label: 'Vol -', action: 'VolumeDown', iconName: 'Volume1', colSpan: 1, rowSpan: 2, shape: 'rounded', finish: 'default', display: 'icon-label', sizeScale: 'standard' },
      { id: 'ht-14', label: 'Down', action: 'Down', iconName: 'ArrowDown', colSpan: 2, rowSpan: 1, shape: 'chamfer', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'ht-15', label: 'Back', action: 'Back', iconName: 'CornerDownLeft', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'icon-label', sizeScale: 'compact' },

      { id: 'ht-16', label: '10s', action: 'InstantReplay', iconName: 'RotateCcw', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'default', display: 'icon-label', sizeScale: 'compact' },
      { id: 'ht-17', label: 'Play / Pause', action: 'Play', iconName: 'Play', colSpan: 1, rowSpan: 1, shape: 'rounded', finish: 'primary', display: 'icon-only', sizeScale: 'standard' },
      { id: 'ht-18', label: 'Home', action: 'Home', iconName: 'Home', colSpan: 1, rowSpan: 1, shape: 'square', finish: 'default', display: 'icon-label', sizeScale: 'compact' },
    ],
  },
  {
    id: 'custom-board-minimal-3col',
    name: 'Compact Streaming Stick',
    description: 'Sleek 3-column pill & circle layout inspired by modern streaming remotes.',
    isPreset: true,
    columns: 3,
    chassisTheme: 'titanium',
    chassisAccent: 'indigo',
    chassisShape: 'ergonomic',
    gridGap: 'normal',
    keycapDepth: 'tactile',
    buttons: [
      { id: 'cs-1', label: 'Power', action: 'Power', iconName: 'Power', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'danger', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-2', label: 'Search', action: 'Search', iconName: 'Search', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'primary', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-3', label: 'Mute', action: 'VolumeMute', iconName: 'VolumeX', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'muted', display: 'icon-only', sizeScale: 'standard' },

      { id: 'cs-4', label: 'Up', action: 'Up', iconName: 'ArrowUp', colSpan: 3, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-5', label: 'Left', action: 'Left', iconName: 'ArrowLeft', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-6', label: 'OK', action: 'Select', iconName: 'CircleDot', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'primary', display: 'label-only', sizeScale: 'standard' },
      { id: 'cs-7', label: 'Right', action: 'Right', iconName: 'ArrowRight', colSpan: 1, rowSpan: 1, shape: 'circle', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-8', label: 'Down', action: 'Down', iconName: 'ArrowDown', colSpan: 3, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-only', sizeScale: 'standard' },

      { id: 'cs-9', label: 'Back', action: 'Back', iconName: 'CornerDownLeft', colSpan: 1, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-10', label: 'Home', action: 'Home', iconName: 'Home', colSpan: 1, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-only', sizeScale: 'standard' },
      { id: 'cs-11', label: 'Play', action: 'Play', iconName: 'Play', colSpan: 1, rowSpan: 1, shape: 'pill', finish: 'primary', display: 'icon-only', sizeScale: 'standard' },

      { id: 'cs-12', label: 'Vol -', action: 'VolumeDown', iconName: 'Volume1', colSpan: 1, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-label', sizeScale: 'compact' },
      { id: 'cs-13', label: 'Input', action: 'InputCycle', iconName: 'Tv', colSpan: 1, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-label', sizeScale: 'compact' },
      { id: 'cs-14', label: 'Vol +', action: 'VolumeUp', iconName: 'Volume2', colSpan: 1, rowSpan: 1, shape: 'pill', finish: 'default', display: 'icon-label', sizeScale: 'compact' },
    ],
  },
];
