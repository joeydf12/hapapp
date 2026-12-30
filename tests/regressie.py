"""Regressietests voor fouten die eerder in Hap zaten.

Nodig: pip install playwright && playwright install chromium
Draaien: python3 tests/regressie.py
Supabase en Open Food Facts worden nagebootst; er gaat niets naar buiten.
"""

import functools
import http.server
import json
import pathlib
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'

# nagebootste Supabase: REMOTE staat in de "database", ingelogd zodra localStorage.li bestaat
REMOTE = [
    {'id': 'weights', 'data': {'list': [{'d': '2026-01-02', 'kg': 90}]}},
    {'id': 'own', 'data': {'list': [{'name': 'Uit de database', 'kcal': 1}]}},
]
FAKE = """const user = { id: 'u1', email: 'a@b.nl' };
const sent = () => JSON.parse(localStorage.getItem('fakedb') || '{}');
export function createClient() {
  const rows = () => Object.entries({ ...Object.fromEntries(%s.map(r => [r.id, r.data])), ...sent() }).map(([id, data]) => ({ id, data }));
  return {
    auth: {
      getSession: async () => ({ data: { session: localStorage.getItem('li') ? { user, access_token: 't' } : null } }),
      signInWithPassword: async () => (localStorage.setItem('li', '1'), { data: { session: {} }, error: null }),
    },
    from: () => ({
      select: () => ({ order: () => ({ range: async () => ({ data: rows(), error: null }) }) }),
      upsert: async r => (localStorage.setItem('fakedb', JSON.stringify({ ...sent(), [r.id]: r.data })), { error: null }),
      delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }),
    }),
  };
}""" % json.dumps(REMOTE)

failures = []


def check(name, ok, detail=''):
    print('OK  ' if ok else 'FOUT', name, '' if ok else detail)
    if not ok:
        failures.append(name)


