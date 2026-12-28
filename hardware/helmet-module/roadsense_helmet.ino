/*
 * RoadSense Helmet Module Firmware — Protocol v1
 *
 * WARNING: UNTESTED — no physical hardware has been built or road-tested yet.
 * Target: ESP32-C3 SuperMini / XIAO ESP32-C3 + DRV2605L + coin LRA/ERM motor
 * Libraries: NimBLE-Arduino, Adafruit DRV2605 Library
 */

#include <Wire.h>
#include <NimBLEDevice.h>
#include <Adafruit_DRV2605.h>

// Pin configuration constants
static constexpr int PIN_SDA = 6;
static constexpr int PIN_SCL = 7;
static constexpr int PIN_BUZZER = 3;
static constexpr int PIN_STATUS_LED = 8;
static constexpr int PIN_BATTERY_ADC = 0;

// RoadSense BLE Protocol v1 UUIDs
static constexpr const char* RS_SERVICE_UUID     = "7a1e0001-5c3b-4d1e-9b2a-52d0ad5e0001";
static constexpr const char* RS_ALERT_CHAR_UUID  = "7a1e0002-5c3b-4d1e-9b2a-52d0ad5e0001";
static constexpr const char* RS_STATUS_CHAR_UUID = "7a1e0003-5c3b-4d1e-9b2a-52d0ad5e0001";
static constexpr const char* RS_CONFIG_CHAR_UUID = "7a1e0004-5c3b-4d1e-9b2a-52d0ad5e0001";

static Adafruit_DRV2605 drv;
static NimBLECharacteristic* statusChar = nullptr;

static uint8_t cfgIntensity = 80;
static bool cfgBuzzerOn = true;
static bool cfgQuietMode = false;
static uint8_t lastSeq = 0;
static unsigned long lastPacketMs = 0;

// Play DRV2605L waveform (verify effect numbers against TI DRV2605L datasheet Table 11.2)
void playPattern(uint8_t patternId) {
  if (cfgQuietMode || cfgIntensity == 0) return;

  drv.stop();
  switch (patternId) {
    case 1: // Moderate: one long buzz (Effect 47 = Buzz 1 100%)
      drv.setWaveform(0, 47);
      drv.setWaveform(1, 0);
      drv.go();
      break;
    case 2: // High: two strong buzzes (Effect 14 = Strong Buzz 100%)
      drv.setWaveform(0, 14);
      drv.setWaveform(1, 14);
      drv.setWaveform(2, 0);
      drv.go();
      break;
    case 3: // Critical: pulsing strong x3 + short buzzer tone
      drv.setWaveform(0, 52);
      drv.setWaveform(1, 52);
      drv.setWaveform(2, 52);
      drv.setWaveform(3, 0);
      drv.go();
      if (cfgBuzzerOn) {
        tone(PIN_BUZZER, 2200, 160);
      }
      break;
    case 4: // Test click + chime
      drv.setWaveform(0, 1);
      drv.setWaveform(1, 0);
      drv.go();
      if (cfgBuzzerOn) tone(PIN_BUZZER, 1600, 90);
      break;
    case 5: // Ride start / connected soft click
    default:
      drv.setWaveform(0, 4);
      drv.setWaveform(1, 0);
      drv.go();
      break;
  }
}

void notifyStatus() {
  if (!statusChar) return;
  uint8_t batteryPct = 85; // Replace with calibrated ADC voltage divider curve on hardware
  uint8_t flags = (cfgBuzzerOn ? 0x02 : 0x00);
  uint8_t payload[5] = { batteryPct, 0, 1, lastSeq, flags };
  statusChar->setValue(payload, 5);
  statusChar->notify();
}

class AlertCallbacks : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic* chr, NimBLEConnInfo&) override {
    std::string val = chr->getValue();
    if (val.size() != 8) return;
    const uint8_t* bytes = reinterpret_cast<const uint8_t*>(val.data());
    if (bytes[0] != 1) return; // Protocol version 1 only

    uint8_t patternId = bytes[6];
    lastSeq = bytes[7];
    lastPacketMs = millis();

    digitalWrite(PIN_STATUS_LED, HIGH);
    playPattern(patternId);
    notifyStatus();
    digitalWrite(PIN_STATUS_LED, LOW);
  }
};

class ConfigCallbacks : public NimBLECharacteristicCallbacks {
  void onWrite(NimBLECharacteristic* chr, NimBLEConnInfo&) override {
    std::string val = chr->getValue();
    if (val.size() != 3) return;
    const uint8_t* bytes = reinterpret_cast<const uint8_t*>(val.data());
    cfgIntensity = bytes[0] > 100 ? 100 : bytes[0];
    cfgBuzzerOn = (bytes[1] == 1);
    cfgQuietMode = (bytes[2] == 1);
  }
};

void setup() {
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_STATUS_LED, OUTPUT);
  Wire.begin(PIN_SDA, PIN_SCL);

  if (drv.begin()) {
    drv.selectLibrary(1);
    drv.setMode(DRV2605_MODE_INTTRIG);
  }

  NimBLEDevice::init("RoadSense Helmet");
  NimBLEServer* server = NimBLEDevice::createServer();
  NimBLEService* service = server->createService(RS_SERVICE_UUID);

  NimBLECharacteristic* alertChar = service->createCharacteristic(
    RS_ALERT_CHAR_UUID,
    NIMBLE_PROPERTY::WRITE_NR
  );
  alertChar->setCallbacks(new AlertCallbacks());

  statusChar = service->createCharacteristic(
    RS_STATUS_CHAR_UUID,
    NIMBLE_PROPERTY::NOTIFY | NIMBLE_PROPERTY::READ
  );

  NimBLECharacteristic* configChar = service->createCharacteristic(
    RS_CONFIG_CHAR_UUID,
    NIMBLE_PROPERTY::READ | NIMBLE_PROPERTY::WRITE
  );
  configChar->setCallbacks(new ConfigCallbacks());
  uint8_t initCfg[3] = { cfgIntensity, 1, 0 };
  configChar->setValue(initCfg, 3);

  service->start();
  NimBLEAdvertising* adv = NimBLEDevice::getAdvertising();
  adv->addServiceUUID(RS_SERVICE_UUID);
  adv->start();

  lastPacketMs = millis();
}

void loop() {
  // Light sleep idle placeholder when no BLE alerts received for 10 min
  delay(250);
}
