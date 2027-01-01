# Richtet Firebase für Schrottgenie in deinem eigenen Google-Konto ein: Web-App, Datenbank mit Zugriffsregeln und Google-Anmeldung.
# Dein Passwort sieht das Skript nie. Es spricht nur mit Google und lädt die Regeln aus dem GitHub-Projekt des Spiels.
# Du kannst es beliebig oft starten. Was schon da ist, bleibt erhalten. Gestartet wird es über einrichten.ipynb in Google Colab oder in der Google Cloud Shell.

import json, re, time, zlib
from urllib.error import HTTPError
from urllib.request import Request, urlopen

NAME = 'Schrottgenie'
SEITE = 'https://fischi06.github.io/schrottgenie/'
REGELN = 'https://raw.githubusercontent.com/Fischi06/schrottgenie/main/firestore.rules'
ORT = 'europe-west3'  # Frankfurt
DIENSTE = ['firebase', 'firestore', 'firebaserules', 'identitytoolkit', 'apikeys']
FIREBASE = 'https://firebase.googleapis.com/v1beta1/'
zugang, hinweise = '', []


class Halt(Exception):
    """Hier muss der Mensch etwas tun. Mit neu=True fragt der nächste Start wieder nach dem Konto."""
    def __init__(self, text, neu=False):
        super().__init__(text)
        self.neu = neu


class Absage(Exception):
    """Google hat eine Anfrage abgelehnt."""
    def __init__(self, code, text='', grund=''):
        super().__init__(text)
        self.code, self.text, self.grund = code, text, grund


def frage(art, adresse, daten=None, projekt=None, geduld=150):
    """Schickt eine Anfrage an Google und wartet vorübergehende Fehler ab."""
    kopf = {'Authorization': 'Bearer ' + zugang, 'Content-Type': 'application/json'}
    if projekt:
        kopf['X-Goog-User-Project'] = projekt
    inhalt = None if daten is None else json.dumps(daten).encode()
    ende = time.time() + geduld
    while True:
        try:
            with urlopen(Request(adresse, inhalt, kopf, method=art), timeout=60) as antwort:
                return json.loads(antwort.read() or b'{}')
        except HTTPError as e:
            fehler = lies_absage(e)
            nochmal = fehler.grund == 'SERVICE_DISABLED' or e.code == 429 or (e.code >= 500 and art != 'POST')
        except OSError:
            fehler, nochmal = Absage(0, 'Google ist gerade nicht erreichbar.'), art != 'POST'
        if fehler.grund == 'ACCESS_TOKEN_SCOPE_INSUFFICIENT':
            raise Halt('Es fehlt eine Erlaubnis. Tipp noch einmal auf ▶ und setz beim Zulassen alle Häkchen.', neu=True)
        if not nochmal or time.time() > ende:
            raise fehler
        time.sleep(5)


def lies_absage(e):
    try:
        f = json.loads(e.read())['error']
        return Absage(e.code, f.get('message', ''), next((d['reason'] for d in f.get('details', []) if 'reason' in d), ''))
    except Exception:
        return Absage(e.code)


def warte(basis, vorgang, projekt=None):
    """Manches dauert bei Google etwas. Fragt nach, bis es erledigt ist."""
    ende = time.time() + 300
    while not vorgang.get('done'):
        if time.time() > ende:
            raise Absage(0, 'Google braucht gerade ungewöhnlich lange.')
        time.sleep(3)
        vorgang = frage('GET', basis + vorgang['name'], projekt=projekt)
    if 'error' in vorgang:
        raise Absage(vorgang['error'].get('code', 0), vorgang['error'].get('message', ''))
    return vorgang.get('response', {})


