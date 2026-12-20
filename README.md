# Calculation

<p align="center">
  <img src="assets/images/icon.png" width="112" alt="Calculation app icon" />
</p>

<h3 align="center">A multi-tool calculator for everyday maths, science, finance, and conversions.</h3>

<p align="center">
  <a href="https://expo.dev/"><img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white" alt="Expo SDK 58" /></a>
  <a href="https://reactnative.dev/"><img src="https://img.shields.io/badge/React%20Native-0.88-20232A?logo=react&logoColor=61DAFB" alt="React Native 0.88" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6.0" /></a>
  <img src="https://img.shields.io/badge/Platforms-Android%20%7C%20iOS%20%7C%20Web-16865A" alt="Configured platforms: Android, iOS, and web" />
</p>

Calculation is a React Native and Expo app that brings a standard and scientific calculator together with graphing, specialist maths and finance tools, unit conversion, and currency conversion. It is configured for Android, iOS, and web; the screenshots in this repository show the Android interface.

## 📱 Application Screenshots

<p align="center">
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.54.jpeg" width="200" alt="Calculation App Home Screen - Calculator and tool shortcuts" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.53.jpeg" width="200" alt="Standard Calculator - Everyday arithmetic operations" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.53%20%282%29.jpeg" width="200" alt="Scientific Calculator - Advanced mathematical functions" />
</p>

<p align="center">
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.51%20%281%29.jpeg" width="200" alt="Specialized Calculator Hub - Mathematics and geometry tools" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.51%20%282%29.jpeg" width="200" alt="More Tools - Additional calculator categories" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.51%20%283%29.jpeg" width="200" alt="Age Calculator - Age and date breakdown" />
</p>

<p align="center">
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.52%20%281%29.jpeg" width="200" alt="Loan Calculator - Loan amount, interest rate, and duration" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.52.jpeg" width="200" alt="Percentage Calculator - Percentage calculations" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.52%20%282%29.jpeg" width="200" alt="Unit Converter - Measurement conversion tools" />
</p>

<p align="center">
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.53%20%281%29.jpeg" width="200" alt="Graph Calculator - Mathematical function plotting" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.54.jpeg" width="200" alt="Currency Converter - USD to INR conversion" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.51.jpeg" width="200" alt="Settings - Appearance and calculator preferences" />
</p>

<p align="center">
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.50.jpeg" width="200" alt="Calculation History - Saved mathematical expressions" />
  <img src="assets/screenshort/WhatsApp%20Image%202026-12-20%20at%2015.06.50%20%281%29.jpeg" width="200" alt="Favorites - Saved calculator tools" />
</p>

## Features

### Calculators and maths

- **Standard calculator** for everyday arithmetic, with calculation history and previous-answer support.
- **Scientific calculator** with trigonometric and logarithmic functions, powers, roots, constants, and expression editing.
- **Graph calculator** for function and parametric plots.
- **Smart Math Solver** for equation and polynomial solving.
- **Specialized maths and STEM tools**, including HCF/LCM, percentages, circle and polygon measurements, triangles and Pythagorean calculations, 3D volume and surface area, statistics, combinatorics, number-base conversion, and Ohm’s law.

### Finance and everyday tools

- **Finance:** loan, GST, SIP, business, and interest/fixed-deposit calculators.
- **Everyday calculators:** percentage and tip, BMI, age, and fuel/trip estimates.
- **Room and material estimates:** room area, tiles, paint, and concrete calculations.
- **Unit converter:** categories include length, weight, temperature, area, volume, speed, time, data storage, pressure, energy, power, angle, fuel consumption, frequency, force, torque, density, electrical units, cooking measurements, clothing/shoe sizes, and number systems.
- **Currency converter:** fetches exchange-rate data from the public Frankfurter API and stores a local cache for offline use.

### Personalization and saved data

- Calculation history, favorites, graph history, and saved converter preferences.
- Theme surface choices include dark, AMOLED, glass, light, and system, with configurable accent themes.
- Settings for calculator sound, haptics, motion preferences, display precision, and text sizing.
- Copy and share actions for supported calculations and results.
- **Clear All App Data** in Settings removes app-owned local data.

