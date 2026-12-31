# Kids Quiz

Ein einfaches Quiz für Kinder von 3 bis 6 Jahren mit zwei Kategorien: **Bibel** und **Tiere**. Es gibt nur einen Hauptbildschirm und eine geschützte Moderationsseite. Die Kinder rufen ihre Antworten; sie brauchen weder ein Handy noch ein eigenes Konto.

## Lokal starten

```sh
npm install
npm start
```

- Hauptbildschirm: `http://localhost:3000/` oder `http://localhost:3000/screen`
- Moderation: `http://localhost:3000/mod?key=kidsquiz`

Die Moderation wählt eine Frage, hört die Zurufe der Kinder und deckt danach die Lösung auf. Die Lösung wird vor dem Aufdecken nur auf der Moderationsseite angezeigt. Die fünf Sternstufen zeigen den Schwierigkeitsgrad; es gibt keine Spieler- oder Teamwertung.

Der lokale Moderator-Schlüssel lässt sich mit `MOD_KEY` ändern; der Port kann über `PORT` gesetzt werden. Zum Prüfen: `npm test`.

## Render

Das Repository als Blueprint auf Render bereitstellen. Der Blueprint erzeugt `MOD_KEY` automatisch; den Wert findest du im Render-Dashboard unter **Environment**. Für die Moderation die Service-Adresse mit `/mod?key=<MOD_KEY>` öffnen. Den Schlüssel nicht öffentlich teilen. Render stellt `PORT` automatisch bereit.

## Fragen anpassen

Fragen stehen in `data/questions.json`. Jede Kategorie hat fünf Fragen für die fünf Sternstufen. Pro Frage werden `question`, `answer` und ein `image`-Objekt mit `src`, `alt`, `credit`, `source`, `license` und `licenseUrl` eingetragen. Bilder liegen in `public/media/questions/`; Bildnachweis und Lizenz werden unter dem Bild angezeigt.

## Spielstand

Der Server speichert den Spielfortschritt atomar in `data/game-state.json`. Bei einem Wechsel auf eine neue Kategorienliste werden alte Spielfelder verworfen. Auf Render ist das Dateisystem standardmäßig nicht dauerhaft; ein Persistent Disk ist nötig, wenn der Spielstand Deployments überleben soll.