def melde_an():
    """Öffnet Googles eigenes Anmeldefenster. Der Zugang gilt eine Stunde und bleibt in dieser Sitzung."""
    try:
        from google.colab import auth
    except ImportError:  # in der Google Cloud Shell bist du schon angemeldet
        import subprocess
        try:
            ausweis = subprocess.run(['gcloud', 'auth', 'print-access-token'], capture_output=True, text=True).stdout.strip()
        except OSError:  # gcloud fehlt, das hier ist also gar nicht die Cloud Shell
            ausweis = ''
        if not ausweis:
            raise Halt('Hier bist du nicht bei Google angemeldet. Öffne https://shell.cloud.google.com und starte das Skript dort.')
        return ausweis
    import warnings
    import google.auth
    import google.auth.transport.requests
    warnings.filterwarnings('ignore')
    try:
        auth.authenticate_user()
        ausweis = google.auth.default()[0]
        ausweis.refresh(google.auth.transport.requests.Request())
    except Exception:
        raise Halt('Die Anmeldung bei Google hat nicht geklappt. Tipp noch einmal auf ▶ und dann auf „Zulassen“.', neu=True)
    return ausweis.token


def meine_adresse():
    try:
        return frage('GET', 'https://openidconnect.googleapis.com/v1/userinfo', geduld=0)['email']
    except (Absage, KeyError):
        return input('Mit welcher E-Mail-Adresse bist du hier angemeldet? ').strip()


def finde_projekt(adresse):
    try:
        alle = frage('GET', 'https://cloudresourcemanager.googleapis.com/v1/projects?pageSize=500').get('projects', [])
    except Absage:
        kennung = input('Tipp die Projekt-ID aus Firebase ein, zum Beispiel schrottgenie-a1b2c: ').strip()
        if not re.fullmatch(r'[a-z][a-z0-9-]{4,28}[a-z0-9]', kennung):
            raise Halt('Das ist keine Projekt-ID. Du findest sie in Firebase in den Projekteinstellungen.')
        return kennung
    alle = [p for p in alle if p.get('lifecycleState') == 'ACTIVE']
    alle = [p for p in alle if p.get('labels', {}).get('firebase') == 'enabled'] or alle
    if not alle:
        raise Halt(f'Im Konto {adresse} gibt es noch kein Projekt. Leg auf https://console.firebase.google.com eins mit dem Namen „{NAME}“ an '
                   'und tipp dann noch einmal auf ▶. Gehört dein Projekt zu einem anderen Konto, wähl beim nächsten Start dieses.', neu=True)
    passend = [p for p in alle if 'schrott' in (p['projectId'] + p.get('name', '')).lower()]
    if len(passend) == 1:
        return passend[0]['projectId']
    auswahl = passend or alle
    for i, p in enumerate(auswahl, 1):
        print(f"{i}: {p.get('name', '')} ({p['projectId']})")
    zahl = input('Welches Projekt ist für das Spiel? Tipp die Zahl und dann Enter: ').strip()
    if not zahl.isdigit() or not 1 <= int(zahl) <= len(auswahl):
        raise Halt('Nichts wurde geändert. Fehlt dein Projekt in der Liste, leg es zuerst auf https://console.firebase.google.com an.')
    return auswahl[int(zahl) - 1]['projectId']


def schalte_dienste_ein(p):
    basis = 'https://serviceusage.googleapis.com/v1/'
    liste = {'serviceIds': [d + '.googleapis.com' for d in DIENSTE]}
    for zuordnung in (None, p):  # je nach Anmeldung will Google das Projekt dazu wissen oder nicht
        try:
            return warte(basis, frage('POST', f'{basis}projects/{p}/services:batchEnable', liste, zuordnung, geduld=0), zuordnung)
        except Absage as e:
            fehler = e
    raise fehler


def lege_app_an(p):
    basis = f'{FIREBASE}projects/{p}/webApps'
    apps = [a for a in frage('GET', basis, projekt=p).get('apps', []) if a.get('state', 'ACTIVE') == 'ACTIVE']
    app = next((a for a in apps if a.get('displayName') == NAME), apps[0] if apps else None)
    if not app:
        app = warte(FIREBASE, frage('POST', basis, {'displayName': NAME}, p), p)
    return app['appId'], frage('GET', f"{basis}/{app['appId']}/config", projekt=p)['apiKey']


