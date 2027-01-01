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
3. **`main` schützen:** Leg unter **Settings → Rules → Rulesets** ein neues Branch ruleset an. Stell es auf **Active**, wähl als Ziel den **Default branch** und lass **Restrict deletions** und **Block force pushes** eingeschaltet. Dann kann niemand den Verlauf löschen oder überschreiben.
4. **Niemanden einladen:** Unter **Settings → Collaborators** sollte außer dir niemand stehen.
5. **Programme prüfen:** Unter **Settings (deines Kontos) → Applications** siehst du, welche Programme auf dein Konto zugreifen. Entferne, was du nicht kennst.

**Actions bitte nicht abschalten.** Darüber bringt GitHub deine Webseite online.

Passwörter und geheime Schlüssel gehören nie in dieses Projekt. Das Spiel braucht auch keine.

## Teil 3: Anmeldung und Datenbank

### Projekt anlegen
1. Öffne <https://console.firebase.google.com> und leg ein Projekt an. Google Analytics brauchst du nicht.
2. Füg in der Projektübersicht eine **Web-App** hinzu (Symbol `</>`). „Firebase Hosting“ brauchst du nicht.
3. Firebase zeigt dir jetzt `apiKey`, `projectId` und `appId`. Trag sie in `einrichtung.js` ein.

### Google-Anmeldung
4. Geh auf **Authentication → Sign-in method → Google** und schalt es ein. Alle anderen Anmeldearten bleiben aus.
5. Öffne dort „Web SDK configuration“ und kopier die **Web client ID**. Sie gehört als `googleClientId` in `einrichtung.js`. Das **Web client secret** daneben brauchst du nicht. Gib es niemandem und trag es nirgends ein.
6. Öffne <https://console.cloud.google.com/apis/credentials>, wähl oben dasselbe Projekt und öffne unter „OAuth 2.0 Client IDs“ den **Web client**.
7. Trag bei **Authorized redirect URIs** genau diese Adresse ein, mit dem Schrägstrich am Ende: `https://fischi06.github.io/schrottgenie/`
8. Schau unter <https://console.cloud.google.com/auth/audience> nach, ob dort **In production** steht. Bei „Testing“ kommen nur eingetragene Testpersonen hinein.

### Datenbank
9. Geh auf **Firestore Database → Create database**, nimm einen Standort in Europa und den **Production mode**.
10. Öffne den Reiter **Rules**, ersetz alles durch den Inhalt von `firestore.rules` und tipp auf **Publish**. Diese Regeln schützen die Daten aller Spieler. Lass diesen Schritt nie aus.

### Schlüssel absichern
11. Öffne noch einmal <https://console.cloud.google.com/apis/credentials> und darin den **API key** („Browser key“). Wähl bei „Application restrictions“ **Websites** und trag `https://fischi06.github.io/*` ein. So funktioniert er auf keiner anderen Webseite.

### Fertig machen
12. Lade `einrichtung.js` geändert hoch. Nach ein paar Minuten erscheint die Anmeldung im Spiel.

Bleib im kostenlosen Tarif „Spark“. Dann entstehen keine Kosten: Ist das Tageslimit erreicht, pausieren die Online-Funktionen bis zum nächsten Tag, und das Spiel läuft weiter.

## Gut zu wissen
- **Passwörter:** Das Spiel hat keine. Spieler geben ihr Google-Passwort nur bei Google ein, und das Spiel bekommt es nie zu sehen.
- **Die Werte in `einrichtung.js`** sind keine Passwörter und dürfen öffentlich sein. Geschützt werden die Daten durch die Regeln aus Schritt 10.
- **Firebase-Projekt:** Gib niemandem Zugriff darauf. Dort stehen die E-Mail-Adressen der Spieler.
- **Link:** Teil ihn nur mit Leuten, die du kennst. Suchmaschinen bittet die Seite, sie nicht aufzunehmen.
- **Daten löschen:** Im Spiel geht das unter „Konto“. Kommt jemand nicht mehr ins Spiel, lösch in Firebase zuerst den Eintrag unter **Authentication** und eine Minute später die Einträge mit derselben Nummer unter **Firestore**.
- **Spiel ändern:** Nach jeder Änderung an Spieldateien muss einmal `node version.mjs` laufen, sonst behalten Geräte die alte Version. `einrichtung.js` und `datenschutz.html` sind davon ausgenommen.
