a. pure components erstellen von allen views, noch mit leerem container. pro component mindestens 1 story anlegen, so dass man es unabhängig testen kann.
b. Grundgerüst: libs/shared (zod, Enums, Einheiten g/kg/ml/l/pack, Expiry-Helper), Backend-Setup (TypeORM-Migrationen, better-auth mit Google, /api/v1), Mobile-Setup (ngx-translate DE/EN)
c. Login, Haushalt, Rollen, Einladungslink (7 Tage, mehrfach nutzbar), Last-Admin-Regel
d. Lagerorte (Standard: Vorratskammer, Gefrierer; eigene anlegen, löschen mit Verschieben)
e. Produkte: Barcode-Scan, Open-Food-Facts-Lookup mit Cache, manuelle Anlage (global/Haushalt), Korrektur nur durch Admins
f. Bestand: mehrere Einträge pro Produkt, Zusammenführen bei gleichem Produkt/Ort/MHD, Entnehmen per Scan mit Auswahl, Menge 0 (löschen oder behalten), Verschieben
g. Übersicht: Gruppierung nach Ort, Sortierung nach MHD/Name, Suche, Filter (abgelaufen, bald abgelaufen = 1 Monat, lange haltbar)
h. Echtzeit-Updates per WebSocket (erst speichern, dann senden; Reconcile beim Reconnect)
i. Lokale Erinnerungen (max. 3 Vorlaufzeiten pro Nutzer, 1 gebündelte Benachrichtigung pro Tag um 11:00)
j. Profil löschen (erstellte Daten bleiben erhalten)
