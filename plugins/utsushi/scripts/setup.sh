#!/usr/bin/env bash
# Where the Figma desktop app on the host imports the plugin from, when the Claude Code session runs
# inside a Docker Sandbox (sbx): a folder inside one that sbx shares with the host, where the same
# path names the same folder on both. /utsushi:up runs it inside sbx alone, as Claude Code's Bash:
#
#   setup.sh propose        writes the folder to propose: utsushi in the shared folder that holds
#                           the working folder, or else in the first, or utsushi-figma where a
#                           folder named utsushi lies there that this script didn't make
#   setup.sh put <folder>   puts manifest.json, code.js, and ui.html of the plugin's build in
#                           <folder>, which it makes where it isn't, and writes the manifest's path
#
# Where it can't, it writes why and what to do to its standard error and exits with 2. It reads the
# shared folders from the sandbox's mounts, in UTSUSHI_MOUNTINFO, /proc/self/mountinfo where unset.
set -euo pipefail

# The plugin's build, as figma/build.ts writes it inside what Claude Code installs.
BUILD="$(cd -P "$(dirname "$0")/../figma" && pwd -P)"
# The files of the build that the designer imports: the manifest and the two files it names.
IMPORTED=(manifest.json code.js ui.html)
# The file by which this script tells a folder that it made from a folder of the designer's own.
MARK=.utsushi-setup
MOUNTINFO="${UTSUSHI_MOUNTINFO:-/proc/self/mountinfo}"

refuse() {
  echo "utsushi: $1" >&2
  exit 2
}

# Writes each folder that sbx shares with the host under the same path, one a line: each mount that
# can be written whose folder of its source is the folder it's mounted on, but the system's root.
# mountinfo writes a space, a tab, a newline, and a backslash of a path in octal, as \040.
shared() {
  local root point options
  while read -r _ _ _ root point options _; do
    [[ "$root" == "$point" && "$point" != / && "$options" == rw* ]] || continue
    printf '%b\n' "$point"
  done <"$MOUNTINFO"
}

# The shared folders, or a refusal where sbx shares none. Its refusal ends only the subshell of
# $(...), so each caller assigns its folders apart from `local`, whose own status would hide the
# refusal's, and set -e ends the script with 2.
shared_or_refuse() {
  local folders
  folders="$(shared)"
  [[ -n "$folders" ]] ||
    refuse "this sandbox shares no folder with the host under the same path, which the Figma desktop app on the host imports the plugin from; create the sandbox with a folder of the host as its workspace, and run /utsushi:up again"
  echo "$folders"
}

# Whether the folder $1 lies inside the folder $2.
is_inside() {
  [[ "$1" == "$2"/* ]]
}

propose() {
  local folders base folder here
  folders="$(shared_or_refuse)"
  base="$(head -n 1 <<<"$folders")"
  here="$(pwd -P)"
  while read -r folder; do
    if [[ "$here" == "$folder" ]] || is_inside "$here" "$folder"; then
      base="$folder"
      break
    fi
  done <<<"$folders"
  if [[ -e "$base/utsushi" && ! -e "$base/utsushi/$MARK" ]]; then
    echo "$base/utsushi-figma"
  else
    echo "$base/utsushi"
  fi
}

# The real path of the absolute path $1, through each link of the part of it that exists, as the
# host resolves the links it reaches.
real_path() {
  local existing="$1" rest=""
  while [[ ! -d "$existing" ]]; do
    rest="/$(basename "$existing")$rest"
    existing="$(dirname "$existing")"
  done
  echo "$(cd -P "$existing" && pwd -P)$rest"
}

put() {
  local named="$1" folders folder real name inside=""
  [[ "$named" == /* && "/$named/" != */../* && "/$named/" != */./* ]] ||
    refuse "the plugin's folder must be an absolute path without . or .. in it, not \"$named\""
  folders="$(shared_or_refuse)"
  real="$(real_path "$named")"
  while read -r folder; do
    if is_inside "$real" "$folder"; then inside=yes; fi
  done <<<"$folders"
  [[ -n "$inside" ]] ||
    refuse "$named lies outside every folder that this sandbox shares with the host, so the Figma desktop app on the host can't import the plugin from it; name a folder inside one of these: ${folders//$'\n'/, }"
  [[ ! -e "$real" || -d "$real" ]] || refuse "$named is a file, not a folder; name a folder for the plugin"
  mkdir -p "$real"
  for name in "${IMPORTED[@]}"; do cp "$BUILD/$name" "$real/$name"; done
  echo "This folder holds the Utsushi plugin, which /utsushi:up puts here." >"$real/$MARK"
  echo "$real/manifest.json"
}

case "${1:-}" in
propose) propose ;;
put) put "${2:-}" ;;
*) refuse "setup.sh takes propose, or put and the folder to put the plugin in, not \"$*\"" ;;
esac
