# Butterfly 🦋

A Chrome extension that creates a colorful animated butterfly whenever you click on a webpage. Choose which designs appear and customize their size, opacity, and flight speed.

## Features

- 12 original butterfly designs.
- A butterfly appears at the position of each click on supported webpages.
- Randomly selects from the designs enabled in the collection.
- Customizable animation opacity, size, and flight speed.
- Enable or disable butterfly effects at any time.
- Select all designs or restore the default selection.
- Multiple butterflies can animate independently; there is no configured maximum count.
- Preferences are saved with Chrome Storage Sync.

## Installation (Developer Mode)

1. Download or clone this repository.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the `butterfly_extension` project folder (the folder containing `manifest.json`).
6. Open a regular HTTP or HTTPS webpage and click to see the effect.

To update a locally loaded copy, replace the project files and select **Reload** on the extension card at `chrome://extensions`.

## Usage

1. Select the Butterfly icon in Chrome's toolbar.
2. Enable or disable butterfly effects.
3. Adjust opacity, size, and flight speed.
4. Choose one or more designs from the collection.
5. Click anywhere on a supported webpage. A selected design will appear and fly away.

If one design is selected, that design is used every time. If multiple designs are selected, one is chosen randomly for each click.

## Project structure

```text
butterfly_extension/
├── assets/
│   └── *.svg
├── butterflyAnimation.css
├── butterflyCollection.js
├── contentScript.js
├── manifest.json
├── popup.css
├── popup.html
├── popup.js
├── LICENSE
└── README.md
```

## Adding a butterfly design

1. Add its SVG file to `assets/`.
2. Add one entry to `butterflyCollection.js` with a unique `id`, display `name`, matching `file`, and `enabledByDefault` value.
3. Reload the extension from `chrome://extensions`.

The popup collection is generated from this registry; its selected count is calculated dynamically.

## Permissions and access

The extension requests the `storage` permission to save settings. Its content script runs on HTTP and HTTPS webpages so it can respond to clicks there. Chrome restricts extensions from running on certain protected pages, including Chrome internal pages and the Chrome Web Store.

## Privacy

The extension stores its preferences using `chrome.storage.sync`. It does not need an account, collect personal information, or send browsing activity to a developer-controlled server.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE). All butterfly artwork and code in this repository are original work owned by the project author.


## Extension icon

The extension uses a custom neon butterfly icon in the Chrome toolbar, extension details, and popup header. Icon assets are stored in `icons/` at 16×16, 48×48, and 128×128 pixels.
