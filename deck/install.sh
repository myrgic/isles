#!/bin/bash
# Puts Myrgic Isles into Steam on a Steam Deck, to be played in Gaming Mode.
# https://myrgic.com/isles/deck/
#
#   curl -fsSL https://myrgic.com/isles/deck/install.sh | bash
#
# Saved as a file it is the same, and takes these as well:
#   bash install.sh --dev      the dev build, as a second entry beside it
#   bash install.sh --remove   takes away what this put there (with --dev: the dev build's)
#
# What it does, all inside your own home folder and without a password:
#   1. installs Google Chrome from Flathub, if it isn't there yet
#   2. lets Chrome see the Deck's controls (read access to /run/udev)
#   3. writes a small starter into ~/.local/share/myrgic-isles
#   4. asks Steam to add it, with SteamOS's own "Add to Steam"
#   5. puts pictures for it into Steam's folder for such pictures
# It never writes to Steam's list of games itself. It is safe to run again.
set -uo pipefail

# (all in one piece, so that a download cut short does nothing)
main() {
CHROME=com.google.Chrome
SITE=https://myrgic.com/isles/deck
FLATHUB=https://dl.flathub.org/repo/flathub.flatpakrepo

WINDOW=
ID=play NAME="Myrgic Isles" URL=https://myrgic.com/isles/play/ REMOVE=
for a in "$@"; do
  case "$a" in
    --dev) ID=dev NAME="Myrgic Isles dev" URL=https://myrgic.com/isles-dev/ ;;
    --remove) REMOVE=1 ;;
    --window) WINDOW=1 ;; # (started from the file on the desktop: its window stays until Enter)
    *) echo "I don't know $a. There is --dev and --remove."; exit 2 ;;
  esac
done

if [ -n "$WINDOW" ]; then
  trap 'echo; read -rp "Press Enter, or close this window. " </dev/tty; exit 0' EXIT
fi

