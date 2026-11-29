import { SMART_TV_APPS } from '../data/onnCodes';
import type { RemoteActionKey } from '../types/remote';

export interface ParsedVoiceCommand {
  matched: boolean;
  transcript: string;
  summary: string;
  actions: RemoteActionKey[];
  textToSend?: string;
}

const DIGIT_WORDS: Record<string, string> = {
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
};

function normalizeDigits(input: string): string {
  let out = input;
  for (const [word, digit] of Object.entries(DIGIT_WORDS)) {
    out = out.replace(new RegExp(`\\b${word}\\b`, 'g'), digit);
  }
  return out;
}

export function parseVoiceCommand(rawTranscript: string): ParsedVoiceCommand {
  const transcript = rawTranscript.trim();
  const text = normalizeDigits(transcript.toLowerCase().replace(/[^\w\s+]/g, ' ').replace(/\s+/g, ' ').trim());

  if (!text) {
    return { matched: false, transcript, summary: 'No speech detected', actions: [] };
  }

  // Power commands
  if (/\b(power off|turn off|shut off|shut down|sleep tv)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Power Off TV', actions: ['PowerOff'] };
  }
  if (/\b(power on|turn on|wake up|wake tv)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Power On TV', actions: ['PowerOn'] };
  }
  if (/\bpower\b/.test(text)) {
    return { matched: true, transcript, summary: 'Toggle Power', actions: ['Power'] };
  }

  // Mute / Unmute
  if (/\b(unmute|mute|silence|quiet)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Toggle Audio Mute', actions: ['VolumeMute'] };
  }

  // Volume Up / Down (with optional repeat count)
  if (/\b(volume up|turn up|louder|increase volume|raise volume|vol up)\b/.test(text)) {
    const countMatch = /\b(\d+)\b/.exec(text);
    const steps = countMatch ? Math.min(5, Math.max(1, Number(countMatch[1]))) : 1;
    return {
      matched: true,
      transcript,
      summary: steps > 1 ? `Volume Up (×${steps})` : 'Volume Up',
      actions: Array.from({ length: steps }, () => 'VolumeUp' as RemoteActionKey),
    };
  }
  if (/\b(volume down|turn down|quieter|lower volume|decrease volume|softer|vol down)\b/.test(text)) {
    const countMatch = /\b(\d+)\b/.exec(text);
    const steps = countMatch ? Math.min(5, Math.max(1, Number(countMatch[1]))) : 1;
    return {
      matched: true,
      transcript,
      summary: steps > 1 ? `Volume Down (×${steps})` : 'Volume Down',
      actions: Array.from({ length: steps }, () => 'VolumeDown' as RemoteActionKey),
    };
  }

  // Channel Up / Down / Direct Channel Number
  if (/\b(channel up|next channel)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Channel Up', actions: ['ChannelUp'] };
  }
  if (/\b(channel down|previous channel|prev channel)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Channel Down', actions: ['ChannelDown'] };
  }
  const channelNumMatch = /\b(?:channel|tune to|go to channel)\s+(\d{1,3})\b/.exec(text);
  if (channelNumMatch) {
    const digits = channelNumMatch[1].split('') as string[];
    const actions: RemoteActionKey[] = digits.map((d) => `Num${d}` as RemoteActionKey);
    actions.push('Enter');
    return {
      matched: true,
      transcript,
      summary: `Tune to Channel ${channelNumMatch[1]}`,
      actions,
    };
  }

  // Inputs
  if (/\bhdmi\s*1\b/.test(text)) {
    return { matched: true, transcript, summary: 'Switch to HDMI 1', actions: ['InputHDMI1'] };
  }
  if (/\bhdmi\s*2\b/.test(text)) {
    return { matched: true, transcript, summary: 'Switch to HDMI 2', actions: ['InputHDMI2'] };
  }
  if (/\bhdmi\s*3\b/.test(text)) {
    return { matched: true, transcript, summary: 'Switch to HDMI 3', actions: ['InputHDMI3'] };
  }
  if (/\b(av in|av input|composite)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Switch to AV Input', actions: ['InputAV1'] };
  }
  if (/\b(live tv|antenna|tuner)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Switch to Live TV', actions: ['InputTuner'] };
  }
  if (/\b(switch input|change input|next input|source)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Cycle TV Input', actions: ['InputCycle'] };
  }

  // Streaming Apps
  for (const app of SMART_TV_APPS) {
    const appKeyword = app.name.toLowerCase().replace('+', ' plus');
    if (text.includes(app.name.toLowerCase()) || text.includes(appKeyword)) {
      return {
        matched: true,
        transcript,
        summary: `Launch ${app.name}`,
        actions: [app.action],
      };
    }
  }
  if (/\b(watchfree|watch free)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Launch WatchFree+', actions: ['AppWatchFree'] };
  }
  if (/\bprime\b/.test(text)) {
    return { matched: true, transcript, summary: 'Launch Prime Video', actions: ['AppPrime'] };
  }
  if (/\bdisney\b/.test(text)) {
    return { matched: true, transcript, summary: 'Launch Disney+', actions: ['AppDisney'] };
  }
  if (/\broku\b/.test(text)) {
    return { matched: true, transcript, summary: 'Launch Roku Channel', actions: ['AppRokuChannel'] };
  }

  // Search text injection
  const searchMatch = /\b(?:search for|search|type)\s+(.+)$/.exec(text);
  if (searchMatch && searchMatch[1]) {
    return {
      matched: true,
      transcript,
      summary: `Search "${searchMatch[1]}"`,
      actions: ['Search'],
      textToSend: searchMatch[1],
    };
  }

  // Media transport
  if (/\b(pause|play|resume)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Play / Pause', actions: ['Play'] };
  }
  if (/\b(rewind|go back)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Rewind', actions: ['Rev'] };
  }
  if (/\b(fast forward|forward|skip ahead)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Fast Forward', actions: ['Fwd'] };
  }
  if (/\b(replay|10 seconds)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Instant Replay 10s', actions: ['InstantReplay'] };
  }

  // Navigation & Settings
  if (/\bhome\b/.test(text)) {
    return { matched: true, transcript, summary: 'Go to Home', actions: ['Home'] };
  }
  if (/\bback\b/.test(text)) {
    return { matched: true, transcript, summary: 'Navigate Back', actions: ['Back'] };
  }
  if (/\b(select|ok|enter|confirm)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Select / OK', actions: ['Select'] };
  }
  if (/\bup\b/.test(text)) {
    return { matched: true, transcript, summary: 'Navigate Up', actions: ['Up'] };
  }
  if (/\bdown\b/.test(text)) {
    return { matched: true, transcript, summary: 'Navigate Down', actions: ['Down'] };
  }
  if (/\bleft\b/.test(text)) {
    return { matched: true, transcript, summary: 'Navigate Left', actions: ['Left'] };
  }
  if (/\bright\b/.test(text)) {
    return { matched: true, transcript, summary: 'Navigate Right', actions: ['Right'] };
  }
  if (/\b(captions|subtitles|cc)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Toggle Closed Captions', actions: ['ClosedCaptions'] };
  }
  if (/\b(picture mode|cinema mode|game mode|dolby vision)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Cycle Picture Mode', actions: ['PictureMode'] };
  }
  if (/\b(audio mode|sound mode|dts)\b/.test(text)) {
    return { matched: true, transcript, summary: 'Cycle DTS:X Audio Mode', actions: ['AudioMode'] };
  }

  return {
    matched: false,
    transcript,
    summary: `Unrecognized command: "${transcript}"`,
    actions: [],
  };
}