def lege_datenbank_an(p):
    basis = f'https://firestore.googleapis.com/v1/projects/{p}/databases'
    try:
        return frage('GET', basis + '/(default)', projekt=p)
    except Absage as e:
        if e.code != 404:
            raise
    wunsch = {'type': 'FIRESTORE_NATIVE', 'databaseEdition': 'STANDARD', 'locationId': ORT}
    try:
        return warte('https://firestore.googleapis.com/v1/', frage('POST', basis + '?databaseId=(default)', wunsch, p), p)
    except Absage as e:
        raise Halt(f'Die Datenbank musst du einmal selbst anlegen: Öffne https://console.firebase.google.com/project/{p}/firestore und tipp auf '
                   f'„Datenbank erstellen“. Wähl die Standard-Version, den Standort {ORT} (Frankfurt) und den Produktionsmodus. '
                   f'Tipp danach hier noch einmal auf ▶.\n\nGoogle sagt dazu: {e.text} ({e.code})')


def veroeffentliche_regeln(p):
    with urlopen(REGELN, timeout=60) as antwort:
        text = antwort.read().decode()
    if "rules_version = '2'" not in text or 'cloud.firestore' not in text:
        raise Halt('Die Zugriffsregeln ließen sich nicht von GitHub laden. Versuch es in ein paar Minuten noch einmal mit ▶.')
    basis, name = f'https://firebaserules.googleapis.com/v1/projects/{p}/', f'projects/{p}/releases/cloud.firestore'
    satz = frage('POST', basis + 'rulesets', {'source': {'files': [{'name': 'firestore.rules', 'content': text}]}}, p)['name']
    try:
        frage('PATCH', basis + 'releases/cloud.firestore', {'release': {'name': name, 'rulesetName': satz}}, p)
    except Absage:  # beim ersten Mal gibt es noch nichts zu ersetzen
        frage('POST', basis + 'releases', {'name': name, 'rulesetName': satz}, p)
    if frage('GET', basis + 'releases/cloud.firestore', projekt=p)['rulesetName'].split('/')[-1] != satz.split('/')[-1]:
        raise Halt('Die Zugriffsregeln sind noch nicht aktiv. Versuch es in ein paar Minuten noch einmal mit ▶.')


def google_kennung(p):
    """Die öffentliche Kennung der Google-Anmeldung, oder nichts, solange sie aus ist."""
    try:
        k = frage('GET', f'https://identitytoolkit.googleapis.com/v2/projects/{p}/defaultSupportedIdpConfigs/google.com', projekt=p, geduld=0)
    except Absage:
        return ''
    return k.get('clientId', '') if k.get('enabled') else ''


def schalte_anmeldung_ein(p, app, adresse):
    wunsch = {
        'parent': f'projects/{p}', 'appNamespace': app, 'webInput': {},
        'firebaseAuthInput': {
            'googleSigninProviderMode': 'PROVIDER_ENABLED',
            'googleSigninProviderConfig': {'publicDisplayName': NAME, 'customerSupportEmail': adresse, 'oauthRedirectUris': [SEITE]},
        },
    }
    try:
        warte(FIREBASE, frage('POST', 'https://firebase.googleapis.com/v1alpha/firebase:provisionFirebaseApp', wunsch, p), p)
    except Absage as e:
        if not google_kennung(p):
            raise Halt(f'Die Google-Anmeldung musst du einmal selbst einschalten: Öffne https://console.firebase.google.com/project/{p}/authentication/providers, '
                       'tipp auf „Google“, schalt sie ein, wähl die Support-E-Mail und speichere. Tipp danach hier noch einmal auf ▶.'
                       f'\n\nGoogle sagt dazu: {e.text} ({e.code})')
        hinweise.append(f'Trag die Adresse deiner Webseite noch selbst ein: Öffne https://console.cloud.google.com/apis/credentials?project={p}, '
                        f'dann „Web client“, und füg bei „Autorisierte Weiterleitungs-URIs“ genau das hinzu: {SEITE}')
    for _ in range(12):
        if google_kennung(p):
            return google_kennung(p)
        time.sleep(5)
    raise Absage(0, 'Die Google-Anmeldung ist noch nicht bereit.')


