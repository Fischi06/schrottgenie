# Einrichtung

Nach Teil 1 läuft das Spiel öffentlich, aber noch ohne Anmeldung. Teil 2 schützt dein GitHub-Projekt. Mit Teil 3 kommen Google-Anmeldung, Freunde, Clans und die Sicherung im Konto dazu. Alles geht kostenlos und ohne Zahlungsmittel. Am einfachsten ist es an einem Computer oder iPad.

## Teil 1: Webseite einschalten

1. Schalte auf GitHub unter **Settings (deines Kontos) → Emails** die Option **Keep my email addresses private** ein. Sonst steht deine E-Mail-Adresse in jeder Änderung, die du auf der GitHub-Seite machst.
2. Öffne dein Projekt und geh auf **Settings → General**. Ganz unten bei „Change visibility“ stellst du es auf **Public**.
3. Geh auf **Settings → Pages**. Wähl bei „Source“ **Deploy from a branch**, darunter **main** und **/ (root)**, dann **Save**.
4. Nach ein paar Minuten läuft das Spiel unter `https://fischi06.github.io/schrottgenie/`.

## Teil 2: GitHub absichern

Ein öffentliches Projekt kann jeder lesen und kopieren. Ändern kannst es nur du. Damit das so bleibt:

1. **Konto schützen:** Schalte unter **Settings (deines Kontos) → Password and authentication** die Zwei-Faktor-Anmeldung oder einen Passkey ein und heb die Wiederherstellungscodes gut auf. Das ist der wichtigste Schritt, denn wer in dein Konto kommt, kann das Spiel verändern.
2. **Keine Vorschläge von Fremden:** Nimm im Projekt unter **Settings → General → Features** den Haken bei **Pull requests** weg, oder stell **Collaborators only** ein.
3. **`main` schützen:** Geh auf **Settings → Rulesets → New ruleset → New branch ruleset**. Stell den Status auf **Active**, füg als Ziel **Include default branch** hinzu, lass **Restrict deletions** und **Block force pushes** eingeschaltet und tipp auf **Create**. Dann kann niemand den Verlauf löschen oder überschreiben.
4. **Niemanden einladen:** Unter **Settings → Collaborators** sollte außer dir niemand stehen.
5. **Programme prüfen:** Unter **Settings (deines Kontos) → Applications** siehst du, welche Programme auf dein Konto zugreifen. Entferne, was du nicht kennst.

**Actions bitte nicht abschalten.** Darüber bringt GitHub deine Webseite online.

Passwörter und geheime Schlüssel gehören nie in dieses Projekt. Das Spiel braucht auch keine.

## Teil 3: Anmeldung und Datenbank

**Nimm dafür am besten ein neues Google-Konto nur für das Spiel.** Google zeigt Spielern bei der Anmeldung auf Wunsch eine Kontaktadresse an. So ist das nicht deine private.

### Automatisch (empfohlen)

Ein Skript macht fast alles für dich. Es läuft bei Google in deinem eigenen Konto, und niemand sonst bekommt Zugriff darauf.