The app UI is currently English and has no app-wide language selector or localization system.

## Technology

| Technology                         | Use in this project                                                                                              |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| React Native 0.88                  | Cross-platform application UI.                                                                                   |
| Expo SDK 58                        | App runtime, native modules, and build configuration.                                                            |
| TypeScript 6                       | Typed application and calculation logic.                                                                         |
| Expo Router                        | Application entry and root navigation container. Most app screens are selected inside the main screen component. |
| AsyncStorage                       | On-device history and preferences.                                                                               |
| React Native Reanimated            | UI motion and interaction animation.                                                                             |
| Decimal.js                         | Decimal arithmetic in calculation utilities.                                                                     |
| React Native SVG                   | Vector-drawn UI and graph-related visuals.                                                                       |
| Expo Audio, Haptics, and Clipboard | Calculator sound, haptic feedback, and user-initiated copy actions.                                              |

## Project structure

```text
CALCULATION-APP/
├── assets/
│   ├── audio/                 # Calculator key sound
│   ├── images/                # App, adaptive, splash, and UI assets
│   └── screenshort/           # Android app screenshots used above
├── src/
│   ├── app/                   # Expo Router root layout and app entry
│   ├── components/            # Screens, calculator tools, and UI components
│   ├── constants/             # App info, theme tokens, and screen types
│   ├── context/               # Theme and app preferences context
│   ├── hooks/                 # Theme and platform hooks
│   └── utils/                 # Calculator, finance, converter, and solver logic
├── app.json                   # Expo app and native configuration
├── eas.json                   # EAS build profiles
├── package.json               # Dependencies and npm scripts
├── PRIVACY_POLICY.md          # Privacy policy source
└── privacy-policy.html        # Standalone policy page for GitHub Pages
```

## Getting started

### Prerequisites

- Node.js **22.13 or later**, as required by [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/).
- npm.
- For `npm run android`, Android Studio, Android SDK tools, and an available emulator or connected Android device.
- For a cloud production build, an Expo account and the EAS CLI.

### Install and run

```bash
git clone https://github.com/itmepayal/CALCULATION-APP.git
cd CALCULATION-APP
npm ci
npm start
```

Use the Expo development server to open the app in a supported development environment. The project includes `expo-dev-client`; use a matching development build when a native module is unavailable in Expo Go.

Available platform scripts:

```bash
npm run android
npm run ios
npm run web
```

The Android command requires local Android tooling. The iOS command requires the relevant Apple development environment. The web command starts the configured Expo web target.

## 📱 Android Device Compatibility

### Android target and SDK levels

| Item                             | Verified project information                                                                                                                                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform                         | Android is configured in Expo and is the platform shown in the repository screenshots.                                                                                                                                |
| Application ID                   | `com.payalyadav.calculation` (`expo.android.package` in `app.json`).                                                                                                                                                  |
| Minimum Android version          | Expo SDK 58 default: Android 7.0 (API 24) or later. This project does not pin `minSdkVersion` in a native Gradle project or with `expo-build-properties`.                                                             |
| Target Android SDK               | Expo SDK 58 default: API 36. This project does not explicitly override `targetSdkVersion`.                                                                                                                            |
| Compile Android SDK              | Expo SDK 58 default: API 37. This is the SDK used to compile the app, not the minimum Android version needed to run it.                                                                                               |
| React Native architecture        | Expo SDK 58 uses the React Native New Architecture; the legacy architecture cannot be selected for this SDK.                                                                                                          |
| Android CPU architectures (ABIs) | No ABI filter or architecture list is configured in the checked-in app/EAS configuration, and no generated Android project or release artifact is present to inspect. Supported ABIs are therefore not asserted here. |
| Orientation                      | `app.json` sets `orientation` to `portrait`; landscape support is not claimed.                                                                                                                                        |

