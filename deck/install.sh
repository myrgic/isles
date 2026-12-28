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

case "$HOME" in *[[:space:]]*) stop "your home folder has a space in its name, and I can't deal with that." ;; esac
[ "$(id -u)" != 0 ] || stop "please run this as yourself, without sudo."

# Looks up the entry that starts START in Steam's list of added games, and only reads it. In the account that is signed in, or was last; in all there are, if that can't be told.
# Prints "<that account's folder><tab><the entry's number>". Gives back 3 if a list is there and can't be read.
find_entry() {
  python3 -I - "$START" "$STEAM" <<'PY'
import glob, os, re, struct, sys
want, steam = sys.argv[1].encode(), sys.argv[2]

def read(b, i, deep=0):
    """One map of Steam's binary format from i on; gives it and where it ends."""
    if deep > 20:
        raise ValueError("too deep")
    out = {}
    while True:
        kind = b[i]; i += 1
        if kind == 8:
            return out, i
        end = b.index(0, i); key = b[i:end].decode("utf-8", "replace").lower(); i = end + 1
        if kind == 0:
            out[key], i = read(b, i, deep + 1)
        elif kind == 1:
            end = b.index(0, i); out[key] = b[i:end]; i = end + 1
        elif kind == 2:
            out[key] = struct.unpack_from("<I", b, i)[0]; i += 4
        else:
            raise ValueError("a kind I don't know: %d" % kind)

mine = None
try:
    with open(steam + "/config/loginusers.vdf", encoding="utf-8", errors="replace") as f:
        for who, about in re.findall(r'"(\d{17})"\s*\{([^{}]*)\}', f.read()):
            if re.search(r'"mostrecent"\s*"1"', about, re.I):
                mine = str(int(who) - 76561197960265728)
except OSError:
    pass
bad = False
for folder in sorted(glob.glob(glob.escape(steam) + "/userdata/*/config")):
    if mine and os.path.basename(os.path.dirname(folder)) != mine:
        continue
    try:
        with open(folder + "/shortcuts.vdf", "rb") as f:
            b = f.read()
        for g in (read(b, 0)[0]["shortcuts"] if b else {}).values():
            if want in g.get("exe", b"") or want in g.get("launchoptions", b""):
                print(folder, g.get("appid", 0), sep="\t")
    except FileNotFoundError:
        pass
    except (OSError, ValueError, IndexError, KeyError, TypeError, AttributeError, struct.error):
        bad = True
sys.exit(3 if bad else 0)
PY
}

# "<folder><tab><number>" on stdin; "put" or "drop". A picture somebody chose themselves is never touched.
pictures() {
  local folder n suffix from all=0
  while IFS=$'\t' read -r folder n; do
    [ -n "$n" ] && [ "$n" != 0 ] || continue
    while IFS=: read -r suffix from; do
      local ours="$HERE/art/$from" there="$folder/grid/$n$suffix"
      if [ "$1" = drop ]; then
        cmp -s "$ours" "$there.png" && rm -f "$there.png"
      elif ! compgen -G "$there.*" >/dev/null; then
        mkdir -p "$folder/grid" && cp "$ours" "$there.png" 2>/dev/null || all=1
      fi
    done <<'LIST'
p:tall.png
:wide.png
_hero:hero.png
_logo:logo.png
LIST
  done
  return $all
}

if [ -n "$REMOVE" ]; then
  # (the numbers were written down when it was put in, for the entry may be gone from Steam by now)
  { cat "$HERE/$ID.steam" 2>/dev/null; find_entry; } | sort -u | pictures drop
  rm -f "$START" "$ENTRY" "$HERE/$ID.steam" "$HERE/$ID.asked"
  [ -e "$HERE/play.sh" ] || [ -e "$HERE/dev.sh" ] || rm -rf "${HERE:?}/art" "$HERE/icon.png"
  rmdir "$HERE" 2>/dev/null
  say "The starter and pictures of $NAME are taken away."
  echo "One thing is for you to do, if it is still in your Steam library: open $NAME there, then the gear, Manage, and remove the non-Steam game."
  echo "Chrome, its permission to see the Deck's controls and your saved isles stay as they are."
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
found=$(find_entry); unread=$?
ASKED="$HERE/$ID.asked" # (there while Steam has been asked and hasn't listed it yet, so that nobody asks twice)
if [ -n "$found" ]; then
  echo "$NAME is in Steam already."
else
  if [ -n "$(find "$ASKED" -mmin -10 2>/dev/null)" ] || { [ "$unread" != 0 ] && [ -e "$ASKED" ]; }; then
    echo "Steam was asked before. Waiting for it, and not asking twice."
  else
    command -v steamos-add-to-steam >/dev/null || stop "this system has no \"Add to Steam\". In Steam, choose Games, Add a Non-Steam Game, and pick $START"
    pgrep -x steam >/dev/null || stop "Steam isn't running. Start it from the desktop, wait until its window is there, and run this again."
    echo "Asking Steam to add it. If Steam opens a window about it, say yes there."
    touch "$ASKED"
    steamos-add-to-steam "$ENTRY" >/dev/null 2>&1 </dev/null &
  fi
  if [ "$unread" != 0 ]; then
    say "Look in your Steam library, under Non-Steam."
    echo "Steam was asked to add $NAME, but I can't read its list to see whether it did. If it isn't there, add it by hand: Games, Add a Non-Steam Game, and pick $START"
    exit 1
  fi
  for _ in $(seq "${ISLES_WAIT:-45}"); do
    sleep 1; found=$(find_entry); [ -n "$found" ] && break
  done
  [ -n "$found" ] || stop "Steam hasn't listed $NAME yet. If a window of Steam's is waiting for you, say yes there. Then run this again in a minute: it looks first whether it is there."
  echo "Added."
fi
rm -f "$ASKED"
printf '%s\n' "$found" >>"$HERE/$ID.steam" && sort -u -o "$HERE/$ID.steam" "$HERE/$ID.steam"

say "4 of 4  Pictures"
if printf '%s\n' "$found" | pictures put; then echo "Done."; else echo "Not all of them went in. The game works without them."; fi

say "$NAME is ready."
echo "Go back to Gaming Mode (the icon on the desktop)."
echo "It is in your Library, under Non-Steam."
}

main "$@"
