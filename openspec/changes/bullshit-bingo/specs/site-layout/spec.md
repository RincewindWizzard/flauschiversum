## MODIFIED Requirements

### Requirement: Inhalte ohne JavaScript nutzbar
Alle Texte, Bilder, Links und die Navigation SHALL auch ohne JavaScript sichtbar und nutzbar sein. JavaScript erweitert nur die Bedienung (z.B. Vollbildansicht), und kein Skript benötigt eine Bibliothek wie jQuery. Ausgenommen ist die Seite `/bingo/`, deren Funktion JavaScript voraussetzt; ohne JavaScript zeigt sie einen Hinweis mit Links zu den Beiträgen.

#### Scenario: JavaScript deaktiviert
- **WHEN** eine Post-Seite mit Karussell bei deaktiviertem JavaScript geöffnet wird
- **THEN** sind alle Bilder des Karussells durch Wischen oder Scrollen erreichbar, und der Text ist vollständig lesbar
