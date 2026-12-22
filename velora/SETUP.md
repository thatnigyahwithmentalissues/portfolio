# VELORA setup

There are two versions of the same site.

| | Demo | Live |
| --- | --- | --- |
| Build | `npm run build` (to `dist/`) | `npm run build:live` (to `dist-live/`) |
| Runs on | GitHub Pages | Cloudflare |
| Bookings | Stay in the visitor's browser for 2 hours | Saved in the salon's database |
| Calendar and WhatsApp | Shows a preview, sends nothing | Real entries and messages |

Run the tests with `npm test`.

## Before a client goes live
Change `src/data/salon.js`, `src/styles/tokens.css`, the photos and `public/favicon.svg`. Never put staff phone numbers, calendar addresses or keys in any file: this repository is public.

### 1. Cloudflare (website and database)
1. `npx wrangler login`
2. `npx wrangler d1 create velora`, then put the id it prints in `wrangler.jsonc`.
3. `npx wrangler d1 migrations apply velora --remote`

### 2. Google login
1. In Google Cloud, create a project and set up the consent screen.
2. Create an OAuth client of type "Web application". Add the site's address under Authorised JavaScript origins.
3. Save the client ID as `GOOGLE_CLIENT_ID`.

To use real Google login in the demo too, add the GitHub Pages address as an origin and build with `PUBLIC_GOOGLE_CLIENT_ID` set.

### 3. Google Calendar
1. In the same project, turn on the Google Calendar API.
2. Create a service account and a JSON key for it.
3. The owner and each barber open Google Calendar, share their calendar with the service account's email, and choose "Make changes to events".
4. Save the key file's `client_email` as `GOOGLE_SA_EMAIL` and `private_key` as `GOOGLE_SA_KEY`. Then delete the key file.

Barbers can block their own time by adding any event marked Busy to that calendar. Use an all-day Busy event for a day off.

### 4. WhatsApp
1. Create a Meta business app with WhatsApp and a sender number. Check Meta's current prices for India.
2. Create a permanent access token.
3. Create three **Utility** templates in English (`en`): `velora_booking_new`, `velora_booking_changed` and `velora_booking_cancelled`. Change the first line to suit each one.

```
New booking at VELORA.
Service: {{1}}
Barber: {{2}}
Time: {{3}}
Customer: {{4}}, {{5}}
Amount: {{6}}, paid at the salon.
```

4. On the `new` and `changed` templates, add a "Visit website" button with a dynamic address: `https://YOUR-SITE/visit/{{1}}`. It opens the page where staff correct the amount or mark a no-show. The `cancelled` template has no button.
5. Get the owner's and every barber's agreement to receive these messages.

### 5. Secrets
Run `npx wrangler secret put NAME` for each one and paste the value when asked.

| Name | Value |
| --- | --- |
| `LINK_SECRET` | A random password of 40 or more characters. Changing it breaks old visit links. |
| `STAFF_CONTACTS` | `{"owner":{"phone":"91XXXXXXXXXX","calendar":"owner@example.com"},"imran":{"phone":"...","calendar":"..."}}` with every barber id from `salon.js` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` | From steps 2 and 3 |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | From step 4 |
| `WHATSAPP_API_VERSION` | Optional. The version shown in Meta's dashboard |
| `TURNSTILE_KEY`, `TURNSTILE_SECRET` | From Cloudflare Turnstile, for spam protection |

### 6. Publish and check
1. `npm run build:live`, then `npx wrangler deploy`.
2. Make one booking. Check both calendars and both phones. Change it, then cancel it, and check again.
3. Failed messages retry on their own for a few hours. To see any that gave up: `npx wrangler d1 execute velora --remote --command "SELECT * FROM outbox WHERE done_at IS NULL"`

## Try the live version on your own computer
Create `.dev.vars` (git ignores it) with `DRY_RUN="1"` and a `LINK_SECRET`. Then run `npx wrangler d1 migrations apply velora --local`, `npm run build:live` and `npm run worker`. Dry run sends nothing to Google or WhatsApp.
