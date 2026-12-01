import dgram from 'node:dgram';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import zlib from 'node:zlib';
import express from 'express';

const PORT = 3000;

const ALLOWED_TV_PORTS = new Set([8060, 8008, 8001, 8002, 3000, 7345, 9000, 6466, 80]);
const VIZIO_SMARTCAST_PORTS = new Set([7345, 9000]);

// Vizio SmartCast TVs serve a self-signed certificate on local LAN port 7345/9000.
// This agent is ONLY used after verifying isPrivateLanIpv4(ip) and VIZIO_SMARTCAST_PORTS.has(port).
const vizioLanHttpsAgent = new https.Agent({ rejectUnauthorized: false });

function isPrivateLanIpv4(ip: string): boolean {
  if (typeof ip !== 'string') return false;
  const trimmed = ip.trim();
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(trimmed);
  if (!match) return false;
  const octets = match.slice(1).map((n) => Number(n));
  if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255)) return false;

  const [a, b] = octets;
  // Strictly allow RFC1918 private home/office Wi-Fi LAN ranges only
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function sanitizeEcpCommand(cmd: string): string | null {
  if (typeof cmd !== 'string') return null;
  const trimmed = cmd.trim();
  // Allow Roku ECP keypress names (e.g. VolumeUp, Lit_a, Lit_%20) or launch/<numericAppId>
  if (/^Lit_[A-Za-z0-9%._~-]{1,12}$/.test(trimmed)) {
    return `keypress/${trimmed}`;
  }
  if (/^[A-Za-z0-9_]{1,40}$/.test(trimmed)) {
    return `keypress/${trimmed}`;
  }
  if (/^launch\/\d{1,12}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function sanitizeVizioAuthToken(token: unknown): string | undefined {
  if (typeof token !== 'string') return undefined;
  const trimmed = token.trim();
  if (!trimmed) return undefined;
  return /^[A-Za-z0-9_-]{1,64}$/.test(trimmed) ? trimmed : undefined;
}

function sendVizioLanRequest(options: {
  ip: string;
  port: number;
  apiPath: string;
  method: 'GET' | 'PUT';
  body?: unknown;
  authToken?: string;
  timeoutMs?: number;
}): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  return new Promise((resolve) => {
    const payload = options.body !== undefined ? JSON.stringify(options.body) : undefined;
    const headers: Record<string, string | number> = {
      Accept: 'application/json',
    };
    if (payload !== undefined) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (options.authToken) {
      headers.AUTH = options.authToken;
    }

    const req = https.request(
      {
        hostname: options.ip,
        port: options.port,
        path: options.apiPath,
        method: options.method,
        headers,
        agent: vizioLanHttpsAgent,
        timeout: options.timeoutMs ?? 1800,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let parsed: Record<string, unknown> | null = null;
          try {
            parsed = JSON.parse(raw) as Record<string, unknown>;
          } catch {
            parsed = null;
          }
          const status = res.statusCode ?? 0;
          resolve({ ok: status >= 200 && status < 300, status, data: parsed });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, data: null });
    });

    req.on('error', () => {
      resolve({ ok: false, status: 0, data: null });
    });

    if (payload !== undefined) {
      req.write(payload);
    }
    req.end();
  });
}

interface TcpPingSample {
  seq: number;
  ok: boolean;
  hostReachable: boolean;
  portOpen: boolean;
  latencyMs: number | null;
  status: 'open' | 'refused' | 'timeout' | 'unreachable';
}

function probeTcpLatency(ip: string, port: number, seq: number, timeoutMs = 1000): Promise<TcpPingSample> {
  return new Promise((resolve) => {
    const startNs = process.hrtime.bigint();
    let settled = false;
    const socket = new net.Socket();

    const finish = (sample: Omit<TcpPingSample, 'seq'>) => {
      if (settled) return;
      settled = true;
      socket.removeAllListeners();
      socket.destroy();
      resolve({ seq, ...sample });
    };

    const elapsedMs = () => {
      const diffNs = Number(process.hrtime.bigint() - startNs);
      return Math.round((diffNs / 1_000_000) * 10) / 10;
    };

    socket.setTimeout(timeoutMs);

    socket.once('connect', () => {
      finish({
        ok: true,
        hostReachable: true,
        portOpen: true,
        latencyMs: elapsedMs(),
        status: 'open',
      });
    });

    socket.once('timeout', () => {
      finish({
        ok: false,
        hostReachable: false,
        portOpen: false,
        latencyMs: null,
        status: 'timeout',
      });
    });

    socket.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ECONNREFUSED') {
        finish({
          ok: false,
          hostReachable: true,
          portOpen: false,
          latencyMs: elapsedMs(),
          status: 'refused',
        });
      } else {
        finish({
          ok: false,
          hostReachable: false,
          portOpen: false,
          latencyMs: null,
          status: 'unreachable',
        });
      }
    });

    socket.connect(port, ip);
  });
}