The SDK-level defaults above come from the [Expo SDK 58 reference](https://docs.expo.dev/versions/v58.0.0/); the architecture behavior is documented in Expo’s [New Architecture guide](https://docs.expo.dev/guides/new-architecture/). These are not explicit project pins. No Android release build or API 24/25 device test was performed, so the SDK baseline is not a claim of tested runtime compatibility on every Android version. Check the generated or signed release artifact before relying on a specific minimum SDK, target SDK, compile SDK, or ABI for distribution.

### Devices, layout, and connectivity

- The app is touch-oriented and includes Android phone screenshots. The UI uses React Native window sizing and safe-area layout, but no tablet-specific certification or device test matrix is included in this repository.
- Android system text-entry fields use the platform keyboard. No dedicated hardware-keyboard compatibility statement is available.
- Android’s hardware Back action is handled by the app to return through its in-app screen history; pressing Back at Home is left to Android.
- The configured portrait orientation means landscape behavior is not part of the documented support target.
- Standard, scientific, graphing, and specialist calculations run locally. Internet access is needed to fetch fresh currency rates and currency metadata from Frankfurter. Previously cached rates can be used offline; refreshing rates requires a connection.
- `app.json` explicitly requests `android.permission.MODIFY_AUDIO_SETTINGS` for the audio feature. The final merged manifest may include permissions contributed by dependencies; verify the production artifact before release.

### Android installation

#### Option 1: Install a release APK

There is no verified release APK or download URL in this repository, so no download link is provided. If a trusted APK is supplied by the project maintainer, download it from that source, open the file on the Android device, allow installation from that source if Android prompts, install it, then launch **Calculation**. Do not install an APK from an unverified source.

#### Option 2: Run a development build

The project includes `expo-dev-client`. Expo Go compatibility has not been verified for this app, so use a development build made for this project when testing its native modules. With Node.js, npm, Android tooling, and an emulator/device available:

```bash
npm ci
npm run android
```

`npm run android` runs `expo start --android`; it starts the development server and opens the Android target. First build and install a compatible development client using the `development` profile in [EAS Android builds](#eas-android-builds) below, then start Metro with `npm run android`.

#### Option 3: Build an Android APK or AAB

Use the EAS `preview` profile for an internal installable APK, or `production` for a store-oriented Android App Bundle (AAB). EAS defaults to AAB for production when no APK build type is specified. Commands are in [EAS Android builds](#eas-android-builds) below. No built artifact is currently checked into this repository.

### Checks

```bash
npm run lint
npm test -- --runInBand
npx tsc --noEmit
```

### EAS Android builds

The repository defines `development`, `preview`, and `production` profiles in `eas.json`. Install and authenticate EAS CLI, then select a profile explicitly:

```bash
npm install --global eas-cli
eas login
eas build --platform android --profile development
eas build --platform android --profile preview
eas build --platform android --profile production
```

Production build and store release require valid signing credentials and the relevant store account. These commands start remote builds; they do not publish an app automatically.

## Privacy

Calculation stores history and preferences locally with AsyncStorage. The currency converter requests rate and currency metadata from Frankfurter; no account, ads, or analytics SDK is configured in the inspected project. Read the complete [Privacy Policy](PRIVACY_POLICY.md) or open the standalone [privacy-policy.html](privacy-policy.html).

The HTML page is prepared for root-directory GitHub Pages hosting, but its public URL and the repository’s Pages setting have not been verified. The policy still contains the requested support-email and policy-URL placeholders.

## Contributing

Issues and focused pull requests are welcome. Please include a clear description of the change and steps to reproduce or verify user-visible fixes. Run the lint, test, and TypeScript checks above before submitting when your change affects code.

## License

No `LICENSE` file is present in this repository. No open-source license is currently specified; do not assume the code or assets are available for reuse.

## Project links

- [Repository](https://github.com/itmepayal/CALCULATION-APP)
- [Issues and bug reports](https://github.com/itmepayal/CALCULATION-APP/issues)
- [Privacy policy source](PRIVACY_POLICY.md)
- [Privacy policy webpage source](privacy-policy.html)
