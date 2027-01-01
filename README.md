# HouseLit for Home Assistant

Official Home Assistant integration for the [HouseLit](https://apps.apple.com/us/app/wrist-assistant/id6759152098) Apple Watch app.

HouseLit connects your Apple Watch to Home Assistant with fast setup, real-time sync, native watch notifications, and tons of other features.

<p align="center">
  <a href="https://apps.apple.com/us/app/wrist-assistant/id6759152098">
    <img src="https://raw.githubusercontent.com/NylonDiamond/homeassistant-wrist-assistant/main/images/01-overview.png" alt="Your Home on Your Wrist" width="22%">
    <img src="https://raw.githubusercontent.com/NylonDiamond/homeassistant-wrist-assistant/main/images/02-entities.png" alt="50+ Entities" width="22%">
    <img src="https://raw.githubusercontent.com/NylonDiamond/homeassistant-wrist-assistant/main/images/03-customization.png" alt="Endless Customization" width="22%">
    <img src="https://raw.githubusercontent.com/NylonDiamond/homeassistant-wrist-assistant/main/images/04-features.png" alt="Features" width="22%">
  </a>
</p>

## What it does

- Pairs your watch with Home Assistant, through the iPhone app or with a code shown on the watch
- Adds the HouseLit panel to the Home Assistant sidebar, where you build the watch's complications, widgets, pages, settings and menus
- Keeps your watch and Home Assistant in real-time sync with a delta protocol so the watch stays fast and responsive on cellular, Wi-Fi, or iPhone-relay
- Supports 50+ Home Assistant entity types in the app, including lights, switches, locks, covers, valves, climate, fans, scenes, scripts, media players, vacuums, lawn mowers, water heaters, humidifiers, cameras, alarm panels, remotes, timers, sirens, updates, weather, calendars, todo lists, sensors, binary sensors, buttons, numbers, selects, input helpers, counters, device trackers, zones, events, images, automations, and persons
- Shows watch-optimized camera previews, live streams, and batched multi-camera views
- Native Apple push notifications with up to 4 inline entity action buttons (lights, covers, fans, climate, locks, scenes, scripts, and more)
- Home Assistant Remote entity control with native watch button and crown mapping
- Music Assistant integration: player, queue, and provider-aware metadata
- Status pages optimized for Siri, Shortcuts, watch tiles, and Quick Actions
- Ships a bundled `Watch Notification` script blueprint for no-YAML notification automations
- Supports more than one watch in the same home

## Install

### Recommended

The iPhone app is the easy path.

1. Install the HouseLit iPhone app.
2. Follow the onboarding steps in the app.
3. The iPhone app installs the Home Assistant integration through HACS for you. Home Assistant 2026.11 and later block HACS, so there install it from Marketplace (below) first.

A watch can also pair on its own, without the iPhone app. Install the integration with Marketplace or HACS (below), then pair the watch with a code from the panel (see "Pairing a device").

### Marketplace (Home Assistant 2026.11 and later)

Home Assistant 2026.11 replaces HACS with Marketplace, which is built in, and no longer loads HACS. HouseLit is in its catalog, so you need no GitHub account.

1. Go to `Settings` -> `Marketplace`. The first time, read and accept its warning.
2. Search for `HouseLit`.
3. Install it. Marketplace offers to add the integration by itself, so go through its dialog. If it does not offer that, restart Home Assistant, go to `Settings` -> `Devices & Services`, and add the `HouseLit` integration.
4. Open `HouseLit` in the sidebar, then on the Devices tab press `Pair`.

### HACS (Home Assistant before 2026.11)

1. Open HACS.
2. Go to `Integrations`.
3. Search for `HouseLit`.
4. Install it and restart Home Assistant.
5. Go to `Settings` -> `Devices & Services`.
6. Add the `HouseLit` integration.
7. Open `HouseLit` in the sidebar, then on the Devices tab press `Pair`.

### Manual

1. Copy `custom_components/wrist_assistant` into your Home Assistant `custom_components` folder.
2. Restart Home Assistant.
3. Add the `HouseLit` integration from `Settings` -> `Devices & Services`.

### Removing the integration

Deleting the integration in `Settings` -> `Devices & Services` keeps everything it stored: device pairings, watch pages and settings, custom complications, HTTP actions, page photos and client certificates. Adding it again picks all of that up, so your watch and iPhone reconnect without pairing again.

To remove a single watch or iPhone for good, open it in the panel, press `...` beside its name and choose `Remove device`, or delete its device in Home Assistant. To wipe everything, delete the integration, stop Home Assistant, delete every file and folder whose name starts with `wrist_assistant` in the `.storage` folder of your configuration directory, and start Home Assistant again.

## The HouseLit panel

The integration adds a `HouseLit` page to the Home Assistant sidebar. Everyone who signs in to Home Assistant sees it and manages their own devices. Administrators can also pair a device for someone else.

The panel has three parts:

- **Devices** shows your paired watches, iPhones and iPads, each with its first page. `Pair a device` adds one. Click a device to open it:
  - The list on the left holds its `Pages`, `Status pages`, `Menus` and, on a watch, `Complications` (on an iPhone or iPad, `Widgets`). `New page` is at the top. Drag a page to move it, or drop it on another device to put it there too.
  - The middle shows the page as the device shows it. Click it, or press `Edit page`, to change it.
  - `Settings` on the right holds everything else: gestures, moving between pages, notifications, voice, rooms, pairing and security, and more. The search finds a setting by name.
- **Library** shows every page, status page, menu and complication of every device in one place, and which devices have each one. `Who has what` is a table to put things on devices and take them off. Complications are for the watch face, and widgets for the iPhone Lock Screen, Home Screen and Control Center. The Library also holds what no one device owns: `HTTP actions` and `Camera framing` (how each camera is framed in alerts).
- **Home map** is the plan of your home, drawn here or scanned with HouseLit on an iPhone Pro or iPad Pro, with a pin for each device. The iPhone, the watch and a Home map tile show it.

The search at the top finds a page, a device or a setting. Press `/` to start typing.

A watch picks up a save the next time it checks. If the watch has none yet, the panel offers a start: an empty page, or the default settings and menus.

A watch with more than one home takes its watch settings and notification style from one of them, its main house (the first home it was set up with). On any other home, the watch's `Settings` says so instead of offering them.

Pro can be bought on the watch (`Settings`, `HouseLit Pro`) or on the iPhone.

### Pairing a device

Under Devices, press `Pair a device`. The same card is also on a watch's `Settings`, under `Pairing and security`. It asks what you are pairing:

1. **`iPhone`: a QR code.** The panel shows a QR code. On the iPhone, open HouseLit, choose `Pair with Home Assistant`, then `Scan QR code`, and point the camera at the code. An iPhone with no camera can use `No camera? Type a code` instead.
2. **`Apple Watch`: a code.** On the watch, open HouseLit and choose `Pair with Home Assistant`. It shows a six character code. Type it in the panel and choose `Look up`, check that the device named is yours, then press `Pair`. Codes last 10 minutes.

A device you pair is yours. An administrator can pick someone else under `Whose watch is this?`.

If your Home Assistant sits behind a proxy that asks for a client certificate (mTLS), import it once in the iPhone app. The phone hands it to Home Assistant, which keeps it for your Home Assistant user, and each of your watches gets it from there, including a watch paired with a code. You can also upload it in the panel, on a watch's `Settings`, under `Pairing and security`. A watch fetches it over a path the proxy does not guard, so pair it on your home address the first time. The certificate and its password are stored privately and never appear in a diagnostics download.

A watch can send its logs to Home Assistant from `Connection Health` on the watch. To read them, open the watch's device page (`Settings` -> `Devices & Services` -> `HouseLit`) and choose `Download diagnostics`. Tokens, passwords and the certificate are removed from the download.

## Beta versions

Beta builds are published as GitHub pre-releases. Home Assistant hides them unless you
opt in, so nothing changes until you turn this on. Betas pair with the TestFlight beta
of the iPhone app, and some features need both.

### With Marketplace or HACS

Marketplace (HACS before Home Assistant 2026.11) creates a `Pre-release` switch for each
downloaded repository, and ships it disabled so nobody lands on a beta by accident.
Turning it on is a one-time job.

1. Go to `Settings` -> `Devices & Services` -> `Marketplace` (or `HACS`) and open its devices list.
2. Open the `HouseLit` device.
3. On the Diagnostic card, click `+1 disabled entity`, then click `Pre-release`.
4. Open the settings gear and press `Enable`. Wait about 30 seconds.
5. Turn the `Pre-release` switch on.

Beta versions now appear in `Settings` -> `Updates` like any other update, with release
notes. Install one, then restart Home Assistant yourself.

Leave the switch on until the next stable release is out. If you turn it off while
running a beta, Home Assistant offers you the newest stable version, which may be older
than what you have, and presents it as an update.

### By hand

Download `Source code (zip)` from the newest release marked `Pre-release` on the
[releases page](https://github.com/NylonDiamond/homeassistant-wrist-assistant/releases),
replace `custom_components/wrist_assistant` with the copy from the zip, and restart
Home Assistant. There is no update notice this way.

### Going back to stable

Turn the `Pre-release` switch off after the stable release ships. If you are still on a
beta, install the stable version from Marketplace, or use HACS `Redownload` and pick it.

## Watch notifications

### `wrist_assistant.send_notification`

The easiest option is the bundled script blueprint called `Watch Notification`.
In Home Assistant, go to `Settings` -> `Automations & Scenes` -> `Blueprints` -> `Scripts`, then create a script from `Watch Notification`.

The blueprint is easier to set up in the UI and lets you choose a watch or phone, title, message, up to 4 entity buttons, custom labels, sound, priority, and auto-dismiss behavior.

If you want to call the service directly, use `wrist_assistant.send_notification` to send a message to one or all paired watches, through Apple's push service for an Apple Watch or iPhone and Google's (Firebase Cloud Messaging) for a Wear OS watch or Android phone.

`target` accepts a watch `device_id` (copy it from the device page under `Settings` -> `Devices & Services` -> `HouseLit`), or a phone's (an iPhone or an Android phone) to send to that phone alone. Omit `target` to broadcast to every paired watch.

A watch set to Fast gets its alerts through the phones of the same Home Assistant user, which mirror them to the wrist: an Apple Watch through the iPhones, a Wear OS watch through the Android phones, never across the two. A watch set to Reliable, or one whose user has no phone of its kind with the app, gets them directly. Each phone gets an alert once, however many of its user's watches it is for.

Icons in `actions` are SF Symbol names; the Android apps draw each as the matching Material icon. The named sounds play on Android phones and Wear OS watches too, at Active and Time sensitive priority; Critical keeps the alarm sound there, and a custom file name plays the priority's own sound. Silent drops the sound there and keeps the buzz; use `priority: passive` for an alert that waits quietly in the shade.

If you see `<device> has not registered for notifications yet`, that watch or phone has not checked in for notifications. Open HouseLit on it and let it fully sync once, then try the notification again. `No watch has registered for notifications yet` means no paired watch has: pair one first (see "Pairing a device").

If it still fails:

1. On an Apple Watch, verify `Settings` -> `Notifications` -> `HouseLit` is enabled. On a Wear OS watch or an Android phone, check `Settings` -> `Apps` -> `HouseLit` -> `Notifications`.
2. Reopen HouseLit on the watch and pull to refresh if needed.
3. Retry the notification after the watch reconnects.
4. If it still will not register, re-pair the watch or reinstall the watch app.

```yaml
service: wrist_assistant.send_notification
data:
  target: "" # leave empty to send to all watches, or paste a watch device_id
  title: "Front Door Alert"
  message: "Motion detected at the front door."

  # Optional camera snapshot shown in the notification
  image: "camera.front_door"
  snapshot_width: 720 # optional, 256-1024 (default 1024); smaller loads faster
  snapshot_quality: 75 # optional, 40-90 (default 80)

  sound: "Doorbell-Single.caf"
  push_type: "alert"
  tag: ""
  group: ""
  priority: "time-sensitive"

  data:
    auto_dismiss: false

  actions:
    - entity_id: "light.porch"
      label: "Porch"
      icon: "lightbulb.fill"

    - entity_id: "lock.front_door"
      label: "Lock"
      icon: "lock.fill"

    - entity_id: "cover.garage_door"
      label: "Garage"
      icon: "door.garage.open"

    - entity_id: "alarm_control_panel.home"
      label: "Alarm"
      icon: "shield.fill"
```

## Security and privacy

**Pairing.** When the iPhone app pairs a watch, the integration stores a per-device secret and binds it to the Home Assistant user who was signed in. A device paired by code works the same way: the device makes its own secret, and the integration binds it to the Home Assistant user who typed the code in the panel (or, for an administrator, the person picked under `Whose watch is this?`). Nothing is paired until someone signed in to Home Assistant confirms the code, a code lasts 10 minutes, and the panel warns when the request came from outside your network. Every call from a paired device then runs as its user, the same way the Home Assistant Companion app works. A watch paired by a non-admin cannot call admin-only services (restart, add-on control, and so on). Only the user who paired a device, or an admin, can pair it again. If a phone or watch is lost, open it in the panel, press `...` beside its name and choose `Remove device`; disabling the user in Home Assistant also cuts off every device they paired.

**Push relay.** Apple push notifications must be signed with the app's APNs key, which cannot ship inside a public integration. Notifications are therefore sent through a relay at `push.houselit.app` (formerly `push.wrist-assistant.com`), run by the developer, which signs them and hands them to Apple, or to Google's Firebase Cloud Messaging for an Android phone or Wear OS watch. The relay receives the notification title, body, action buttons and data, the device push token, and the watch id. It keeps nothing after Apple or Google accepts the message. Camera images in notifications are never sent to the relay: the push carries a short-lived link back to your own Home Assistant, and the device fetches the image from there.

## Need help?

- HouseLit site: <https://houselit.app/>
- HouseLit docs: <https://docs.houselit.app/>
- Community Discord: <https://discord.gg/6zmNK2jA5P>
- Open an issue: <https://github.com/NylonDiamond/homeassistant-wrist-assistant/issues>

## License

[GPL-3.0](LICENSE)