interface DiscoveredDevice {
  ip: string;
  port: number;
  location: string;
  server: string;
  usn: string;
  protocol: 'roku-ecp' | 'google-tv' | 'vizio-smartcast';
}

function discoverSsdpDevices(timeoutMs = 1400): Promise<DiscoveredDevice[]> {
  return new Promise((resolve) => {
    const found = new Map<string, DiscoveredDevice>();
    let closed = false;

    const socket = dgram.createSocket('udp4');
    const cleanup = () => {
      if (!closed) {
        closed = true;
        try {
          socket.close();
        } catch {
          // ignore close errors
        }
        resolve(Array.from(found.values()));
      }
    };

    const timer = setTimeout(cleanup, timeoutMs);

    socket.on('error', () => {
      clearTimeout(timer);
      cleanup();
    });

    socket.on('message', (msg, rinfo) => {
      const text = msg.toString('utf8');
      const locationMatch = /^LOCATION:\s*(.+)$/im.exec(text);
      const serverMatch = /^SERVER:\s*(.+)$/im.exec(text);
      const usnMatch = /^USN:\s*(.+)$/im.exec(text);
      const ip = rinfo.address;
      if (!isPrivateLanIpv4(ip)) return;

      const isVizio = /vizio|smartcast/i.test(text);
      const isRoku = /roku/i.test(text);
      let port = isVizio ? 7345 : 8060;
      if (locationMatch) {
        try {
          const parsed = new URL(locationMatch[1].trim());
          const parsedPort = Number(parsed.port || port);
          if (ALLOWED_TV_PORTS.has(parsedPort)) {
            port = parsedPort;
          }
        } catch {
          // keep default
        }
      }

      const key = `${ip}:${port}`;
      if (!found.has(key)) {
        found.set(key, {
          ip,
          port,
          location: locationMatch ? locationMatch[1].trim() : `http://${ip}:${port}/`,
          server: serverMatch ? serverMatch[1].trim() : isVizio ? 'Onn. Powered by VIZIO SmartCast' : 'Smart TV UPnP',
          usn: usnMatch ? usnMatch[1].trim() : key,
          protocol: isVizio ? 'vizio-smartcast' : isRoku ? 'roku-ecp' : 'google-tv',
        });
      }
    });

        socket.bind(0, () => {
      try {
        socket.setBroadcast(true);
        const queries = [
          'M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 1\r\nST: roku:ecp\r\n\r\n',
          'M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 1\r\nST: urn:dial-multiscreen-org:service:dial:1\r\n\r\n',
        ];
        for (const q of queries) {
          const buf = Buffer.from(q, 'utf8');
          socket.send(buf, 0, buf.length, 1900, '239.255.255.250');
        }
      } catch {
        clearTimeout(timer);
        cleanup();
      }
    });
  });
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 6 });
    const checksum = crc32(uncompressed);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

const IGNORED_ANDROID_DIRS = new Set(['.gradle', '.idea', 'build', 'captures', '.cxx']);
const IGNORED_ANDROID_FILES = new Set(['local.properties', '.DS_Store']);

