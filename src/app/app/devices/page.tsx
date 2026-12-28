'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Bluetooth, Car, Volume2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { encodeAlertPacket, PROTOCOL_VERSION, type HapticPatternId } from '@/lib/ble/protocol';
import { helmetBleClient, isWebBluetoothSupported } from '@/lib/ble/client';
import { speakWarning, triggerVibration } from '@/lib/device/output';
import { HelmetSimulator } from '@/components/devices/HelmetSimulator';

export default function DevicesPage() {
  const [connectedName, setConnectedName] = useState<string | null>(null);
  const [intensity, setIntensity] = useState(80);
  const [lastPacket, setLastPacket] = useState<Uint8Array | null>(null);
  const [seq, setSeq] = useState(0);
  const bleSupported = useSyncExternalStore(
    () => () => {},
    () => isWebBluetoothSupported(),
    () => true,
  );

  const pairHelmet = async () => {
    try {
      const name = await helmetBleClient.connect();
      setConnectedName(name);
      toast.success(`Connected to ${name}`);
    } catch (err) {
      toast.info(err instanceof Error ? err.message : 'Could not connect to helmet module.');
    }
  };

  const sendTestAlert = async (severity: 1 | 2 | 3, patternId: HapticPatternId, label: string) => {
    const nextSeq = (seq + 1) & 0xff;
    setSeq(nextSeq);
    const pkt = {
      version: PROTOCOL_VERSION,
      msgType: 0x03 as const,
      category: 1,
      severity,
      distanceM: severity === 3 ? 60 : 200,
      patternId,
      seq: nextSeq,
    };
    const bytes = encodeAlertPacket(pkt);
    setLastPacket(bytes);
    await helmetBleClient.sendAlert(pkt);
    triggerVibration(patternId === 3 ? [180, 90, 180, 90, 220] : [140, 80, 140]);
    toast.success(`${label} sent to simulator${connectedName ? ` & ${connectedName}` : ''}.`);
  };

  const handleIntensityChange = async (value: number) => {
    setIntensity(value);
    await helmetBleClient.sendConfig({ intensity: value, buzzerOn: true, quietMode: false });
  };

  const testCarSpeakers = () => {
    speakWarning('RoadSense test alert. Pothole ahead, 200 metres. Proceed carefully.', {
      language: 'en',
      chime: true,
      severity: 'high',
      boost: 0.4,
    });
    toast.success('Played test alert through your active speakers.');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Helmet &amp; car audio</h1>
        <p className="text-sm text-[var(--rs-text-muted)]">
          Pair our clip-on helmet prototype over Bluetooth LE, test alerts in the simulator, or
          check your car&apos;s Bluetooth audio.
        </p>
      </div>

      {/* Helmet pairing */}
      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Bluetooth className="h-5 w-5 text-[var(--rs-orange)]" />
            <div>
              <h2 className="text-base font-bold">Clip-on helmet module</h2>
              <p className="text-xs text-[var(--rs-text-muted)]">
                Prototype hardware: in development · removable mount, no helmet drilling
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--rs-text-muted)]">
            {connectedName ? `Connected: ${connectedName}` : 'Not paired'}
          </span>
        </div>

        {!bleSupported && (
          <p className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--rs-text-muted)]">
            Web Bluetooth is not available in Safari or on iPhone/iPad. It works in Chrome and Edge
            on Android, macOS, Windows, and ChromeOS. Use the simulator below on this device; iPhone
            BLE support arrives with our future native app.
          </p>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={pairHelmet}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--rs-navy)] px-4 text-sm font-semibold text-white hover:bg-[var(--rs-navy-elevated)]"
          >
            <Bluetooth className="h-4 w-4 text-[var(--rs-orange)]" />
            <span>Pair helmet module</span>
          </button>
          <button
            type="button"
            onClick={() => sendTestAlert(2, 4, 'Test buzz')}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[var(--rs-border)] px-4 text-sm font-semibold hover:bg-[var(--rs-surface-muted)]"
          >
            <Zap className="h-4 w-4 text-[var(--rs-orange)]" />
            <span>Test buzz</span>
          </button>
          <button
            type="button"
            onClick={() => sendTestAlert(3, 3, 'Critical alert')}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
          >
            <span>Test critical alert</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <label htmlFor="helmet-intensity">Vibration intensity</label>
            <span className="font-mono tabular-nums">{intensity}%</span>
          </div>
          <input
            id="helmet-intensity"
            type="range"
            min={20}
            max={100}
            step={5}
            value={intensity}
            onChange={(e) => handleIntensityChange(Number(e.target.value))}
            className="w-full accent-[var(--rs-orange)]"
          />
        </div>
      </section>

      <HelmetSimulator lastPacketBytes={lastPacket} intensity={intensity} />

      {/* Car speakers */}
      <section className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Car className="h-5 w-5 text-[var(--rs-orange)]" />
          <div>
            <h2 className="text-base font-bold">Car speakers</h2>
            <p className="text-xs text-[var(--rs-text-muted)]">No extra hardware required</p>
          </div>
        </div>
        <p className="text-sm text-[var(--rs-text-muted)]">
          Pair your phone with your car&apos;s Bluetooth as you normally do. RoadSense&apos;s spoken
          warnings will play through the car speakers. Deeper car display integration (Android Auto
          / CarPlay) is future work.
        </p>
        <button
          type="button"
          onClick={testCarSpeakers}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--rs-orange)] px-4 text-sm font-bold text-[#142536] hover:bg-[var(--rs-orange-hover)]"
        >
          <Volume2 className="h-4 w-4" />
          <span>Test car speakers</span>
        </button>
      </section>
    </div>
  );
}
