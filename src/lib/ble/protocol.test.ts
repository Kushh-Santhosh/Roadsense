import { describe, expect, it } from 'vitest';
import {
  decodeAlertPacket,
  decodeConfigPacket,
  decodeStatusPacket,
  encodeAlertPacket,
  encodeConfigPacket,
  encodeStatusPacket,
  PROTOCOL_VERSION,
} from '@/lib/ble/protocol';

describe('RoadSense Helmet BLE protocol v1', () => {
  it('encodes and decodes 8-byte ALERT packets byte-for-byte with uint16 LE distance', () => {
    const encoded = encodeAlertPacket({
      version: PROTOCOL_VERSION,
      msgType: 0x01,
      category: 2, // waterlogged
      severity: 3, // critical
      distanceM: 310, // 0x0136 -> LE [0x36, 0x01]
      patternId: 3,
      seq: 255,
    });
    expect(Array.from(encoded)).toEqual([1, 1, 2, 3, 0x36, 0x01, 3, 255]);
    const decoded = decodeAlertPacket(encoded);
    expect(decoded).toEqual({
      version: 1,
      msgType: 0x01,
      category: 2,
      severity: 3,
      distanceM: 310,
      patternId: 3,
      seq: 255,
    });
  });

  it('encodes and decodes 5-byte STATUS packets', () => {
    const bytes = encodeStatusPacket({
      batteryPct: 84,
      firmwareMajor: 0,
      firmwareMinor: 1,
      lastSeq: 12,
      charging: true,
      buzzerEnabled: true,
    });
    expect(Array.from(bytes)).toEqual([84, 0, 1, 12, 0x03]);
    expect(decodeStatusPacket(bytes)).toEqual({
      batteryPct: 84,
      firmwareMajor: 0,
      firmwareMinor: 1,
      lastSeq: 12,
      charging: true,
      buzzerEnabled: true,
    });
  });

  it('encodes and decodes 3-byte CONFIG packets', () => {
    const bytes = encodeConfigPacket({ intensity: 75, buzzerOn: true, quietMode: false });
    expect(Array.from(bytes)).toEqual([75, 1, 0]);
    expect(decodeConfigPacket(bytes)).toEqual({ intensity: 75, buzzerOn: true, quietMode: false });
  });
});