with sync_playwright() as p:
    browser = p.chromium.launch()

    def fresh():
        context = browser.new_context(viewport={'width': 360, 'height': 740}, locale='nl-NL', service_workers='block')
        context.route(
            '**/@supabase/supabase-js@2/+esm',
            lambda r: r.fulfill(
                content_type='application/javascript', headers={'Access-Control-Allow-Origin': '*'}, body=FAKE
            ),
        )
        context.route('**/world.openfoodfacts.org/**', lambda r: r.abort())
        context.route('**/functions/v1/**', lambda r: r.abort())
        page = context.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        boot(page)
        return page, errors

    def boot(page):
        page.goto(URL)
        page.wait_for_function('ready && NEVO.length')
        page.evaluate('closeAll()')

    def click(page, act, extra=''):
        page.locator(f'#sheet.open [data-act="{act}"]{extra}, body:not(.locked) [data-act="{act}"]{extra}').first.click()
        page.wait_for_timeout(300)

    def add_first(page, query):
        click(page, 'addnow')
        page.fill('#q', query)
        page.wait_for_timeout(500)
        click(page, 'plus')

    # 1. terug vanaf een lichtere keuze bewaart weer het oorspronkelijke product
    page, errors = fresh()
    click(page, 'addnow')
    page.fill('#q', 'mayonaise')
    page.wait_for_timeout(500)
    click(page, 'open')
    original = page.evaluate('sel.food.name')
    page.locator('#sbody details > summary').last.click()
    click(page, 'altfood')
    page.evaluate('A.back()')
    page.wait_for_timeout(300)
    click(page, 'savesel')
    saved = page.evaluate('day().entries.at(-1).name')
    check('lichtere keuze bekijken en terug', saved == original, f'{saved} in plaats van {original}')

    # 2. wijzigen houdt het tijdstip
    page.evaluate('closeAll(); day().entries.at(-1).t = 12345')
    page.locator('#view [data-act=edit]').first.click()
    page.wait_for_timeout(300)
    page.fill('#gr', '50')
    click(page, 'savesel')
    check('wijzigen houdt het tijdstip', page.evaluate('day().entries.at(-1).t') == 12345)

    # 3. ongedaan maken na toevoegen laat water staan
    page, errors = fresh()
    add_first(page, 'banaan')
    click(page, 'done')
    click(page, 'water', '[data-i="1"]')
    page.evaluate('undo()')
    after = page.evaluate('[day().entries.length, day().water]')
    check('ongedaan maken laat water staan', after == [0, 1], after)

    # 4. inzichten tellen vandaag niet mee zolang de dag nog loopt
    page, errors = fresh()
    page.evaluate(
        """() => {
      const add = (d, kcal) => save('day-' + d, { entries: [{ id: 'e' + d, name: 'x', kcal, p: 0, c: 0, f: 0, q: 1, g: 100, meal: 0 }] });
      const d = new Date(); d.setDate(d.getDate() - 1);
      add(d.toLocaleDateString('sv-SE'), 2000);
      add(today(), 100);
      go('inzicht');
    }"""
    )
    text = page.inner_text('#view')
    check('inzichten zonder vandaag', 'vandaag telt nog niet mee' in text and '2.000' in text, text[:200])

    # 5. barcode zonder verbinding zegt niet dat het product onbekend is
    page.evaluate('closeAll(); found("8712345678906")')
    page.wait_for_timeout(600)
    text = page.inner_text('#sheet')
    check('barcode zonder verbinding', 'Geen verbinding' in text and 'staat niet in' not in text, text[:200])

    # 6. zonder AI geen knoppen die niet werken, en Enter herkent zelf
    page.evaluate('closeAll(); go("vandaag")')
    visible = page.evaluate(
        '[...document.querySelectorAll("[data-act=photo],[data-act=ideas],[data-act=coach]")].filter(e => e.offsetParent).length'
    )
    check('AI-knoppen verborgen zonder AI', visible == 0, visible)
    page.fill('#homesaid', 'een appel en een banaan')
    page.press('#homesaid', 'Enter')
    page.wait_for_timeout(600)
    text = page.inner_text('#sheet')
    check('Enter herkent producten zelf', 'Zelf herkend' in text, text[:200])

    # 7. vol geheugen wordt gemeld
    page.evaluate(
        """() => {
      closeAll();
      Storage.prototype.setItem = () => { throw new DOMException('vol', 'QuotaExceededError'); };
      save('prefs', { skipped: true });
    }"""
    )
    page.wait_for_timeout(300)
    check('vol geheugen wordt gemeld', 'vol' in page.inner_text('#toast'))
    check('geen fouten in de pagina', not errors, errors[:3])

    # 8. eerste keer inloggen voegt samen in plaats van overschrijven
    page, errors = fresh()
    page.evaluate(
        """() => {
      save('weights', { list: [{ d: '2026-02-03', kg: 80 }] });
      save('own', { list: [{ name: 'Van de telefoon', kcal: 2 }] });
      localStorage.setItem('li', '1');
    }"""
    )
    boot(page)
    merged = page.evaluate('[doc("weights").list.map(w => w.kg), doc("own").list.map(o => o.name).sort()]')
    check('eerste login voegt samen', merged == [[90, 80], ['Uit de database', 'Van de telefoon']], merged)
    check('geen fouten na inloggen', not errors, errors[:3])

    # 9. doel invullen, inloggen: de gegevens staan in de database en worden niet opnieuw gevraagd
    context_page, errors = fresh()
    page = context_page
    page.evaluate('onboarding()')
    check('inloggen aangeboden bij het doel', page.locator('#sheet [data-act=account]').count() == 1)
    page.fill('#age', '30')
    page.fill('#cm', '180')
    page.fill('#kg', '85')
    click(page, 'calc')
    check('na berekenen wordt inloggen aangeboden', page.locator('#cmail').count() == 1)
    page.fill('#cmail', 'a@b.nl')
    page.fill('#cpass', 'geheim123')
    with page.expect_navigation():
        page.click('[data-act=cloudin]')
    page.wait_for_function('ready && NEVO.length')
    page.wait_for_timeout(500)
    stored = page.evaluate('JSON.parse(localStorage.getItem("fakedb") || "{}").profile')
    check('profiel staat in de database', bool(stored) and stored['cm'] == 180, stored)
    # nieuw apparaat: alleen de sessie, verder leeg
    page.evaluate('["hap", "hap-uid", "hap-dirty"].forEach(k => localStorage.removeItem(k))')
    page.reload()
    page.wait_for_function('ready && NEVO.length')
    again = page.evaluate('[doc("profile").cm, sheetOpen()]')
    check('gegevens komen terug uit de database', again == [180, False], again)
    check('geen fouten bij inloggen', not errors, errors[:3])

    browser.close()
server.shutdown()
if failures:
    raise SystemExit(f'{len(failures)} test(s) mislukt')
print('Alles geslaagd')
