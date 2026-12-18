# Moodle-Feedback-XML Spickzettel (`mod/feedback`)

Moodle importiert Feedback-Vorlagen im Format `VERSION="200701"`. Die Datei ist UTF-8. Alle Textfelder stehen in `<![CDATA[...]]>`.

## Grundgerüst
```xml
<?xml version="1.0" encoding="UTF-8" ?>
<FEEDBACK VERSION="200701" COMMENT="XML-Importfile for mod/feedback">
  <ITEMS>
    <ITEM TYPE="label" REQUIRED="0">
      <ITEMID><![CDATA[1]]></ITEMID>
      <ITEMTEXT><![CDATA[]]></ITEMTEXT>
      <ITEMLABEL><![CDATA[]]></ITEMLABEL>
      <PRESENTATION><![CDATA[<h3>Teil 1: Unterricht und Material</h3><p>Bitte schätze die folgenden Aussagen ehrlich ein.</p>]]></PRESENTATION>
      <OPTIONS><![CDATA[]]></OPTIONS>
      <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
      <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
    </ITEM>
    ...
  </ITEMS>
</FEEDBACK>
```

Hinweis: Moodle vergibt beim Import die Reihenfolge nach dem Auftreten in `<ITEMS>` (optional kann `<POSITION>` angegeben werden; `ITEMID` fortlaufend ab `1`).

## Unterstützte Typen (`TYPE="..."`)

### 1. Skalenfrage mit Zahlenwerten (`multichoicerated`)
Ideal für Likert-Skalen (Moodle berechnet automatisch den Mittelwert!):
- `<PRESENTATION>`: `<Modus>>>>>><Wert>####<Text>|<Wert>####<Text>|...`
  - Modus: `r` = Radio-Buttons (Standard), `d` = Dropdown
  - Optional am Ende `<<<<<1` für waagerechte Darstellung bei Radio-Buttons.
- `<OPTIONS>`: `h` (optional: „Nicht ausgewählt“ ausblenden), leer lassen für Standard.

Beispiel (4er-Skala):
```xml
<ITEM TYPE="multichoicerated" REQUIRED="1">
  <ITEMID><![CDATA[2]]></ITEMID>
  <ITEMTEXT><![CDATA[Die Aufgaben waren für mich verständlich formuliert.]]></ITEMTEXT>
  <ITEMLABEL><![CDATA[verstaendlichkeit]]></ITEMLABEL>
  <PRESENTATION><![CDATA[r>>>>>1####Trifft gar nicht zu
|2####Trifft eher nicht zu
|3####Trifft eher zu
|4####Trifft voll zu<<<<<1]]></PRESENTATION>
  <OPTIONS><![CDATA[h]]></OPTIONS>
  <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
  <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
</ITEM>
```

### 2. Einfach- oder Mehrfachauswahl (`multichoice`)
- `<PRESENTATION>`: `<Modus>>>>>><Option 1>|<Option 2>|<Option 3>`
  - `r>>>>>` = Einfachauswahl (Radio)
  - `c>>>>>` = Mehrfachauswahl (Checkboxen)
  - `d>>>>>` = Dropdown-Liste
  - Optional am Ende `<<<<<1` für waagerecht.

```xml
<ITEM TYPE="multichoice" REQUIRED="1">
  <ITEMID><![CDATA[3]]></ITEMID>
  <ITEMTEXT><![CDATA[Welche Sozialform hat dir am meisten geholfen?]]></ITEMTEXT>
  <ITEMLABEL><![CDATA[sozialform]]></ITEMLABEL>
  <PRESENTATION><![CDATA[r>>>>>Einzelarbeit|Partnerarbeit|Gruppenarbeit|Plenum]]></PRESENTATION>
  <OPTIONS><![CDATA[h]]></OPTIONS>
  <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
  <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
</ITEM>
```

### 3. Kurze Textantwort (`textfield`)
- `<PRESENTATION>`: `<Feldbreite>|<MaxZeichen>`, z. B. `30|255`.

```xml
<ITEM TYPE="textfield" REQUIRED="0">
  <ITEMID><![CDATA[4]]></ITEMID>
  <ITEMTEXT><![CDATA[Welches Thema wünschst du dir als Vertiefung?]]></ITEMTEXT>
  <ITEMLABEL><![CDATA[wunschthema]]></ITEMLABEL>
  <PRESENTATION><![CDATA[40|200]]></PRESENTATION>
  <OPTIONS><![CDATA[]]></OPTIONS>
  <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
  <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
</ITEM>
```

### 4. Längere Freitextantwort (`textarea`)
- `<PRESENTATION>`: `<Spalten>|<Zeilen>`, z. B. `60|5`.

```xml
<ITEM TYPE="textarea" REQUIRED="0">
  <ITEMID><![CDATA[5]]></ITEMID>
  <ITEMTEXT><![CDATA[Was lief besonders gut? Was sollten wir beim nächsten Mal verbessern?]]></ITEMTEXT>
  <ITEMLABEL><![CDATA[freitext]]></ITEMLABEL>
  <PRESENTATION><![CDATA[60|5]]></PRESENTATION>
  <OPTIONS><![CDATA[]]></OPTIONS>
  <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
  <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
</ITEM>
```

### 5. Zahlenwert (`numeric`)
- `<PRESENTATION>`: `<Min>|<Max>`, z. B. `1|10` oder `0|100`.

```xml
<ITEM TYPE="numeric" REQUIRED="0">
  <ITEMID><![CDATA[6]]></ITEMID>
  <ITEMTEXT><![CDATA[Wie viele Minuten hast du ungefähr für die Vorbereitung gebraucht?]]></ITEMTEXT>
  <ITEMLABEL><![CDATA[zeit_min]]></ITEMLABEL>
  <PRESENTATION><![CDATA[0|300]]></PRESENTATION>
  <OPTIONS><![CDATA[]]></OPTIONS>
  <DEPENDITEM><![CDATA[0]]></DEPENDITEM>
  <DEPENDVALUE><![CDATA[]]></DEPENDVALUE>
</ITEM>
```

### 6. Textfeld / Abschnittsüberschrift (`label`)
- `<ITEMTEXT>` leer, Inhalt steht in `<PRESENTATION>` (einfaches HTML: `<h3>`, `<p>`, `<strong>`).

### 7. Seitenumbruch (`pagebreak`)
- `<ITEMTEXT>` und `<PRESENTATION>` leer, teilt den Bogen auf mehrere Seiten auf.

## Wichtige Regeln
- `ITEMLABEL`: kurzes, eindeutiges Stichwort (a–z, 0–9, `_`) für die Tabellenauswertung in Moodle (bei `label` und `pagebreak` leer).
- `REQUIRED`: `"1"` für Pflichtfrage, `"0"` für freiwillig (bei `label` und `pagebreak` immer `"0"`).
- Keine externen Links/Bilder in `<PRESENTATION>`.
- Keine personenbezogenen Daten abfragen.
