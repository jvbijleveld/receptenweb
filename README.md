# Receptenbeheer (web)

Webapp om recepten te bekijken, te beheren en stap voor stap te koken, vormgegeven als een
handgeschreven receptenschrift. De gegevens komen uit de API van `recipe-manager`; inloggen gaat met
Google.

React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Hook Form en Zod.

## Lokaal draaien

Nodig: Node 26 (met npm 11) en een draaiende `recipe-manager`.

```sh
npm ci
cp .env.example .env   # vul daarna de waarden in
npm run dev            # http://localhost:5173
```

| Variabele | Betekenis |
|---|---|
| `VITE_API_BASE_URL` | Adres van de API, inclusief het contextpad (standaard `/api`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth-client; de backend accepteert alleen tokens van zijn eigen client |

Beide komen in de JavaScript van de app terecht en zijn dus openbaar: zet er geen geheimen in.

Sta `http://localhost:5173` toe als JavaScript-origin bij de OAuth-client in de Google Cloud Console.
De backend staat voor CORS standaard de poorten 5173 en 5183 toe.

## Controles

```sh
npm run lint
npm test
npm run build      # controleert ook de types
npm audit
```

GitHub Actions draait deze controles bij elke pull request, bij elke push naar `main` en wekelijks. Daar
wordt ook de Docker-image gebouwd en getest met `docker/smoke-test.sh`. De CI publiceert niets.

`npm update` en `npm audit fix` kunnen met npm 10 vastlopen op `Cannot read properties of null (reading
'edgesOut')`. Gebruik dan npm 11, bijvoorbeeld met `npx npm@11 update`.

## Opbouw

| Map | Inhoud |
|---|---|
| `src/api` | Aanroepen naar de API |
| `src/auth` | Inloggen, het token en de dialoog bij een verlopen sessie |
| `src/hooks` | Queries en mutaties (TanStack Query) |
| `src/offline` | Opgehaalde gegevens bewaren op het toestel |
| `src/sw`, `build` | De service worker en de Vite-plugin die hem bouwt |
| `src/pages`, `src/components` | Schermen en onderdelen |
| `src/utils` | Losse functies, zoals het samenvoegen van de boodschappenlijst |
| `tests` | Tests van de bestanden in `public`, `index.html` en `build` |
| `docker` | nginx-configuratie, security headers en smoke-test |
| `docs/api/openapi.json` | Beschrijving van de API |
| `docs/ontwerp` | Schermafbeeldingen van het ontwerp en de bron van de pictogrammen |
| `public` | Pictogrammen en het manifest voor het beginscherm |

## Pictogrammen

`public/favicon.svg` is met opzet eenvoudig, zodat het pannetje op 16 bij 16 pixels herkenbaar blijft. De
PNG-bestanden zijn met de hand gemaakt uit `docs/ontwerp/pictogram.svg`, met een schermafbeelding van
Chrome (`--headless=new --disable-gpu --force-color-profile=srgb --screenshot`). Met de GPU aan vallen de
randen iets anders uit. Maak ze opnieuw als de tekening verandert:

| Bestand | `viewBox` |
|---|---|
| `icon-maskable-512.png` | `0 0 512 512` |
| `icon-512.png`, `icon-192.png`, `apple-touch-icon.png` (180 bij 180) | `64 64 384 384` |

Bewaar ze zonder alfakanaal, want iOS maakt doorzichtige delen zwart.

## Inloggen

De app stuurt het Google ID-token mee als bearer token en bewaart het in `localStorage`. Het token is
ongeveer een uur geldig. Antwoordt de API met 401, dan verschijnt een dialoog om opnieuw in te loggen;
de pagina blijft staan, zodat ingevulde gegevens niet verloren gaan. Het verlopen token blijft tot die tijd
staan, omdat daaruit blijkt van wie de bewaarde recepten zijn.

De backend bepaalt wie toegang heeft (`ALLOWED_EMAILS`) en laat alleen de eigenaar een recept wijzigen
of verwijderen.

## Installeren en offline gebruik

Chrome op Android biedt aan de app te installeren, via de knop "App installeren" op de receptenlijst of via
het menu van Chrome. De app opent dan zonder adresbalk.

- **De app zelf** wordt bewaard door de service worker (`/sw.js`). Met internet haalt die bij het openen
  altijd eerst de nieuwste `index.html` op; pas zonder antwoord binnen drie seconden start de bewaarde versie.
  Een nieuwe service worker wacht tot alle pagina's van de oude versie gesloten zijn, zodat een open pagina
  nooit vanzelf herlaadt. Adressen onder `/api` laat hij met rust.
- **Recepten** staan in `localStorage`, per e-mailadres: de lijst en elk recept dat met internet geopend is.
  Ze verdwijnen bij uitloggen en als iemand anders inlogt. Verandert de vorm van deze gegevens, verhoog dan
  `VERSION` in `src/offline/savedData.ts`.
- **Wijzigen** kan alleen met internet. Een mislukte opdracht wordt niet later alsnog uitgevoerd.

`npm run dev` gebruikt geen service worker. Test die met een productiebuild:

```sh
npm run build
npm run preview -- --port 5183
```

Open `http://localhost:5183` (de backend staat deze poort toe; voeg hem voor het inloggen ook toe als
JavaScript-origin bij de OAuth-client) en zet in de ontwikkelaarstools van Chrome onder Application, Service
workers de optie "Offline" aan. Met "Unregister" ruim je de service worker weer op.

## Uitrollen

```sh
VITE_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com sh build-image.sh
```

Dit bouwt de image voor de Raspberry Pi (arm64) en **pusht die meteen** als
`jvbijleveld/recepten-web`, met twee tags: `latest` en de git-SHA van de commit (12 tekens). Het script
stopt als er nog wijzigingen zijn die niet gecommit zijn.

Terugdraaien: rol de image uit met de SHA-tag van een eerdere commit in plaats van `latest`.

- De app verwacht de API op hetzelfde domein onder `/api`; Traefik verzorgt die route. Staat de API
  elders, pas dan ook `connect-src` aan in `docker/security-headers.conf`.
- nginx luistert zonder root op poort 80. Daarvoor is Docker 20.10 of nieuwer nodig.

## API-beschrijving

`docs/api/openapi.json` wordt met de hand bijgehouden, omdat de backend zelf geen beschrijving
publiceert. Werk het bestand bij als de API verandert.
