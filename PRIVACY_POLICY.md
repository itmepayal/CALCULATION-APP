# Privacy Policy

**Calculation**  
**Effective date:** December 20, 2026  
**Last updated:** December 20, 2026

> **Before publication:** The developer has asked to keep the current contact and website placeholders for now. Replace `your.email@example.com` and `https://YOUR-USERNAME.github.io/calculation-privacy/` with verified, working details before publishing this policy or releasing the app.

## 1. Introduction

This Privacy Policy explains how the Calculation mobile application (the “App”) handles information. The App provides general, scientific, and specialist calculators, including an optional currency converter. It does not require an account and the project does not configure an App-operated user-data backend.

## 2. Information the App handles

The App processes calculation inputs and results to perform calculations. If you use calculation history, favorites, graphing, unit conversion, currency conversion, or settings, the App can save related history, selections, preferences, and cached currency data on your device.

The App’s source code does not include an account system, advertising integration, analytics SDK, crash-reporting service, or app backend. It does not request your name, email address, contacts, or location as part of normal calculator use. The Rate Us screen currently has no configured destination; it informs you that a rating was not sent.

## 3. Information stored on your device

Calculation history, favorite tools, graph history, unit-converter preferences, currency history and preferences, cached exchange rates, and app settings are stored locally using Android app storage through AsyncStorage. This lets the App restore state after it closes and use cached exchange rates when offline. The App does not add a separate encryption layer to these stored records.

The App uses the clipboard only when you choose a Copy action. When you choose a Share action, selected content is passed to the Android share sheet. The App does not continuously read clipboard contents.

## 4. Network requests and third parties

When you use currency conversion and the needed rates are not already available from cache, the App requests currency data from the public Frankfurter API at `api.frankfurter.dev`. The requests ask for rates and currency names. The inspected App code does not include your calculation amount, account details, or a device identifier in those requests.

Frankfurter is an independent service. Its current FAQ states that it does not collect or log personal data, IP addresses, or request URLs, and that its public instance provides aggregate traffic statistics through a self-hosted Plausible Analytics instance. Provider practices can change; consult [Frankfurter](https://frankfurter.dev/) for its current information. The App does not integrate a separate analytics service.

The self-hosted Plausible instance is described by Frankfurter as part of its own aggregate traffic statistics operation. The App does not send events directly to a Plausible endpoint.

The App is built with Expo and React Native libraries that provide platform functionality. No app data transmission to an Expo service was found in the inspected source or configuration. Android and Google Play may process information under their own policies when you use the platform or install the App. See the [Google Privacy Policy](https://policies.google.com/privacy).

## 5. Advertising and analytics

The inspected project contains no advertising SDK or ad display feature, and no analytics SDK or app-configured analytics endpoint. It does not access an advertising identifier through app code. No personalized or non-personalized ads are implemented in the inspected build.

## 6. Permissions

The app configuration explicitly declares `MODIFY_AUDIO_SETTINGS` for calculator audio behavior. The generated Android manifest inspected for this project also showed `INTERNET`, `VIBRATE`, `READ_EXTERNAL_STORAGE` (limited to Android SDK 32), `WRITE_EXTERNAL_STORAGE` (limited to SDK 32), and `SYSTEM_ALERT_WINDOW`. Network access supports currency conversion; vibration supports haptics. The storage and overlay entries appear to come from dependencies or development tooling, and no matching user-facing app feature was found. The final production AAB permissions have not been verified; this policy must be reconciled with the actual release artifact before publication.

The App does not request location, camera, microphone, contacts, or photo-library access in the inspected `app.json` and generated manifest. Platform or dependency changes may change the release manifest.

## 7. Data sharing and sale

The App’s code does not sell user information or share local calculation history for advertising or analytics. Local calculation and preference records are not sent to an App-operated server. Currency requests are sent to Frankfurter as described above. Copy and Share actions can make information available to the clipboard or another app only when you initiate those actions; the receiving app then handles it under its own practices.

## 8. Retention and deletion

Local records remain on the device until you clear them, remove the App’s data, or uninstall the App. You can clear calculation history from the History screen. **Clear All App Data** in Settings removes the App’s registered storage keys and resets in-memory preferences. App deletion does not control records that may have been copied, shared with another app, backed up by device/platform settings, or processed by an external service.

The App has no account and no App-operated server-side user records, so account deletion is not applicable. The App cannot delete information held by Android, Google Play, the clipboard, a share recipient, or an external provider.

## 9. Security

The App stores its records in Android app storage and uses HTTPS endpoints for currency requests. The project does not implement a separate encryption layer for locally stored records. No system can be represented as completely secure; protect your device and avoid retaining sensitive information in calculation history on a shared device.

## 10. Children’s privacy

The App is a general-purpose calculator and is not described in this project as directed to children. The App does not require an account and the inspected code contains no App-operated personal-data collection backend. This statement is not a child-safety certification or a determination of the audience settings required by an app store. Parents or guardians with a privacy question can contact the developer using the details below once the placeholder has been replaced.

## 11. Your choices and requests

You can use the App without creating an account. You can review and clear calculation history, and use Clear All App Data to remove App-owned local records. The App does not provide an account portal or a server-side personal-data access/correction process because no account or App-operated user database is configured.

For questions or requests about this policy, contact the developer using the verified contact details published with the App. The current email below is a placeholder and is not a verified contact.

## 12. Changes to this Policy

This Policy may be updated when the App or its data practices change. The current version and effective date should be published at the public policy URL and made available in the App. Review this Policy after adding or changing any SDK, permission, network endpoint, advertising, analytics, feedback, or account feature.

## 13. Contact

Developer/publisher identity and contact details have not been verified in the project. Replace these placeholders before publication:

- **Email:** `your.email@example.com`
- **Public policy URL:** `https://YOUR-USERNAME.github.io/calculation-privacy/`
