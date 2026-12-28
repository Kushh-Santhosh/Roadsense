# RoadSense Clip-On Helmet Module (ESP32-C3 Firmware)

> **UNTESTED: no hardware yet.**  
> This firmware has NOT been compiled on `arduino-cli` in this environment or tested on physical hardware. Verify DRV2605L effect numbers, battery ADC divider scaling, and enclosure thermals once parts arrive.

## Safety Notice
- **Removable clip-on mount only.** Never drill, cut, sand, or modify a helmet shell or EPS liner.
- **Never cover the rider's ears** with speakers or headphones. Alerts are felt through vibration and an optional soft piezo cue outside the ear cavity.

## Bill of Materials (Prototype)
| Part | Qty | Purpose |
|---|---|---|
| ESP32-C3 SuperMini (or XIAO ESP32-C3) | 1 | BLE 5.0 microcontroller |
| TI DRV2605L breakout board | 1 | I2C haptic waveform driver |
| Coin vibration motor (10 mm, 3 V) | 1–2 | Tactile hazard alerts |
| Miniature piezo buzzer | 1 | Optional short critical alert beep |
| 3.7 V 350 mAh LiPo + TP4056/built-in charger | 1 | Power |
| Removable silicone/clip strap mount | 1 | Non-destructive shell attachment |

## Wiring Table
| Component Pin | ESP32-C3 Pin |
|---|---|
| DRV2605L `SDA` | GPIO 6 |
| DRV2605L `SCL` | GPIO 7 |
| DRV2605L `VIN` / `GND` | 3V3 / GND |
| Piezo buzzer `+` | GPIO 3 |
| Status LED | GPIO 8 |
| Battery voltage divider | GPIO 0 (ADC) |

See [docs/HELMET-PROTOCOL.md](../../docs/HELMET-PROTOCOL.md) for the exact 8-byte ALERT, 5-byte STATUS, and 3-byte CONFIG packet layout mirrored in `src/lib/ble/protocol.ts`.
