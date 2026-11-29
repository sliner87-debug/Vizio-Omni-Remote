import { BASE_ONN_COMMANDS, ONN_CODE_BANKS, SMART_TV_APPS } from '../data/onnCodes';
import type {
  OnnCodeBank,
  RemoteActionKey,
  SmartTVDevice,
  SmartTVState,
  VizioSmartCastAppConfig,
  VizioSmartCastKey,
} from '../types/remote';

export function getCodeBankForDevice(device: SmartTVDevice): OnnCodeBank {
  return ONN_CODE_BANKS.find((b) => b.id === device.codeBankId) ?? ONN_CODE_BANKS[0];
}

export function resolveCommandPayload(action: RemoteActionKey, device: SmartTVDevice): {
  label: string;
  ecpKey: string;
  androidKeyCode: string;
  necHex: string;
  vizioKey?: VizioSmartCastKey;
  vizioAppConfig?: VizioSmartCastAppConfig;
  formattedCode: string;
} {
  const bank = getCodeBankForDevice(device);
  const baseDef = BASE_ONN_COMMANDS[action];
  const bankCmd = bank.commands[action] ?? {
    ecpKey: baseDef.ecpKey,
    androidKeyCode: baseDef.androidKeyCode,
    necHex: baseDef.necHex,
    vizioKey: baseDef.vizioKey,
    vizioAppConfig: baseDef.vizioAppConfig,
  };

  let formattedCode = bankCmd.necHex;
  if (device.protocol === 'vizio-smartcast' || bank.protocol === 'vizio-smartcast') {
    if (bankCmd.vizioAppConfig) {
      formattedCode = `SmartCast App:${bankCmd.vizioAppConfig.APP_ID} (NS ${bankCmd.vizioAppConfig.NAME_SPACE}) · ${bankCmd.necHex}`;
    } else if (bankCmd.vizioKey) {
      formattedCode = `SmartCast CS:${bankCmd.vizioKey.codeset}/C:${bankCmd.vizioKey.code} · ${bankCmd.necHex}`;
    } else {
      formattedCode = `Vizio NEC ${bankCmd.necHex} (${bank.fourDigitCodes[0]})`;
    }
  } else if (device.protocol === 'roku-ecp') {
    formattedCode = `ECP /${bankCmd.ecpKey} · ${bankCmd.necHex}`;
  } else if (device.protocol === 'google-tv') {
    formattedCode = `${bankCmd.androidKeyCode} · ${bankCmd.necHex}`;
  } else {
    formattedCode = `NEC ${bankCmd.necHex} (${bank.fourDigitCodes[0]})`;
  }

  return {
    label: baseDef.label,
    ecpKey: bankCmd.ecpKey,
    androidKeyCode: bankCmd.androidKeyCode,
    necHex: bankCmd.necHex,
    vizioKey: bankCmd.vizioKey ?? baseDef.vizioKey,
    vizioAppConfig: bankCmd.vizioAppConfig ?? baseDef.vizioAppConfig,
    formattedCode,
  };
}

const PICTURE_MODES: SmartTVState['pictureMode'][] = ['Standard', 'Cinema', 'Vivid', 'Game'];
const AUDIO_MODES = ['DTS:X', 'DTS Virtual:X', 'Standard', 'Movie'] as const;
const INPUT_CYCLE = ['Vizio Home', 'HDMI 1', 'HDMI 2', 'HDMI 3 (eARC)', 'WatchFree+', 'Live TV'];
const SLEEP_STEPS = [0, 15, 30, 60, 90, 120];

