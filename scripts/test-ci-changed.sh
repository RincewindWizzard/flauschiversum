#!/usr/bin/env bash
# Prüft scripts/ci-code-changed.sh mit lokalen Testrepositories (kein Netz nötig).
# Aufruf: scripts/test-ci-changed.sh
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
src="$PWD"
script="$src/scripts/ci-code-changed.sh"
base="$(mktemp -d)"
trap 'rm -rf "$base"' EXIT
fails=0
check() { if "${@:2}"; then echo "ok   $1"; else echo "FEHLER $1"; fails=$((fails + 1)); fi; }

git init -q -b main "$base/repo"
cd "$base/repo" || exit 1
git config user.email t@example.org && git config user.name Test
put() { mkdir -p "$(dirname "$1")" && echo "${2-x}" > "$1"; }
commit() { git add -A && git commit -q -m "${1-c}" && git rev-parse HEAD; }
put src/main.rs a; put content/posts/a/index.md a; put content/posts/a/bild.jpg a; put style/theme.css a
put content/static/favicon.svg a; put README.md a; put scripts/x.sh a; put openspec/specs/x.md a
base0="$(commit start)"

# result <vorher> <nachher>: Ausgabe des Skripts (nur stdout)
result() { (cd "$base/repo" && "$script" "$1" "$2" 2> /dev/null); }
# Nach jeder Änderung: neuer Commit, Ergebnis gegen den Vorgänger
last="$base0"
step() { # step <Beschreibung> <erwartet> <Befehl…>: führt die Änderung aus und prüft das Ergebnis gegen den vorigen Commit
  local desc="$1" want="$2"; shift 2
  "$@"
  local now; now="$(commit "$desc")"
  check "$desc → $want" test "$(result "$last" "$now")" = "$want"
  last="$now"
}

step "nur ein neuer Beitrag" false put content/posts/neu/index.md n
step "nur ein geänderter Beitrag samt Foto" false bash -c "echo y > content/posts/a/index.md; echo y > content/posts/a/bild.jpg"
step "Beitrag mit Umlauten im Namen" false put "content/posts/grüne-mütze/index.md" n
step "Seite, Startseitentext, Schlagworte, Weiterleitungen" false bash -c "put() { mkdir -p \"\$(dirname \"\$1\")\"; echo \$RANDOM > \"\$1\"; }; put content/pages/p.md; put content/start.md; put content/tags.yaml; put content/redirects.yaml"
step "nur README.md im Wurzelverzeichnis" false put README.md y
step "nur OpenSpec" false put openspec/specs/x.md y
step "gelöschter Beitrag" false git rm -q -r content/posts/neu
step "Beitrag und Quellcode zusammen" true bash -c "echo z > content/posts/a/index.md; echo z > src/main.rs"
step "nur der Stil (style/)" true put style/theme.css y
step "nur statische Dateien (content/static/)" true put content/static/favicon.svg y
step "nur ein Skript" true put scripts/x.sh y
step "Cargo.lock" true put Cargo.lock y
step "unbekannter neuer Pfad" true put neuer-ordner/datei y
step "Markdown in einem Unterordner (docs/)" true put docs/anleitung.md y
step "Workflow-Datei" true put .forgejo/workflows/production.yml y
step "Foto aus dem Beitrag in den Quellcode verschoben" true bash -c "git mv content/posts/a/bild.jpg src/bild.jpg"

# mehrere Commits in einem Push: gilt der ganze Bereich
c1="$last"
put content/posts/m1/index.md 1; commit m1 > /dev/null
put src/main.rs mittendrin; commit m2 > /dev/null
put content/posts/m3/index.md 3; c4="$(commit m3)"
check "mehrere Commits, einer davon mit Code → true" test "$(result "$c1" "$c4")" = true
check "gleicher Commit (leere Änderung) → true" test "$(result "$c4" "$c4")" = true

# unbekannte oder fehlende Angaben
check "unbekannter Vorgänger → true" test "$(result 1111111111111111111111111111111111111111 "$c4")" = true
check "Vorgänger nur aus Nullen (erster Push) → true" test "$(result 0000000000000000000000000000000000000000 "$c4")" = true
check "leerer Vorgänger (manueller Start) → true" test "$(result "" "$c4")" = true
check "unbekannter Nachfolger → true" test "$(result "$c1" 2222222222222222222222222222222222222222)" = true
check "Skript endet immer mit 0" bash -c "cd '$base/repo' && '$script' x y > /dev/null 2>&1"

# Der Vorgänger fehlt im flachen Klon und wird ohne Dateiinhalte nachgeholt (wie im Workflow nach actions/checkout)
git -C "$base/repo" config uploadpack.allowFilter true
git -C "$base/repo" config uploadpack.allowAnySHA1InWant true
git clone -q --depth 1 "file://$base/repo" "$base/flach" 2> /dev/null
before_only_content="$(git -C "$base/repo" rev-parse "$c4~1")"   # m2 (Code) → m3 (Inhalt): Bereich enthält m3 allein
after_flat="$(git -C "$base/flach" rev-parse HEAD)"
check "flacher Klon enthält den Vorgänger zunächst nicht" bash -c "! git -C '$base/flach' cat-file -e '${before_only_content}^{commit}' 2>/dev/null"
check "flacher Klon: Vorgänger wird nachgeholt, nur Inhalt → false" test "$(cd "$base/flach" && "$script" "$before_only_content" "$after_flat" 2> /dev/null)" = false
git -C "$base/flach" config --unset-all remote.origin.promisor 2> /dev/null
c_code="$(git -C "$base/repo" rev-parse "$c1")"
check "flacher Klon: Vorgänger mit Code im Bereich → true" test "$(cd "$base/flach" && "$script" "$c_code" "$after_flat" 2> /dev/null)" = true

echo
[ "$fails" -eq 0 ] && echo "Alle Prüfungen bestanden." || echo "$fails Prüfung(en) fehlgeschlagen."
exit "$((fails > 0))"