1. Öffne <https://console.firebase.google.com> und leg ein Projekt mit dem Namen **Schrottgenie** an. Google Analytics brauchst du nicht. Dabei stimmst du den Bedingungen von Google zu, das kann dir kein Skript abnehmen.
2. Öffne mit demselben Google-Konto das [Einrichtungs-Skript](https://colab.research.google.com/github/Fischi06/schrottgenie/blob/main/einrichten.ipynb) und tipp links auf ▶.
3. Google warnt dich, weil das Skript nicht von Google stammt. Tipp auf **Trotzdem ausführen**, dann auf **Zulassen**, wähl dein Konto und setz alle Häkchen. Google fragt dabei auch nach Zugriff auf Google Drive. Das Skript nutzt ihn nicht.
4. Direkt unter dem Knopf stellt dir das Skript eine Frage und zeigt am Ende vier Werte an. Trag sie in `einrichtung.js` ein und lade die Datei hoch. Nach ein paar Minuten erscheint die Anmeldung im Spiel.

**Passiert nach ▶ nichts?** Öffne die Seite direkt in Safari oder Chrome, nicht in einer anderen App und nicht in einem privaten Tab. Am zuverlässigsten ist ein Computer. Alternativ geht es in der [Google Cloud Shell](https://shell.cloud.google.com). Füg dort diese Zeile ein und drück Enter:

```
python3 <(curl -s https://raw.githubusercontent.com/Fischi06/schrottgenie/main/einrichten.py)
```

Das Skript legt die Web-App und die Datenbank an, veröffentlicht die Zugriffsregeln, schaltet die Google-Anmeldung ein und beschränkt den Schlüssel auf deine Webseite. Du kannst es beliebig oft starten. Den Zugriff von Colab auf dein Konto kannst du danach unter <https://myaccount.google.com/connections> wieder entfernen.

### Von Hand: Projekt anlegen

Diese Schritte brauchst du nur, wenn du das Skript nicht nutzen willst.

1. Öffne <https://console.firebase.google.com> und leg ein Projekt an. Google Analytics brauchst du nicht.
2. Tipp in der Projektübersicht auf das Web-Symbol `</>` und gib der App einen Namen. „Firebase Hosting“ brauchst du nicht.
3. Firebase zeigt dir jetzt `apiKey`, `projectId` und `appId`. Sie gehören in `einrichtung.js`. Später findest du sie unter **Project settings → General → Your apps**.

### Von Hand: Google-Anmeldung
4. Geh auf **Security → Authentication**, öffne **Sign-in method**, schalt **Google** ein, wähl die Support-E-Mail und tipp auf **Save**. Alle anderen Anmeldearten bleiben aus.
5. Öffne <https://console.cloud.google.com/apis/credentials>, wähl oben dasselbe Projekt und öffne unter „OAuth 2.0 Client IDs“ den **Web client**. Die **Client ID** dort gehört als `googleClientId` in `einrichtung.js`. Das **Client secret** brauchst du nicht. Gib es niemandem und trag es nirgends ein.
6. Trag auf derselben Seite bei **Authorized redirect URIs** genau diese Adresse ein, mit dem Schrägstrich am Ende, und speichere: `https://fischi06.github.io/schrottgenie/`

### Von Hand: Datenbank
7. Geh in Firebase auf **Databases & Storage → Firestore → Create database**. Wähl **Standard edition**, lass die Database ID auf `(default)`, nimm einen Standort in Europa und den **Production mode**. Den Standort kannst du später nicht mehr ändern.
8. Öffne den Reiter **Rules**, ersetz alles durch den Inhalt von `firestore.rules` und tipp auf **Publish**. Diese Regeln schützen die Daten aller Spieler. Lass diesen Schritt nie aus.

### Von Hand: Schlüssel absichern
9. Öffne noch einmal <https://console.cloud.google.com/apis/credentials> und darin den **Browser key (auto created by Firebase)**. Wähl bei „Application restrictions“ **Websites** und trag `https://fischi06.github.io/*` ein. So funktioniert er auf keiner anderen Webseite.

### Von Hand: Fertig machen
10. Lade `einrichtung.js` geändert hoch. Nach ein paar Minuten erscheint die Anmeldung im Spiel.

### Kosten

Bleib im kostenlosen Tarif „Spark“ und hinterleg kein Zahlungsmittel. Dann entstehen keine Kosten: Ist das kostenlose Kontingent aufgebraucht, pausieren die Online-Funktionen eine Zeit lang, und das Spiel läuft weiter.

## Gut zu wissen
- **Passwörter:** Das Spiel hat keine. Spieler geben ihr Google-Passwort nur bei Google ein, und das Spiel bekommt es nie zu sehen.
- **Die Werte in `einrichtung.js`** sind keine Passwörter und dürfen öffentlich sein. Geschützt werden die Daten durch die Zugriffsregeln in `firestore.rules`.
- **Firebase-Projekt:** Gib niemandem Zugriff darauf. Dort stehen die E-Mail-Adressen der Spieler.
- **Anmeldung klappt bei jemandem nicht:** Schau unter <https://console.cloud.google.com/auth/audience> nach. Steht dort „Testing“, stell auf **In production** um.
- **Link:** Teil ihn nur mit Leuten, die du kennst. Suchmaschinen bittet die Seite, sie nicht aufzunehmen.
- **Daten löschen:** Im Spiel geht das unter „Konto“. Kommt jemand nicht mehr ins Spiel, lösch in Firebase zuerst den Eintrag unter **Authentication** und eine Minute später die Einträge mit derselben Nummer unter **Firestore**.
- **Spiel ändern:** Nach jeder Änderung an Spieldateien muss einmal `node version.mjs` laufen, sonst behalten Geräte die alte Version. `einrichtung.js` und `datenschutz.html` sind davon ausgenommen.
