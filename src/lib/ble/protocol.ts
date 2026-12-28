/**
 * RoadSense Helmet BLE Protocol v1
 * Exact byte layout specified in docs/ROADSENSE-PLAN.md Section 10.1.
 */
export const RS_SERVICE_UUID = '7a1e0001-5c3b-4d1e-9b2a-52d0ad5e0001';
export const RS_ALERT_CHAR_UUID = '7a1e0002-5c3b-4d1e-9b2a-52d0ad5e0001';
export const RS_STATUS_CHAR_UUID = '7a1e0003-5c3b-4d1e-9b2a-52d0ad5e0001';
export const RS_CONFIG_CHAR_UUID = '7a1e0004-5c3b-4d1e-9b2a-52d0ad5e0001';

export const PROTOCOL_VERSION = 1;

export type AlertMsgType =
  | 0x01 // hazard ahead
  | 0x02 // clear
  | 0x03 // test
  | 0x04 // ride start
  | 0x05; // ride end

export type HapticPatternId = 1 | 2 | 3 | 4 | 5;

export interface AlertPacket {
  version: number;
  msgType: AlertMsgType;
  category: number;
  severity: 1 | 2 | 3; // 1 moderate, 2 high, 3 critical
  distanceM: number; // uint16 LE
  patternId: HapticPatternId;
  seq: number; // uint8 wrapping
}

export interface StatusPacket {
  batteryPct: number;
  firmwareMajor: number;
  firmwareMinor: number;
  lastSeq: number;
  charging: boolean;
  buzzerEnabled: boolean;
}

export interface ConfigPacket {
  intensity: number; // 0-100
  buzzerOn: boolean;
  quietMode: boolean;
}

export function encodeAlertPacket(pkt: AlertPacket): Uint8Array {
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setUint8(0, pkt.version & 0xff);
  view.setUint8(1, pkt.msgType & 0xff);
  view.setUint8(2, pkt.category & 0xff);
  view.setUint8(3, Math.max(1, Math.min(3, pkt.severity)));
  view.setUint16(4, Math.max(0, Math.min(65535, Math.round(pkt.distanceM))), true);
  view.setUint8(6, Math.max(1, Math.min(5, pkt.patternId)));
  view.setUint8(7, pkt.seq & 0xff);
  return new Uint8Array(buf);
}

export function decodeAlertPacket(bytes: Uint8Array): AlertPacket {
  if (bytes.byteLength !== 8) {
    throw new Error(`Invalid ALERT packet length: expected 8, got ${bytes.byteLength}`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    version: view.getUint8(0),
    msgType: view.getUint8(1) as AlertMsgType,
    category: view.getUint8(2),
    severity: view.getUint8(3) as 1 | 2 | 3,
    distanceM: view.getUint16(4, true),
    patternId: view.getUint8(6) as HapticPatternId,
    seq: view.getUint8(7),
  };
}

export function encodeStatusPacket(s: StatusPacket): Uint8Array {
  const flags = (s.charging ? 0x01 : 0) | (s.buzzerEnabled ? 0x02 : 0);
  return new Uint8Array([
    Math.max(0, Math.min(100, Math.round(s.batteryPct))),
    s.firmwareMajor & 0xff,
    s.firmwareMinor & 0xff,
    s.lastSeq & 0xff,
    flags,
  ]);
}

export function decodeStatusPacket(bytes: Uint8Array): StatusPacket {
  if (bytes.byteLength !== 5) {
    throw new Error(`Invalid STATUS packet length: expected 5, got ${bytes.byteLength}`);
  }
  const flags = bytes[4] ?? 0;
  return {
    batteryPct: bytes[0] ?? 0,
    firmwareMajor: bytes[1] ?? 0,
    firmwareMinor: bytes[2] ?? 0,
    lastSeq: bytes[3] ?? 0,
    charging: (flags & 0x01) !== 0,
    buzzerEnabled: (flags & 0x02) !== 0,
  };
}

export function encodeConfigPacket(c: ConfigPacket): Uint8Array {
  return new Uint8Array([
    Math.max(0, Math.min(100, Math.round(c.intensity))),
    c.buzzerOn ? 1 : 0,
    c.quietMode ? 1 : 0,
  ]);
}

export function decodeConfigPacket(bytes: Uint8Array): ConfigPacket {
  if (bytes.byteLength !== 3) {
    throw new Error(`Invalid CONFIG packet length: expected 3, got ${bytes.byteLength}`);
  }
  return {
    intensity: bytes[0] ?? 0,
    buzzerOn: bytes[1] === 1,
    quietMode: bytes[2] === 1,
  };
}

export const PATTERN_DESCRIPTIONS: Record<HapticPatternId, { label: string; pulses: number[] }> = {
  1: { label: 'One long buzz (Moderate)', pulses: [450] },
  2: { label: 'Two buzzes (High)', pulses: [220, 120, 220] },
  3: { label: 'Three strong pulses + beep (Critical)', pulses: [180, 90, 180, 90, 220] },
  4: { label: 'Short rising chime + click (Test)', pulses: [120, 80, 120] },
  5: { label: 'One soft click (Connected / ride start)', pulses: [90] },
};
