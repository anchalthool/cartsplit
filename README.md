# CartSplit MVP

Mobile-first grocery receipt splitter. Upload one or more screenshots/photos from the same order, let Gemini reconstruct a deduplicated item list, assign items to friends, split shared items and order-level fees, then create the exact expense in Splitwise.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Open it on your phone over the same Wi-Fi

Run the LAN-specific dev command:

```bash
npm run dev:lan
```

On macOS, get your Wi-Fi IP:

```bash
ipconfig getifaddr en0
```

If it prints something like `10.0.0.127`, open this on your phone while both devices are on the same Wi-Fi:

```text
http://10.0.0.127:3000
```

If the laptop version works but the phone cannot connect:

1. Keep the terminal running and confirm Next.js shows a `Network:` address.
2. Make sure the phone is on the same Wi-Fi, not cellular-only or a guest Wi-Fi.
3. In macOS **System Settings → Network → Firewall**, allow incoming connections for Node/Terminal if prompted.
4. Some apartment, office, hotel, university, and guest Wi-Fi networks block device-to-device traffic. In that case local LAN access will not work even though the app is healthy; deploy to Vercel or test through a network that allows local devices to communicate.

## Environment variables

```env
GEMINI_API_KEY=your_gemini_key
SPLITWISE_ACCESS_TOKEN=your_splitwise_personal_access_token
```

The UI works without API keys through **Try demo**. Real image scanning requires Gemini. Sending the final expense requires Splitwise.

## Multi-image scanning

- Use **Take photo** for the camera.
- Use **Add screenshots** to select multiple images at once.
- You can keep adding images to the thumbnail tray, remove mistakes, and scan the whole batch together.
- The Gemini prompt treats all selected images as one order and explicitly reconstructs the union of items while removing lines repeated by overlapping screenshots.
- Re-scanning the batch preserves existing item assignments when the item name, quantity, and total price remain unchanged.
- Current batch limit: 8 images, 15 MB per image.

## Split rules

- Quantity-based items are assigned with `− / +` controls.
- Shared items split equally among the selected people.
- Tax, delivery, service fee, tip, and discounts are distributed equally across everyone in the order.
- Calculations are performed in cents so rounding always reconciles to the exact bill total.

## Scripts

```bash
npm run dev       # localhost
npm run dev:lan   # localhost + other devices on your LAN
npm run build
npm run start
```