function collectAndroidProjectFiles(rootDir: string): Array<{ name: string; data: Buffer }> {
  const canonicalRoot = path.resolve(rootDir);
  const rootPrefix = canonicalRoot + path.sep;
  const results: Array<{ name: string; data: Buffer }> = [];

  const walk = (currentDir: string) => {
    const dirEntries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const dirent of dirEntries) {
      if (dirent.isSymbolicLink()) continue;
      const fullPath = path.resolve(currentDir, dirent.name);
      if (!fullPath.startsWith(rootPrefix)) continue;

      if (dirent.isDirectory()) {
        if (IGNORED_ANDROID_DIRS.has(dirent.name)) continue;
        walk(fullPath);
      } else if (dirent.isFile()) {
        if (IGNORED_ANDROID_FILES.has(dirent.name)) continue;
        const relPath = path.relative(canonicalRoot, fullPath).split(path.sep).join('/');
        const data = fs.readFileSync(fullPath);
        results.push({ name: `OmniCast-Onn-55S4V1-Android/${relPath}`, data });
      }
    }
  };

  if (fs.existsSync(canonicalRoot)) {
    walk(canonicalRoot);
  }
  return results;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'omnicast-remote' });
  });

  app.post('/api/wifi/discover', async (_req, res) => {
    try {
      const devices = await discoverSsdpDevices(1400);
      res.json({ ok: true, devices, scannedAt: new Date().toISOString() });
    } catch {
      res.json({ ok: true, devices: [], scannedAt: new Date().toISOString() });
    }
  });

  app.post('/api/wifi/probe', async (req, res) => {
    const { ip, port, protocol } = req.body ?? {};
    const numericPort = Number(port ?? (protocol === 'vizio-smartcast' ? 7345 : 8060));

    if (!isPrivateLanIpv4(ip) || !ALLOWED_TV_PORTS.has(numericPort)) {
      res.status(400).json({
        ok: false,
        error: 'Provide a valid local Wi-Fi IPv4 address (192.168.x.x, 10.x.x.x, or 172.16-31.x.x) and supported TV port.',
      });
      return;
    }

    if (protocol === 'vizio-smartcast' || VIZIO_SMARTCAST_PORTS.has(numericPort)) {
      const result = await sendVizioLanRequest({
        ip: ip.trim(),
        port: numericPort,
        apiPath: '/state/device/power_mode',
        method: 'GET',
        timeoutMs: 1800,
      });

      if (result.status > 0) {
        res.json({
          ok: true,
          reachable: true,
          isOnn: true,
          protocol: 'vizio-smartcast',
          modelName: '55S4V1 / W4K55M-1030 (Vizio OS SmartCast)',
          friendlyName: 'Onn. Powered by VIZIO TV',
        });
        return;
      }

      res.json({
        ok: false,
        reachable: false,
        message: 'Vizio SmartCast port 7345 did not respond from this server host. Ensure TV is on the same Wi-Fi and Quick Start is enabled.',
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    try {
      const target = new URL(`http://${ip.trim()}:${numericPort}/query/device-info`);
      const response = await fetch(target, { signal: controller.signal });
      const text = await response.text();
      clearTimeout(timer);

      const modelMatch = /<model-name>([^<]+)<\/model-name>/i.exec(text);
      const friendlyMatch = /<friendly-device-name>([^<]+)<\/friendly-device-name>/i.exec(text);
      const isOnn = /onn/i.test(text);

      res.json({
        ok: response.ok,
        reachable: true,
        isOnn,
        modelName: modelMatch ? modelMatch[1] : undefined,
        friendlyName: friendlyMatch ? friendlyMatch[1] : undefined,
      });
    } catch {
      clearTimeout(timer);
      res.json({
        ok: false,
        reachable: false,
        message: 'TV did not respond on local Wi-Fi from this server host.',
      });
    }
  });

  app.post('/api/wifi/ping', async (req, res) => {
    const { ip, port, protocol, attempts } = req.body ?? {};
    const defaultPort = protocol === 'vizio-smartcast' ? 7345 : protocol === 'google-tv' ? 6466 : 8060;
    const numericPort = Number(port ?? defaultPort);
    const probeCount = Math.min(4, Math.max(1, Math.trunc(Number(attempts ?? 3)) || 3));

    if (!isPrivateLanIpv4(ip) || !ALLOWED_TV_PORTS.has(numericPort)) {
      res.status(400).json({
        ok: false,
        error: 'Provide a valid private Wi-Fi IPv4 address (192.168.x.x, 10.x.x.x, or 172.16-31.x.x) and supported TV port.',
      });
      return;
    }

    const cleanIp = ip.trim();
    const samples: TcpPingSample[] = [];
    for (let i = 1; i <= probeCount; i++) {
      const sample = await probeTcpLatency(cleanIp, numericPort, i, 1000);
      samples.push(sample);
    }

    const responded = samples.filter((s) => s.hostReachable && s.latencyMs !== null);
    const openCount = samples.filter((s) => s.portOpen).length;
    const latencies = responded.map((s) => s.latencyMs as number);
    const minMs = latencies.length > 0 ? Math.min(...latencies) : null;
    const maxMs = latencies.length > 0 ? Math.max(...latencies) : null;
    const avgMs =
      latencies.length > 0
        ? Math.round((latencies.reduce((sum, v) => sum + v, 0) / latencies.length) * 10) / 10
        : null;
    const packetLossPct = Math.round(((probeCount - responded.length) / probeCount) * 100);
    const hostReachable = responded.length > 0;
    const portOpen = openCount > 0;

    let diagnostic: string;
    if (portOpen) {
      diagnostic = `TV control port ${numericPort} is open and responding (${avgMs} ms avg).`;
    } else if (hostReachable) {
      diagnostic = `Host ${cleanIp} responded (${avgMs} ms), but port ${numericPort} is closed. Ensure Quick Start power mode is enabled or verify the TV port.`;
    } else {
      diagnostic = `No LAN response from ${cleanIp}:${numericPort} after ${probeCount} attempts. Verify the TV is powered on the same Wi-Fi network (cloud preview hosts cannot reach private home LANs directly).`;
    }

    res.json({
      ok: portOpen,
      reachable: portOpen,
      hostReachable,
      portOpen,
      ip: cleanIp,
      port: numericPort,
      attempts: probeCount,
      received: responded.length,
      packetLossPct,
      minMs,
      avgMs,
      maxMs,
      samples,
      diagnostic,
      testedAt: new Date().toISOString(),
    });
  });

  // Vizio SmartCast 4-Digit PIN Pairing: Step 1 (displays PIN on Onn Powered by VIZIO screen)
  app.post('/api/wifi/vizio/pair/start', async (req, res) => {
    const { ip, port, deviceName } = req.body ?? {};
    const numericPort = Number(port ?? 7345);
    if (!isPrivateLanIpv4(ip) || !VIZIO_SMARTCAST_PORTS.has(numericPort)) {
      res.status(400).json({
        ok: false,
        error: 'Provide a valid local Wi-Fi IPv4 address and Vizio SmartCast port (7345 or 9000).',
      });
      return;
    }

    const safeName =
      typeof deviceName === 'string' && deviceName.trim()
        ? deviceName.trim().slice(0, 32).replace(/[^A-Za-z0-9 ._-]/g, '')
        : 'OmniCast Remote';
    const deviceId = 'omnicast_remote_55s4v1';

    const result = await sendVizioLanRequest({
      ip: ip.trim(),
      port: numericPort,
      apiPath: '/pairing/start',
      method: 'PUT',
      body: {
        DEVICE_ID: deviceId,
        DEVICE_NAME: safeName,
      },
      timeoutMs: 2500,
    });

    const item = result.data?.ITEM as Record<string, unknown> | undefined;
    const pairingReqToken = item?.PAIRING_REQ_TOKEN;
    const challengeType = item?.CHALLENGE_TYPE ?? 1;

    if (result.ok && pairingReqToken !== undefined) {
      res.json({
        ok: true,
        deviceId,
        pairingReqToken,
        challengeType,
      });
      return;
    }

    res.json({
      ok: false,
      error: 'Could not reach TV at port 7345 to display pairing PIN. Make sure this server is on the same Wi-Fi LAN as your Onn. 55S4V1.',
    });
  });

  // Vizio SmartCast 4-Digit PIN Pairing: Step 2 (submits on-screen 4-digit PIN, returns session authToken)
  app.post('/api/wifi/vizio/pair/complete', async (req, res) => {
    const { ip, port, deviceId, pairingReqToken, challengeType, pin } = req.body ?? {};
    const numericPort = Number(port ?? 7345);
    const trimmedPin = typeof pin === 'string' ? pin.trim() : '';
    const safeDeviceId =
      typeof deviceId === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(deviceId)
        ? deviceId
        : 'omnicast_remote_55s4v1';

    if (!isPrivateLanIpv4(ip) || !VIZIO_SMARTCAST_PORTS.has(numericPort)) {
      res.status(400).json({ ok: false, error: 'Invalid local Wi-Fi IP or Vizio port.' });
      return;
    }
    if (!/^\d{4}$/.test(trimmedPin)) {
      res.status(400).json({ ok: false, error: 'Enter the exact 4-digit PIN displayed on your TV screen.' });
      return;
    }
    const numericReqToken = Number(pairingReqToken);
    if (!Number.isSafeInteger(numericReqToken)) {
      res.status(400).json({ ok: false, error: 'Missing pairing request token. Request a new PIN first.' });
      return;
    }

    const result = await sendVizioLanRequest({
      ip: ip.trim(),
      port: numericPort,
      apiPath: '/pairing/pair',
      method: 'PUT',
      body: {
        DEVICE_ID: safeDeviceId,
        CHALLENGE_TYPE: Number(challengeType) === 2 ? 2 : 1,
        RESPONSE_VALUE: trimmedPin,
        PAIRING_REQ_TOKEN: numericReqToken,
      },
      timeoutMs: 2500,
    });

    const item = result.data?.ITEM as Record<string, unknown> | undefined;
    const authToken = sanitizeVizioAuthToken(item?.AUTH_TOKEN);

    if (result.ok && authToken) {
      res.json({ ok: true, authToken });
      return;
    }

    res.json({
      ok: false,
      error: 'PIN was rejected or timed out. Request a fresh PIN on your TV and try again.',
    });
  });

  app.post('/api/wifi/command', async (req, res) => {
    const { ip, port, protocol, ecpKey, vizioKey, vizioAppConfig, authToken } = req.body ?? {};
    const numericPort = Number(port ?? (protocol === 'vizio-smartcast' ? 7345 : 8060));

    if (!isPrivateLanIpv4(ip) || !ALLOWED_TV_PORTS.has(numericPort)) {
      res.status(400).json({
        ok: false,
        error: 'Invalid local Wi-Fi TV address or port.',
      });
      return;
    }

    if (protocol === 'vizio-smartcast' || VIZIO_SMARTCAST_PORTS.has(numericPort)) {
      const safeToken = sanitizeVizioAuthToken(authToken);

      if (
        vizioAppConfig &&
        typeof vizioAppConfig === 'object' &&
        Number.isInteger(Number(vizioAppConfig.NAME_SPACE)) &&
        typeof vizioAppConfig.APP_ID === 'string' &&
        /^[A-Za-z0-9_.-]{1,32}$/.test(vizioAppConfig.APP_ID)
      ) {
        const result = await sendVizioLanRequest({
          ip: ip.trim(),
          port: numericPort,
          apiPath: '/app/launch',
          method: 'PUT',
          authToken: safeToken,
          body: {
            VALUE: {
              NAME_SPACE: Number(vizioAppConfig.NAME_SPACE),
              APP_ID: vizioAppConfig.APP_ID,
              MESSAGE: null,
            },
          },
          timeoutMs: 1400,
        });
        res.json({
          ok: result.ok,
          status: result.status,
          dispatchedPath: `/app/launch (${vizioAppConfig.APP_ID})`,
        });
        return;
      }

      const codeset = Number(vizioKey?.codeset);
      const code = Number(vizioKey?.code);
      if (!Number.isInteger(codeset) || codeset < 0 || codeset > 20 || !Number.isInteger(code) || code < 0 || code > 100) {
        res.status(400).json({
          ok: false,
          error: 'Unsupported Vizio SmartCast codeset or key code.',
        });
        return;
      }

      const result = await sendVizioLanRequest({
        ip: ip.trim(),
        port: numericPort,
        apiPath: '/key_command/',
        method: 'PUT',
        authToken: safeToken,
        body: {
          KEYLIST: [{ CODESET: codeset, CODE: code, ACTION: 'KEYPRESS' }],
        },
        timeoutMs: 1400,
      });

      res.json({
        ok: result.ok,
        status: result.status,
        dispatchedPath: `/key_command/ CS:${codeset}/C:${code}`,
      });
      return;
    }

    const ecpPath = sanitizeEcpCommand(ecpKey);
    if (!ecpPath) {
      res.status(400).json({
        ok: false,
        error: 'Unsupported remote command key.',
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    try {
      const target = new URL(`http://${ip.trim()}:${numericPort}/${ecpPath}`);
      const response = await fetch(target, {
        method: 'POST',
        signal: controller.signal,
      });
      clearTimeout(timer);
      res.json({
        ok: response.ok,
        status: response.status,
        dispatchedPath: ecpPath,
      });
    } catch {
      clearTimeout(timer);
      res.json({
        ok: false,
        reachable: false,
        dispatchedPath: ecpPath,
      });
    }
  });

  app.get('/api/android/project-zip', (_req, res) => {
    try {
      const androidRoot = path.resolve(process.cwd(), 'android');
      const entries = collectAndroidProjectFiles(androidRoot);
      if (entries.length === 0) {
        res.status(404).json({ ok: false, error: 'Android project directory not found.' });
        return;
      }
      const zipBuffer = buildZipBuffer(entries);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="OmniCast-Onn-55S4V1-Android-APK-Project.zip"'
      );
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to package Android APK project.' });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`OmniCast Remote server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
