# Connected Ventures
Standalone Next.js + TypeScript website reconstructed from the user's Figma Sites export. Seven routes: Home, About, Subsidiaries, Services, Why Us, Careers, Contact. Each one also in Arabic under `/ar` (right to left); every word of both languages is in `app/copy.ts`.

## Run locally
Node.js 20+ recommended.
```bash
npm install
npm run dev
```
Open http://localhost:3000. For production: `npm run build` then `npm start`.

## Design source
The Figma connector could not access the linked file. The local .site archive was decoded for text, colors, geometry, and original artwork. Original vector paths were exported into SVG assets, with the original hero JPEG. Desktop spacing is adapted to responsive web layout; Inter regular and bold are bundled locally with their OFL license; Alexandria is approximated by Inter. The dedicated Subsidiaries frame had no content, so it reuses the original eight-piece artwork from About. No actual external group or social URLs were supplied. Framework and card styling are responsive approximations.

## Contact
Contact details from the Figma are placeholders, not verified business details. Use a real address and real delivery backend before production. The demo copies the inquiry; if NEXT_PUBLIC_CONTACT_EMAIL is configured, it opens the email application. It does not submit to a server.
