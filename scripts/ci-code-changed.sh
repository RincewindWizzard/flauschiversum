#!/usr/bin/env bash
# Gibt `true` aus, wenn ein Push etwas anderes ändert als Blog-Inhalt oder Dokumentation (dann müssen die Tests laufen),
# und `false`, wenn nur Inhalt oder Dokumentation betroffen ist. Im Zweifel `true`: Ist ein Commit unbekannt, schlägt etwas
# fehl oder ist die Änderung leer, laufen die Tests.
# Aufruf: scripts/ci-code-changed.sh <Commit vor dem Push> <Commit nach dem Push>
# (im Workflow: github.event.before und github.sha; bei einem manuellen Start ist der erste leer)
#
# Als Inhalt oder Dokumentation gilt nur eine Positivliste (siehe `is_content`). Alles andere gilt als Code, auch unbekannte
# Pfade, denn Tests lesen z. B. style/ und content/static/, und neue Ordner sollen im Zweifel Tests auslösen.
set -u
before="${1-}" after="${2-}"

note() { echo "ci-code-changed: $*" >&2; }
say() { echo "$1"; exit 0; }

# Blog-Inhalt und Dokumentation: Beiträge, Seiten, Startseitentext, Schlagworte, Weiterleitungen, OpenSpec und
# Markdown-Dateien im Wurzelverzeichnis (README usw.).
is_content() {
  case "$1" in
    content/posts/* | content/pages/* | content/start.md | content/tags.yaml | content/redirects.yaml | openspec/*) return 0 ;;
    */*) return 1 ;;
    *.md) return 0 ;;
    *) return 1 ;;
  esac
}

if [ -z "$before" ] || [ -z "$after" ]; then
  note "kein Vergleich möglich (manueller Start?): Tests laufen"
  say true
fi
if [[ "$before" =~ ^0+$ ]]; then
  note "erster Push: Tests laufen"
  say true
fi
git rev-parse --verify -q "$after^{commit}" > /dev/null 2>&1 || { note "$after ist unbekannt: Tests laufen"; say true; }

# Den Vorgänger ohne Dateiinhalte holen (nur Commit und Verzeichnisbäume): ein Vergleich der Dateinamen braucht keine Fotos
if ! git cat-file -e "$before^{commit}" 2> /dev/null; then
  git fetch --quiet --no-tags --filter=blob:none --depth=1 origin "$before" > /dev/null 2>&1 || true
fi
git cat-file -e "$before^{commit}" 2> /dev/null || { note "$before ist nicht abrufbar: Tests laufen"; say true; }

# -z und quotePath: Dateinamen mit Umlauten unverändert; --no-renames: kein Nachladen von Inhalten
files=()
while IFS= read -r -d '' f; do files+=("$f"); done < <(git -c core.quotePath=false diff --name-only --no-renames -z "$before" "$after" 2> /dev/null)
if [ "${#files[@]}" -eq 0 ]; then
  note "keine Dateiänderungen gefunden: Tests laufen"
  say true
fi
for f in "${files[@]}"; do
  if ! is_content "$f"; then
    note "Code geändert: $f"
    say true
  fi
done
note "nur Inhalt oder Dokumentation (${#files[@]} Dateien)"
say false
