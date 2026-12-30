# Hap

Nederlandse calorieteller voor op de telefoon. Gewone HTML, CSS en JavaScript, zonder buildstap.

## Gebruiken

De app heeft een webserver nodig (dubbelklikken op `index.html` werkt niet).

- **Online:** zet GitHub Pages aan bij *Settings > Pages > Deploy from a branch > main / (root)*.
- **Lokaal:** `python3 -m http.server` en open http://localhost:8000.

Zet de pagina op een iPhone op je beginscherm via *Deel > Zet op beginscherm*.

## Goed om te weten

- Getypte tekst en barcodes (Open Food Facts) werken altijd. Foto's en de coach gebruiken AI: die knoppen verschijnen pas als de AI aanstaat, zie hieronder.
- Gegevens staan dan alleen in de browser op dat apparaat. Maak af en toe een back-up via *Ik > Back-up maken*.

## Synchroniseren met Supabase

Gebruikt het project *Dashboardpersonal*, tabel `hap_docs`, met toegang per gebruiker (RLS).
Instellingen staan in `js/config.js`; de database-opzet in `supabase/hap_docs.sql`.
Inloggen doe je in de app bij *Ik > Synchroniseren*.

De app is statisch en leest geen `.env`. Gebruik je later een server of buildstap, zie `.env.example`.

## AI aanzetten

De functie `hap-ai` (`supabase/functions/hap-ai`) roept de Claude API aan. Maak eerst in de app je account (*Ik > Synchroniseren*) en zet daarna in Supabase bij *Edge Functions > Secrets*:

- `HAP_ANTHROPIC_KEY`: je API-sleutel van console.anthropic.com
- `HAP_AI_EMAILS`: het e-mailadres van je Hap-account (meerdere met een komma)
- `HAP_AI_MODEL`: optioneel, standaard `claude-sonnet-5-6`

Zet de sleutel nooit in de code of in `js/config.js`. Foto's en dagboekgegevens voor de AI gaan naar Anthropic.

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

De scripts delen één globale ruimte. Houd de volgorde in `index.html` aan.

## Testen

```
pip install playwright && playwright install chromium
python3 tests/regressie.py
```

Code opmaken: `npx prettier --write js css`.

## Bronnen

- Voedingswaarden: NEVO-online 2025/9.0, RIVM, CC BY 4.0.
- Productafbeeldingen: verpakkingsfoto's van [Open Food Facts](https://nl.openfoodfacts.org) (CC BY-SA 3.0); ingrediëntfoto's uit Ingredient Atlas (CC0, met AI gemaakt).
- Barcodes: Open Food Facts, ODbL.
- Portiegroottes en de extra producten zijn schattingen.
