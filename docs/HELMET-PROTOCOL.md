# RoadSense Helmet BLE Protocol v1

**Status:** Draft specification · Prototype hardware in development (not yet physically built or road-tested).

## GATT Service & Characteristics

- **Primary Service (`RS_SERVICE_UUID`):** `7a1e0001-5c3b-4d1e-9b2a-52d0ad5e0001`
- Also exposed: standard Battery Service (`0x180F`) and Device Information Service (`0x180A`).

| Characteristic | UUID | Properties | Length |
|---|---|---|---|
| **ALERT** | `7a1e0002-5c3b-4d1e-9b2a-52d0ad5e0001` | Write Without Response | 8 bytes |
| **STATUS** | `7a1e0003-5c3b-4d1e-9b2a-52d0ad5e0001` | Notify | 5 bytes |
| **CONFIG** | `7a1e0004-5c3b-4d1e-9b2a-52d0ad5e0001` | Read / Write | 3 bytes |

## ALERT Packet (8 bytes)

| Byte | Field | Values |
|---|---|---|
| 0 | Protocol version | `1` |
| 1 | Message type | `0x01` hazard ahead, `0x02` clear, `0x03` test, `0x04` ride start, `0x05` ride end |
| 2 | Hazard category | `1` pothole, `2` waterlogged, `3` open drain, `4` manhole, `5` debris/construction, `6` uneven road, `7` cracks, `8` fallen tree, `9` damaged edge, `15` other |
| 3 | Severity | `1` moderate, `2` high, `3` critical |
| 4–5 | Distance (metres) | `uint16`, little-endian |
| 6 | Haptic pattern ID | `1`–`5` (see below) |
| 7 | Sequence number | `uint8`, wraps at 255 |

## STATUS Packet (5 bytes)

| Byte | Field |
|---|---|
| 0 | Battery percentage (`0`–`100`) |
| 1 | Firmware major version |
| 2 | Firmware minor version |
| 3 | Last sequence number received |
| 4 | Flags (`bit0` = charging, `bit1` = buzzer enabled) |

## CONFIG Packet (3 bytes)

| Byte | Field |
|---|---|
| 0 | Vibration intensity (`0`–`100`) |
| 1 | Buzzer on (`1`) / off (`0`) |
| 2 | Quiet mode on (`1`) / off (`0`) |

## Haptic Patterns (all under 1.2 s)

| Pattern ID | Meaning | Feel | Suggested DRV2605L Effect |
|---|---|---|---|
| 1 | Moderate hazard ahead | One long buzz | Effect 47 (`Buzz 1 – 100%`) |
| 2 | High hazard ahead | Two buzzes | Effect 14 (`Strong Buzz – 100%`) ×2 |
| 3 | Critical / very close | Three strong pulses + short beep | Effect 52 (`Pulsing Strong 1`) ×3 + buzzer |
| 4 | Test | Short rising chime + click | Effect 1 (`Strong Click – 100%`) |
| 5 | Connected / ride started | One soft click | Effect 4 (`Sharp Click – 100%`) |
