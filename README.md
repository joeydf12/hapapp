# Hap

Nederlandse calorieteller voor op de telefoon. Gewone HTML, CSS en JavaScript, zonder buildstap.

## Gebruiken

De app heeft een webserver nodig (dubbelklikken op `index.html` werkt niet).

- **Online:** zet GitHub Pages aan bij *Settings > Pages > Deploy from a branch > main / (root)*.
- **Lokaal:** `python3 -m http.server` en open http://localhost:8000.

Zet de pagina op een iPhone op je beginscherm via *Deel > Zet op beginscherm*.

## Goed om te weten

- Buiten Claude werken de AI-functies (foto herkennen, schatten uit tekst, coach) niet.
- Gegevens staan dan alleen in de browser op dat apparaat. Maak af en toe een back-up via *Ik > Back-up maken*.

## Synchroniseren met Supabase

Gebruikt het project *Dashboardpersonal*, tabel `hap_docs`, met toegang per gebruiker (RLS).
Instellingen staan in `js/config.js`; de database-opzet in `supabase/hap_docs.sql`.
Inloggen doe je in de app bij *Ik > Synchroniseren*.

De app is statisch en leest geen `.env`. Gebruik je later een server of buildstap, zie `.env.example`.

## Indeling

| Map | Inhoud |
| --- | --- |
| `css/` | opmaak |
| `js/core/` | opslag, dagboek en knopacties |
| `js/ui/` | panelen en formulieren |
| `js/input/` | foto, barcode, spraak en schatten |
| `js/screens/` | de schermen |
| `js/features/` | losse functies (porties, koken, doelen, rapporten, ...) |
| `js/config.js` | koppeling met Supabase |
| `js/start.js` | start de app |
| `data/` | productlijsten en fotokoppeling |
| `img/` | productafbeeldingen en app-icoon |

De scripts delen één globale ruimte. Sommige bestanden in `features/` breiden een eerdere functie uit, dus houd de volgorde in `index.html` aan.

## Bronnen

- Voedingswaarden: NEVO-online 2025/9.0, RIVM, CC BY 4.0.
- Productafbeeldingen: Ingredient Atlas, CC0, met AI gemaakt.
- Portiegroottes en de extra producten zijn schattingen.