def beschraenke_schluessel(p, schluessel):
    """Danach funktioniert der Schlüssel nur noch auf deiner Webseite."""
    basis, herkunft = 'https://apikeys.googleapis.com/v2/', '/'.join(SEITE.split('/')[:3]) + '/*'
    try:
        for k in frage('GET', f'{basis}projects/{p}/locations/global/keys?pageSize=300', projekt=p).get('keys', []):
            if frage('GET', f"{basis}{k['name']}/keyString", projekt=p).get('keyString') == schluessel:
                grenzen = {'browserKeyRestrictions': {'allowedReferrers': [herkunft]}}
                if 'apiTargets' in k.get('restrictions', {}):
                    grenzen['apiTargets'] = k['restrictions']['apiTargets']
                return warte(basis, frage('PATCH', f"{basis}{k['name']}?updateMask=restrictions", {'restrictions': grenzen}, p), p)
    except Absage:
        pass
    hinweise.append('Der Schlüssel gilt noch für alle Webseiten. Wie du das änderst, steht in der ANLEITUNG.md bei „Schlüssel absichern“.')


def mache(titel, was, *werte):
    print('… ' + titel, end='', flush=True)
    ergebnis = was(*werte)
    print('\r✓ ' + titel, flush=True)
    return ergebnis


def richte_ein():
    global zugang
    print('Das Skript läuft. Gleich fragt Google, ob es dein Konto benutzen darf.')
    print('Geht nach einer Minute kein Fenster auf, öffne diese Seite direkt in Safari oder Chrome, nicht in einer anderen App.\n')
    zugang = melde_an()
    adresse = meine_adresse()
    print(f'Angemeldet als {adresse}')
    p = finde_projekt(adresse)
    print(f'Projekt: {p}\n')
    if not google_kennung(p):
        print('Spieler können deine E-Mail-Adresse bei der Google-Anmeldung sehen. Nimm deshalb am besten ein Konto nur für das Spiel.')
        if input(f'Mit {adresse} weitermachen? Tipp ja und dann Enter: ').strip().lower() not in ('ja', 'j', 'yes', 'y'):
            raise Halt('Nichts wurde geändert. Tipp noch einmal auf ▶ und wähl das andere Konto.', neu=True)
        print()
    mache('Dienste einschalten', schalte_dienste_ein, p)
    app, schluessel = mache('Web-App anlegen', lege_app_an, p)
    mache('Datenbank in Frankfurt anlegen', lege_datenbank_an, p)
    mache('Zugriffsregeln veröffentlichen', veroeffentliche_regeln, p)
    kennung = mache('Google-Anmeldung einschalten', schalte_anmeldung_ein, p, app, adresse)
    mache('Schlüssel auf deine Webseite beschränken', beschraenke_schluessel, p, schluessel)
    werte = {'apiKey': schluessel, 'projectId': p, 'appId': app, 'googleClientId': kennung}
    print('\nFertig! Mach von den nächsten fünf Zeilen einen Screenshot oder kopier sie. Sie gehören in die Datei einrichtung.js und sind keine Passwörter.\n')
    for name, wert in werte.items():
        print(f'{name}: {wert}')
    print('Prüfsumme:', format(zlib.crc32('|'.join(werte.values()).encode()), '08X'))
    for h in hinweise:
        print('\nNoch zu tun: ' + h)


try:
    richte_ein()
except Halt as h:
    print(f'\n\n{h}')
    if h.neu:
        time.sleep(2)
        try:
            from google.colab import runtime
            runtime.unassign()
        except Exception:
            pass
except Absage as a:
    print(f'\n\nHier ging es nicht weiter. Mach davon einen Screenshot. Du kannst es gefahrlos noch einmal mit ▶ versuchen.\nGoogle sagt dazu: {a.text} ({a.code} {a.grund})')
