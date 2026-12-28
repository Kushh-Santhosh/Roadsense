import {
  encodeAlertPacket,
  encodeConfigPacket,
  RS_ALERT_CHAR_UUID,
  RS_CONFIG_CHAR_UUID,
  RS_SERVICE_UUID,
  type AlertPacket,
  type ConfigPacket,
} from '@/lib/ble/protocol';

interface WebBleDevice {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryService: (uuid: string) => Promise<{
        getCharacteristic: (uuid: string) => Promise<{
          writeValueWithoutResponse: (data: Uint8Array) => Promise<void>;
          writeValue: (data: Uint8Array) => Promise<void>;
        }>;
      }>;
    }>;
  };
  addEventListener: (ev: string, fn: () => void) => void;
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

class HelmetBleClient {
  private device: WebBleDevice | null = null;
  private alertChar: { writeValueWithoutResponse: (data: Uint8Array) => Promise<void> } | null = null;
  private configChar: { writeValue: (data: Uint8Array) => Promise<void> } | null = null;
  private reconnectAttempts = 0;

  getDeviceName(): string | null {
    return this.device?.name ?? null;
  }

  isConnected(): boolean {
    return Boolean(this.device?.gatt?.connected && this.alertChar);
  }

  async connect(): Promise<string> {
    if (!isWebBluetoothSupported()) {
      throw new Error(
        'Web Bluetooth is not supported in this browser (e.g. Safari/iPhone). Use the Virtual Helmet Simulator below.',
      );
    }

    const nav = navigator as Navigator & {
      bluetooth: { requestDevice: (opts: unknown) => Promise<WebBleDevice> };
    };
    const device = await nav.bluetooth.requestDevice({
      filters: [{ services: [RS_SERVICE_UUID] }],
      optionalServices: ['battery_service', 'device_information'],
    });
    this.device = device;
    this.reconnectAttempts = 0;

    device.addEventListener('gattserverdisconnected', () => {
      this.alertChar = null;
      this.configChar = null;
      this.scheduleReconnect();
    });

    await this.attachGatt();
    return device.name || 'RoadSense Helmet';
  }

  private async attachGatt() {
    if (!this.device?.gatt) return;
    const server = await this.device.gatt.connect();
    const service = await server.getPrimaryService(RS_SERVICE_UUID);
    this.alertChar = await service.getCharacteristic(RS_ALERT_CHAR_UUID);
    this.configChar = await service.getCharacteristic(RS_CONFIG_CHAR_UUID);
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= 5 || !this.device) return;
    const delayMs = 1000 * 2 ** this.reconnectAttempts;
    this.reconnectAttempts += 1;
    window.setTimeout(() => {
      this.attachGatt().catch(() => this.scheduleReconnect());
    }, delayMs);
  }

  async sendAlert(pkt: AlertPacket): Promise<Uint8Array> {
    const bytes = encodeAlertPacket(pkt);
    if (this.alertChar) {
      await this.alertChar.writeValueWithoutResponse(bytes).catch(() => {});
    }
    return bytes;
  }

  async sendConfig(cfg: ConfigPacket): Promise<Uint8Array> {
    const bytes = encodeConfigPacket(cfg);
    if (this.configChar) {
      await this.configChar.writeValue(bytes).catch(() => {});
    }
    return bytes;
  }
}

export const helmetBleClient = new HelmetBleClient();
