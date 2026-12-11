# Issue Timer for solidtime (unofficial)

An unofficial fork of the [solidtime browser extension](https://github.com/solidtime-io/browser-extension), made for self-hosted setups. It is not affiliated with or endorsed by solidtime.

Changes compared to the original (December 2026):

- The tracking button works on a self-hosted Plane: set its address under **Instance Settings → Self-hosted Plane URL**.
- Instance settings are kept in extension storage, so the buttons on issue pages talk to your own solidtime instance instead of the cloud.
- Own name and icon.

Licensed under AGPL-3.0, like the original. See [LICENSE.md](LICENSE.md) and [PRIVACY.md](PRIVACY.md).

## Setup for a self-hosted solidtime instance

1. Install the extension and copy its ID from `chrome://extensions`.
2. In solidtime, create a public OAuth client for the extension as described in the [self-hosting guide](https://docs.solidtime.io/self-hosting/guides/docker), with the redirect `https://<extension-id>.chromiumapp.org/`.
3. In the extension, open **Instance Settings** and enter your instance URL and that client ID.
4. Sign in.

The solidtime cloud does not accept sign-ins from this fork, because its OAuth client only allows the official extension.

If your Plane, Linear or Jira is served over https, your solidtime instance has to be https as well: browsers block requests from an https page to an http server.

## Features

- ⏱️ **Quick Time Tracking** - Start and stop timers directly from issue pages
- 🔗 **Platform Integration** - Works seamlessly with Linear, Jira, and Plane
- 🎯 **Issue Context** - Automatically captures issue IDs and titles in your time entries
- 🏢 **Organization Management** - Switch between multiple organizations
- 🔒 **Secure OAuth** - Safe authentication with PKCE
- 🌐 **Self-Hosted Support** - Connect to your own Solidtime instance

## Supported Platforms

| Platform | Tracker Position |
| --- | ----------- |
| Linear |<img  alt="Screenshot 2025-12-17 at 16 13 10" src="https://github.com/user-attachments/assets/3324196b-61f7-4b66-b2af-b7007de7e3a6" /> |
| Jira | <img alt="Screenshot 2025-12-17 at 16 22 20" src="https://github.com/user-attachments/assets/d3d24ff0-6a87-44cc-a7f6-0fce459a5456" /> |
| Plane | <img alt="Screenshot 2025-12-17 at 16 23 54" src="https://github.com/user-attachments/assets/716570b8-7f30-4475-9f42-403ae5894b2e" /> |


More coming soon!

### Self-hosted Plane

Running your own Plane? Open the extension's instance settings, enter its address under **Self-hosted Plane URL** and reload your Plane tabs. The tracking button then shows up on your instance as well.

## Setup

### For Self-Hosted Instances

If you're using a self-hosted Solidtime instance, see the [Docker setup guide](https://docs.solidtime.io/self-hosting/guides/docker) for instructions on configuring browser extension access.

## Development

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
npm install
```

### Development

```bash
# Chrome
npm run dev

# Firefox
npm run dev:firefox
```

### Build

```bash
# Chrome
npm run build

# Firefox
npm run build:firefox
```

### Release

Push a version tag, for example `git tag v0.0.9 && git push origin v0.0.9`. The release workflow takes the version from the tag (the `0.0.0` in `package.json` is a placeholder) and submits to the Chrome Web Store and Firefox Add-ons once the run is approved.

## License

See the main [Solidtime repository](https://github.com/solidtime-io/solidtime) for license information.