HERE="$HOME/.local/share/myrgic-isles"
START="$HERE/$ID.sh"
ENTRY="$HERE/$ID.desktop"
STEAM="$HOME/.local/share/Steam"
[ -d "$STEAM/userdata" ] || STEAM="$HOME/.steam/steam"

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[1;31mThat did not work:\033[0m %s\n' "$*"; exit 1; }

[ "$(id -u)" != 0 ] || stop "please run this as yourself, without sudo."

# Reads Steam's list of added games, and only reads it. Prints "<Steam user's folder> <the entry's number>" for each entry that starts START.
find_entry() {
  python3 -I - "$START" "$STEAM"/userdata/*/config/shortcuts.vdf <<'PY'
import os, struct, sys
want = sys.argv[1].encode()

def read(b, i):
    """One map of Steam's binary format from i on; gives it and where it ends."""
    out = {}
    while True:
        kind = b[i]; i += 1
        if kind == 8:
            return out, i
        end = b.index(0, i); key = b[i:end].decode("utf-8", "replace").lower(); i = end + 1
        if kind == 0:
            out[key], i = read(b, i)
        elif kind == 1:
            end = b.index(0, i); out[key] = b[i:end]; i = end + 1
        elif kind == 2:
            out[key] = struct.unpack_from("<I", b, i)[0]; i += 4
        else:
            raise ValueError("a kind I don't know: %d" % kind)

for path in sys.argv[2:]:
    try:
        with open(path, "rb") as f:
            games = read(f.read(), 0)[0].get("shortcuts", {})
    except (OSError, ValueError, IndexError, struct.error):
        continue
    for g in games.values():
        exe, opts = g.get("exe", b""), g.get("launchoptions", b"")
        if want in exe or want in opts:
            print(os.path.dirname(path), g.get("appid", 0))
PY
}

pictures() { # "<folder> <number>" lines on stdin; "put" or "drop"
  local folder n suffix from
  while read -r folder n; do
    [ -n "$n" ] && [ "$n" != 0 ] || continue
    while read -r suffix from; do
      if [ "$1" = drop ]; then rm -f "$folder/grid/$n$suffix"
      else mkdir -p "$folder/grid" && cp "$HERE/art/$from" "$folder/grid/$n$suffix"; fi
    done <<'LIST'
p.png tall.png
.png wide.png
_hero.png hero.png
_logo.png logo.png
LIST
  done
}

if [ -n "$REMOVE" ]; then
  find_entry | pictures drop
  rm -f "$START" "$ENTRY"
  [ -e "$HERE/play.sh" ] || [ -e "$HERE/dev.sh" ] || rm -rf "${HERE:?}/art" "$HERE/icon.png"
  rmdir "$HERE" 2>/dev/null
  say "$NAME is taken away."
  echo "One thing is left for you: in Steam, open $NAME, then the gear, Manage, and remove the non-Steam game."
  echo "Chrome and your saved isles stay where they are."
  exit 0
fi

command -v flatpak >/dev/null || stop "there is no flatpak here. This is made for SteamOS on a Steam Deck."

say "1 of 4  Google Chrome"
if flatpak info "$CHROME" >/dev/null 2>&1; then
  echo "It is here already."
else
  echo "Getting it from Flathub. This can take a few minutes."
  flatpak remote-add --user --if-not-exists flathub "$FLATHUB" || stop "Flathub can't be reached. Is the Deck online?"
  flatpak install --user --noninteractive -y flathub "$CHROME" || stop "Chrome could not be installed. Look at the lines above, and run this again."
fi
flatpak override --user --filesystem=/run/udev:ro "$CHROME" || stop "Chrome could not be given the Deck's controls."

say "2 of 4  The starter"
mkdir -p "$HERE/art" || stop "I can't write to $HERE."
cat > "$START" <<STARTER
#!/bin/bash
# Starts $NAME, filling the screen. Made by $SITE/
exec flatpak run $CHROME --kiosk --no-first-run --no-default-browser-check --hide-crash-restore-bubble "$URL"
STARTER
chmod +x "$START"
for f in icon tall wide hero logo; do
  to="$HERE/art/$f.png"; [ "$f" = icon ] && to="$HERE/icon.png"
  curl -fsSL --retry 2 -o "$to.new" "$SITE/$f.png" && mv "$to.new" "$to" || { rm -f "$to.new"; echo "(The picture $f didn't come. The game works without it.)"; }
done
cat > "$ENTRY" <<DESKTOP
[Desktop Entry]
Type=Application
Name=$NAME
Exec=$START
Icon=$HERE/icon.png
Terminal=false
Categories=Game;
DESKTOP
chmod +x "$ENTRY"
echo "Written to $HERE"

say "3 of 4  Steam"
found=$(find_entry)
if [ -n "$found" ]; then
  echo "$NAME is in Steam already."
else
  command -v steamos-add-to-steam >/dev/null || stop "this system has no \"Add to Steam\". In Steam, choose Games, Add a Non-Steam Game, and pick $START"
  pgrep -x steam >/dev/null || stop "Steam isn't running. Start it from the desktop, wait until its window is there, and run this again."
  echo "Asking Steam to add it. If Steam opens a window about it, say yes there."
  steamos-add-to-steam "$ENTRY" >/dev/null 2>&1 </dev/null &
  for _ in $(seq "${ISLES_WAIT:-30}"); do
    sleep 1; found=$(find_entry); [ -n "$found" ] && break
  done
  [ -n "$found" ] || stop "Steam hasn't listed $NAME yet. Look in your Steam library under Non-Steam. If it is there, all is well. If not, run this again."
  echo "Added."
fi

say "4 of 4  Pictures"
if printf '%s\n' "$found" | pictures put 2>/dev/null; then echo "Done."; else echo "They didn't go in. The game works without them."; fi

say "$NAME is ready."
echo "Go back to Gaming Mode (the icon on the desktop)."
echo "It is in your Library, under Non-Steam."
}

main "$@"