export function applyActionToTvState(
  prev: SmartTVState,
  action: RemoteActionKey,
  formattedCode: string,
  actionLabel: string
): SmartTVState {
  const next: SmartTVState = {
    ...prev,
    lastCommandLabel: actionLabel,
    lastCodeSent: formattedCode,
  };

  if (action === 'Power') {
    next.power = !prev.power;
    next.osdNotice = next.power ? 'Display Powered On' : 'Standby Mode';
    return next;
  }
  if (action === 'PowerOn') {
    next.power = true;
    next.osdNotice = 'Display Powered On';
    return next;
  }
  if (action === 'PowerOff') {
    next.power = false;
    next.osdNotice = 'Standby Mode';
    return next;
  }

  // Wake automatically on direct app or input keys if in standby
  if (!prev.power && (action.startsWith('App') || action === 'Home' || action.startsWith('Input'))) {
    next.power = true;
  }

  if (!next.power) {
    next.osdNotice = 'TV in Standby — Press Power to Wake';
    return next;
  }

  switch (action) {
    case 'VolumeUp':
      next.muted = false;
      next.volume = Math.min(100, prev.volume + 2);
      next.osdNotice = `Volume ${next.volume}`;
      break;
    case 'VolumeDown':
      next.muted = false;
      next.volume = Math.max(0, prev.volume - 2);
      next.osdNotice = `Volume ${next.volume}`;
      break;
    case 'VolumeMute':
      next.muted = !prev.muted;
      next.osdNotice = next.muted ? 'Audio Muted' : `Volume ${next.volume}`;
      break;
    case 'ChannelUp':
      next.channel = prev.channel >= 999 ? 1 : prev.channel + 1;
      next.input = 'Live TV';
      next.currentApp = `CH ${next.channel}`;
      next.osdNotice = `Channel ${next.channel}`;
      break;
    case 'ChannelDown':
      next.channel = prev.channel <= 1 ? 999 : prev.channel - 1;
      next.input = 'Live TV';
      next.currentApp = `CH ${next.channel}`;
      next.osdNotice = `Channel ${next.channel}`;
      break;
    case 'Home':
      next.input = 'Vizio Home';
      next.currentApp = 'Vizio OS Home';
      next.osdNotice = 'Home Launcher';
      break;
    case 'Back':
      next.osdNotice = 'Navigated Back';
      break;
    case 'Up':
    case 'Down':
    case 'Left':
    case 'Right':
    case 'Select':
      next.osdNotice = `${actionLabel} · ${prev.currentApp}`;
      break;
    case 'Play':
    case 'Pause':
      next.playing = !prev.playing;
      next.osdNotice = next.playing ? 'Playback Resumed' : 'Playback Paused';
      break;
    case 'Rev':
      next.osdNotice = 'Rewinding 2x';
      break;
    case 'Fwd':
      next.osdNotice = 'Fast Forward 2x';
      break;
    case 'InstantReplay':
      next.osdNotice = 'Jumped Back 10s';
      break;
    case 'InputHDMI1':
      next.input = 'HDMI 1';
      next.currentApp = 'HDMI 1';
      next.osdNotice = 'Input: HDMI 1 (4K 60Hz)';
      break;
    case 'InputHDMI2':
      next.input = 'HDMI 2';
      next.currentApp = 'HDMI 2';
      next.osdNotice = 'Input: HDMI 2 (4K 60Hz)';
      break;
    case 'InputHDMI3':
      next.input = 'HDMI 3 (eARC)';
      next.currentApp = 'HDMI 3 (eARC)';
      next.osdNotice = 'Input: HDMI 3 (eARC)';
      break;
    case 'InputAV1':
      next.input = 'AV In';
      next.currentApp = 'AV In';
      next.osdNotice = 'Input: AV Composite';
      break;
    case 'InputTuner':
      next.input = 'Live TV';
      next.currentApp = `CH ${prev.channel}`;
      next.osdNotice = `Live TV · CH ${prev.channel}`;
      break;
    case 'InputCycle': {
      const idx = INPUT_CYCLE.indexOf(prev.input);
      const nextInput = INPUT_CYCLE[(idx + 1) % INPUT_CYCLE.length];
      next.input = nextInput;
      next.currentApp = nextInput;
      next.osdNotice = `Input: ${nextInput}`;
      break;
    }
    case 'ClosedCaptions':
      next.captions = !prev.captions;
      next.osdNotice = next.captions ? 'Closed Captions: On' : 'Closed Captions: Off';
      break;
    case 'PictureMode': {
      const idx = PICTURE_MODES.indexOf(prev.pictureMode);
      const mode = PICTURE_MODES[(idx + 1) % PICTURE_MODES.length];
      next.pictureMode = mode;
      next.osdNotice = `Picture Mode: ${mode} (Dolby Vision)`;
      break;
    }
    case 'AudioMode': {
      const currentAudioIdx = AUDIO_MODES.findIndex((m) => prev.osdNotice.includes(m));
      const nextAudio = AUDIO_MODES[(currentAudioIdx + 1) % AUDIO_MODES.length];
      next.osdNotice = `Audio Mode: ${nextAudio}`;
      break;
    }
    case 'Sleep': {
      const idx = SLEEP_STEPS.indexOf(prev.sleepMinutes);
      const mins = SLEEP_STEPS[(idx + 1) % SLEEP_STEPS.length];
      next.sleepMinutes = mins;
      next.osdNotice = mins === 0 ? 'Sleep Timer: Off' : `Sleep Timer: ${mins}m`;
      break;
    }
    case 'Search':
      next.osdNotice = 'On-Screen Search Opened';
      break;
    default: {
      if (action.startsWith('Num')) {
        const digit = Number(action.replace('Num', ''));
        const nextCh = Number(`${prev.channel}`.slice(-2) + `${digit}`) || digit;
        next.channel = nextCh;
        next.input = 'Live TV';
        next.currentApp = `CH ${nextCh}`;
        next.osdNotice = `Tuned Channel ${nextCh}`;
        break;
      }
      const app = SMART_TV_APPS.find((a) => a.action === action);
      if (app) {
        next.currentApp = app.name;
        next.input = app.name === 'WatchFree+' ? 'WatchFree+' : 'Streaming';
        next.playing = true;
        next.osdNotice = `Launched ${app.name}`;
      } else {
        next.osdNotice = actionLabel;
      }
    }
  }

  return next;
}
