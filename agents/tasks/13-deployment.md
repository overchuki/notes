# Task 13 — Store deployment

## Purpose

Ship signed builds to Google Play and the App Store. Task 12 defines and verifies the CI build pipeline; this task owns store credentials, release signing, listings, review, rollout, and rollback. It starts only when the app is feature-complete and task 12 is green.

## Dependencies

- Tasks 00–12 implemented; smoke suite passes on both platforms.
- Stable IDs: `ios.bundleIdentifier` and `android.package` are both `com.overchuki.notes`.
- Task 12's CI pipeline (planned) produces an Android debug APK and an iOS simulator app.
- Accounts and fees (not free):
  - Apple Developer Program: **$99/year**.
  - Google Play Console: **$25 one-time**.
- A privacy policy URL and support contact.
- Signing credentials. Prefer EAS-managed credentials; keep local keystores/API keys out of git.

## Release pipeline

1. **Tag a release** (`v1.0.0`) and bump `expo.version` plus the native build number.
2. **Build** production artifacts:
   - Android: AAB for Play, plus an APK for sideloading/smoke.
   - iOS: archive for App Store Connect.
3. **Run the task 12 smoke suite** against the exact release build on a physical Android phone and a physical iPhone.
4. **Submit** to internal/test tracks, then promote.
5. **Staged rollout**: Android 10–20% → 50% → 100%; iOS phased release.
6. **Monitor** crashes and reviews; pause the rollout or submit a fixed build if needed.
7. **OTA updates** only for JS/assets that are compatible with the installed native binary. Native/config changes require a new store build.

## Tooling decision

- **EAS Build + EAS Submit** is the default: Expo-native signing, credentials, versioning, and store submission. Task 12's planned GitHub Actions builds are the free verification path; release builds can run on EAS or in CI.
- **Fastlane** is the fallback if EAS submission cannot express a store requirement, or if the release must stay entirely in GitHub Actions.
- Do not submit debug builds. Do not commit keystores, `.p8` keys, Play service-account JSON, or `.mobileprovision` files.

## Release checklist

### Both platforms
- [ ] `expo.version` and build numbers incremented.
- [ ] App icon, adaptive icon, splash, and dark variants final.
- [ ] Display name, description, keywords, category, support URL, privacy policy.
- [ ] Screenshots for the required device sizes; no placeholder text.
- [ ] Age/content rating questionnaire completed.
- [ ] Data safety / App Privacy answers match what the app actually stores.
- [ ] Permissions and purpose strings (notifications, etc.) reviewed.
- [ ] No debug menu, test data, or development-only deep links.
- [ ] Release build passes the task 12 smoke suite on physical devices.

### Android
- [ ] AAB signed with the release keystore (or Play App Signing).
- [ ] `versionCode` incremented.
- [ ] Internal testing track installs and launches.
- [ ] Data safety form and store listing complete.
- [ ] Staged rollout configured; halt plan documented.

### iOS
- [ ] Bundle ID and provisioning profiles match `com.overchuki.notes`.
- [ ] `CFBundleShortVersionString` / `CFBundleVersion` incremented.
- [ ] App Store Connect app record, agreements, tax, and banking complete.
- [ ] TestFlight build installs and launches.
- [ ] App Privacy answers and export-compliance answer complete.
- [ ] Phased release configured.

## CI release workflow (future)

Add a tag-triggered workflow only after task 12 is stable:

```yaml
on:
  push:
    tags: ["v*"]
```

It should:

- run the full test + smoke gate;
- build release artifacts with secrets from GitHub Environments;
- upload artifacts;
- submit to TestFlight/internal track;
- require a manual approval environment before production rollout.

Keep signing secrets in GitHub Environments or EAS credentials, never in the repo.

## Acceptance criteria

- A signed Android AAB is accepted by Google Play internal testing.
- A signed iOS build is accepted by TestFlight.
- Both release builds pass the task 12 smoke matrix on physical devices.
- Store listings, privacy/data-safety forms, screenshots, and ratings are complete.
- Rollout and rollback steps are documented and have been dry-run once.
- Credentials are stored outside git and are recoverable by the owner.

## Out of scope for this task

- Paid acquisition, analytics dashboards, and crash-reporting vendors.
- Localization beyond English unless requested.
- Remote push notifications (local reminders are the current scope).
- Web deployment; mobile stores are the target.

## Open scoping questions

1. Store submission: EAS Submit vs Fastlane (EAS default confirmed)?
2. Store accounts/credentials availability (Apple $99/year, Play $25 — accounts exist?)?
3. Privacy policy URL and support contact — values?
4. Rollout strategy details (staged percentages, halt plan).
5. OTA policy details (which native/config changes force a new store build).
