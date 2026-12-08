# Local mobile and admin approval prototype

The mobile app and a local copy of `randesignxyz/sfa-backend-uxui` share one loopback API. Running the prototype does not change a hosted deployment.

## Start

From the mobile project:

```sh
npm run setup:admin
npm run dev:prototype
```

`setup:admin` downloads the admin project into ignored `work/sfa-backend-uxui`, pins the inspected revision, applies `integrations/admin/workspace.patch`, copies the registration page, installs the admin dependencies, and syncs the imported demo customers and shop photos. It is safe to rerun; it refuses to overwrite incompatible workspace edits.

The combined command starts:

- Mobile: **http://127.0.0.1:3000**
- Connected admin: **http://127.0.0.1:8771**
- Shared local API: **http://127.0.0.1:8787**

The connected admin uses port 8771 to avoid the existing admin on port 8770. Use the connected copy to review mobile registrations.

If the mobile preview is already running on port 3000, leave it running and start the other processes in separate terminals instead:

```sh
npm run dev:api
```

```sh
npm run dev:admin
```

Use `127.0.0.1` consistently for both browser tabs; browser sessions are host-specific. These services are local to this computer, not exposed to a phone on the network. Stop with Ctrl+C. The combined command shuts down its processes if any process fails or a required port is occupied.

## Try registration and review

1. On the mobile preview, select **Customer shop**, then **Register**.
2. Enter name, shop name, phone, and a map location. Registration opens **Waiting for approval**; it does not open the shop.
3. Open the connected admin. Under **Master Data → Customers**, select **App Registrations**.
4. The registration list opens directly. A local review session is established automatically; no key entry is needed.
5. Open the registration to review name, shop name, phone, map coordinates, submission date, status, and review history.
6. Choose **Approve**, or **Reject** and enter a reason. Review decisions are saved by the API, not browser state.
7. The mobile app checks status every 10 seconds while awaiting review. **Check status** refreshes immediately. Approved accounts enter the shop; rejected accounts see the review reason and remain blocked.
8. Sign out and log back in with the registered phone. The status and details survive page reloads and API restarts. Sessions expire after six hours and reset when the API restarts.

Registrations receive stable User IDs starting at `AR000001`. The API assigns these IDs and saves the next number; existing registrations receive IDs automatically without changing their approval status. Admin list search accepts the User ID.

Name/shop name/phone/location edits from Profile are saved through the API. Local orders are saved too, with totals calculated from the shared catalog on the server. The admin's existing sample purchase inquiry and C & L customer lists remain independent; registration approval does not create an ERP customer or populate those sample lists.

## Live demo updates

Use the development previews for live UI updates; manual page reloads are normally unnecessary. The mobile app remembers the SE/Customer version, current customer screen, cart, checkout delivery details, category, search, and list/grid choice in this browser tab. Registration details, approval decisions, and orders are saved by the local API. Explicit sign-out clears the customer tab's saved demo cart and screen.

The flag button in the customer header toggles directly between English and Khmer (ខ្មែរ). Switching updates customer interface labels immediately and remembers the choice in this browser. Cart contents and the current screen are preserved. Product names, codes, and customer-entered details keep their original text.

Global Settings → Navigation controls the customer bottom menu: Home, Orders (product browsing), and My Orders (history). Profile is available from the Home header. Visibility is saved in this browser; hiding a menu item preserves the current screen and cart.

Keep the API running during UI edits to retain the current login session. Restarting the API still requires logging in again with the existing phone number, but does not require registering again. Browser storage may be unavailable in private or restricted previews.

Checkout requires a delivery date, time (Cambodia time), and address. The registered location is selected by default; customers can edit the address or change the map pin. Optional delivery notes, the schedule, address, and coordinates are saved with the order. Expanding an order in My Orders shows its saved delivery details. Past delivery times are rejected.

## Stored data and scope

- Registrations and local orders: `.local-data/registrations.json`.
- The entire `.local-data` folder is ignored by Git. Do not commit or share it.
- Catalog: `lib/products.json`, reused by SE and the local service.
- Admin integration source: `integrations/admin/CustomerRegistrations.jsx` and `integrations/admin/workspace.patch`.
- Pinned admin revision: `a5a5bdd9a99c414b65a24c6d0e66050a5964e1e6`.
- Imported demo customers: `lib/demo/se-customers.json`. SE and admin show the same 31 imported customers; the admin also retains three existing samples. Source billing and shipping records remain distinct. Shop images are labeled demo photos.

**This is a local prototype, not production authentication.** Customer login identifies an account by phone without SMS verification. It must not be deployed publicly or used with real customer data. The API binds to loopback, restricts app origins, uses separate HttpOnly customer/admin sessions, and checks approval for protected catalog, profile, and order endpoints. Admin review is restricted to the connected admin browser origin on port 8771 and opens without a password; this is a local convenience, not production authentication. Production needs verified customer authentication, real admin identities/roles, and a hosted database.

Map tiles and Leaflet are loaded from external services, so maps need an internet connection. Registration also uses the same-origin `/api/location/address` proxy to look up a suggested full address through Photon/OpenStreetMap after selecting a pin. Lookups are debounced, serialized, and cached for one hour. Coordinates are sent to Photon for that lookup; customers can correct the resulting address or enter it manually if lookup fails. Local registration and review records are saved on this computer. No SMS, payment collection, or delivery booking is performed.

## Checks

```sh
npm run test:prototype
npx tsc --noEmit --incremental false
npm --prefix work/sfa-backend-uxui run build
```

Integration tests use temporary storage and loopback ports. They cover pending access, admin authentication, approve/reject behavior, duplicate phone normalization, invalid coordinates, server-side order pricing, persistence, logout, and origin restrictions. They do not create sample registrations in your running prototype.
