export type TVProtocol =
  | 'roku-ecp'
  | 'google-tv'
  | 'onn-ir-bridge'
  | 'samsung-tizen'
  | 'lg-webos'
  | 'sony-ircc'
  | 'vizio-smartcast';

export type TVBrand = 'Onn.' | 'Samsung' | 'LG' | 'Sony' | 'Vizio' | 'TCL' | 'Hisense';

export type RemoteActionKey =
  | 'Power'
  | 'PowerOn'
  | 'PowerOff'
  | 'VolumeUp'
  | 'VolumeDown'
  | 'VolumeMute'
  | 'ChannelUp'
  | 'ChannelDown'
  | 'Up'
  | 'Down'
  | 'Left'
  | 'Right'
  | 'Select'
  | 'Back'
  | 'Home'
  | 'Info'
  | 'Play'
  | 'Pause'
  | 'Rev'
  | 'Fwd'
  | 'InstantReplay'
  | 'InputHDMI1'
  | 'InputHDMI2'
  | 'InputHDMI3'
  | 'InputAV1'
  | 'InputTuner'
  | 'InputCycle'
  | 'Search'
  | 'Backspace'
  | 'Enter'
  | 'ClosedCaptions'
  | 'Sleep'
  | 'PictureMode'
  | 'AudioMode'
  | 'Num0'
  | 'Num1'
  | 'Num2'
  | 'Num3'
  | 'Num4'
  | 'Num5'
  | 'Num6'
  | 'Num7'
  | 'Num8'
  | 'Num9'
  | 'AppNetflix'
  | 'AppYouTube'
  | 'AppPrime'
  | 'AppDisney'
  | 'AppHulu'
  | 'AppMax'
  | 'AppTubi'
  | 'AppRokuChannel'
  | 'AppWatchFree'
  | 'MacroTrigger';

export interface VizioSmartCastKey {
  codeset: number;
  code: number;
}

export interface VizioSmartCastAppConfig {
  NAME_SPACE: number;
  APP_ID: string;
  MESSAGE?: string | null;
}

export interface OnnCommandDefinition {
  action: RemoteActionKey;
  label: string;
  category: 'power' | 'nav' | 'audio' | 'media' | 'input' | 'numpad' | 'apps' | 'system';
  ecpKey: string;
  androidKeyCode: string;
  necHex: string;
  vizioKey?: VizioSmartCastKey;
  vizioAppConfig?: VizioSmartCastAppConfig;
}

export interface OnnCodeBank {
  id: string;
  name: string;
  series: 'Vizio OS' | 'Roku TV' | 'Google TV' | '4K UHD' | 'Classic LED' | 'Audio';
  protocol: TVProtocol;
  defaultPort: number;
  fourDigitCodes: string[];
  fiveDigitCodes: string[];
  irProtocol: string;
  customCode: string;
  description: string;
  commands: Record<
    string,
    {
      ecpKey: string;
      androidKeyCode: string;
      necHex: string;
      vizioKey?: VizioSmartCastKey;
      vizioAppConfig?: VizioSmartCastAppConfig;
    }
  >;
}

export interface OnnTVModel {
  modelNumber: string;
  name: string;
  screenSize: string;
  yearRange: string;
  series: 'Vizio OS' | 'Roku TV' | 'Google TV' | '4K UHD' | 'Classic LED' | 'Audio';
  codeBankId: string;
  primaryFourDigit: string;
  primaryFiveDigit: string;
  wifiCapable: boolean;
}

export interface SmartTVApp {
  id: string;
  name: string;
  action: RemoteActionKey;
  rokuAppId: string;
  accentColor: string;
}

export interface SmartTVState {
  power: boolean;
  volume: number;
  muted: boolean;
  input: string;
  channel: number;
  currentApp: string;
  playing: boolean;
  captions: boolean;
  pictureMode: 'Standard' | 'Cinema' | 'Vivid' | 'Game';
  sleepMinutes: number;
  lastCommandLabel: string;
  lastCodeSent: string;
  osdNotice: string;
}

export interface SmartTVDevice {
  id: string;
  name: string;
  brand: TVBrand;
  model: string;
  ip: string;
  port: number;
  protocol: TVProtocol;
  mac: string;
  room: string;
  isVirtual: boolean;
  status: 'connected' | 'standby' | 'unreachable';
  codeBankId: string;
  layoutId: string;
  state: SmartTVState;
}

export type RemoteBlockType =
  | 'button'
  | 'dpad'
  | 'rockers'
  | 'transport'
  | 'numpad'
  | 'app-row';

export type ButtonAccent = 'default' | 'primary' | 'danger' | 'muted' | 'streaming';

export interface RemoteWidgetItem {
  id: string;
  type: RemoteBlockType;
  label: string;
  action?: RemoteActionKey;
  macroId?: string;
  iconName?: string;
  span: 1 | 2 | 3 | 4;
  accent?: ButtonAccent;
  subLabel?: string;
  apps?: RemoteActionKey[];
}

export type ChassisBackgroundTheme =
  | 'studio'
  | 'obsidian'
  | 'graphite'
  | 'midnight'
  | 'titanium'
  | 'ivory';

export interface RemoteLayoutProfile {
  id: string;
  name: string;
  description: string;
  columns: 4;
  isPreset: boolean;
  chassisTheme?: ChassisBackgroundTheme;
  chassisAccent?: string;
  widgets: RemoteWidgetItem[];
}

export interface MacroStep {
  id: string;
  action: RemoteActionKey;
  label: string;
  delayMs: number;
}

export interface RemoteMacro {
  id: string;
  name: string;
  description: string;
  steps: MacroStep[];
}

export interface CommandLogEntry {
  id: string;
  timestamp: string;
  deviceName: string;
  actionLabel: string;
  protocol: string;
  codePayload: string;
  transport: 'wifi-lan' | 'virtual-tv';
  ok: boolean;
}

export type CustomButtonShape = 'rounded' | 'pill' | 'circle' | 'square' | 'chamfer' | 'soft';
export type CustomButtonDisplay = 'icon-label' | 'icon-only' | 'label-only';
export type CustomButtonFinish =
  | 'default'
  | 'primary'
  | 'danger'
  | 'muted'
  | 'emerald'
  | 'amber'
  | 'cobalt'
  | 'dark-glass'
  | 'custom';
export type CustomButtonSizeScale = 'compact' | 'standard' | 'large';
export type CustomChassisShape = 'sharp' | 'rounded' | 'ergonomic';
export type CustomGridGap = 'tight' | 'normal' | 'wide';
export type CustomKeycapDepth = 'flat' | 'tactile';

export interface CustomRemoteButton {
  id: string;
  label: string;
  subLabel?: string;
  action: RemoteActionKey;
  macroId?: string;
  iconName: string;
  colSpan: 1 | 2 | 3 | 4;
  rowSpan: 1 | 2 | 3;
  shape: CustomButtonShape;
  finish: CustomButtonFinish;
  customColor?: string;
  display: CustomButtonDisplay;
  sizeScale: CustomButtonSizeScale;
}

export interface CustomRemoteBoard {
  id: string;
  name: string;
  description: string;
  isPreset: boolean;
  columns: 3 | 4 | 5 | 6;
  chassisTheme: ChassisBackgroundTheme;
  chassisAccent: string;
  chassisShape: CustomChassisShape;
  gridGap: CustomGridGap;
  keycapDepth: CustomKeycapDepth;
  buttons: CustomRemoteButton[];
}

