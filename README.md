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
The Connect form sends through Resend (`app/api/contact`, settings in `.env.example`); until its key is set the form says plainly that nothing was sent. Company addresses are in `app/company-sites.ts`.
