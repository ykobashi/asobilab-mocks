#!/usr/bin/env bash
# Build one MokumokuMocks game for the Web from the committed `develop`, then place it here.
#
#   bash tools/build_unity_web.sh <GameFolder> <slug> "<page title>" ["<steps>"]
#   e.g. bash tools/build_unity_web.sh ParcelRoom tuck-away "Tuck Away"
# The steps play a little of the game to find out which shaders it needs, see capture_shaders.mjs.
#
# The build runs in a separate checkout (one plain clone of MokumokuMocks that every game
# shares, Documents/Unity/Builds/AsobiLabMocks/_web), never in the Unity project itself:
# other sessions may have unfinished work there that does not compile. The checkout keeps
# its Library between runs, so only the first build is slow. Build one game at a time.
# It is a clone and not a git worktree on purpose: MokumokuMocks does not use worktrees.
#
# Unity puts every Resources folder and the names of all classes into a build, even when the
# scene never uses them. So the other games are deleted in that checkout before building:
# the build is smaller, and games that are not public yet cannot be found in it.
set -euo pipefail

game=${1:?GameFolder}; slug=${2:?slug}; title=${3:?title}
mocks="$HOME/Documents/Unity/MokumokuMocks"
work="$HOME/Documents/Unity/Builds/AsobiLabMocks/_web"
unity="C:/Program Files/Unity/Hub/Editor/6000.0.67f1/Editor/Unity.exe"
site="$(cd "$(dirname "$0")/.." && pwd)"

# One build at a time: a second run would reset the files under the first.
mkdir -p "$(dirname "$work")"
mkdir "$work.lock" 2>/dev/null || { echo "Another build is using $work. If none is running, delete $work.lock"; exit 1; }
trap 'rmdir "$work.lock"' EXIT

[ -d "$work/.git" ] || git clone -q --branch develop "$mocks" "$work"
git -C "$work" fetch -q origin develop
git -C "$work" reset -q --hard origin/develop
git -C "$work" clean -qfd -e Library -e Builds -e Logs -e UserSettings
echo "Building $game from $(git -C "$work" log --oneline -1)"

for dir in "$work"/Assets/Games/*/; do
  name=$(basename "$dir")
  [ "$name" = "$game" ] && continue
  rm -rf "${dir%/}" "${dir%/}.meta"
done

rm -rf "$work/Builds/$game/Web"
log="$work/Logs/web-build.log"
"$unity" -batchmode -buildTarget WebGL -projectPath "$work" \
  -executeMethod "$game.Export.BuildWeb" -logFile "$log" || { echo "Unity failed, see $log"; exit 1; }

python "$site/tools/place_build.py" "$work/Builds/$game/Web" "$slug" "$title"
node "$site/tools/capture_shaders.mjs" "$slug" "${4:-wait 5}" || echo "No shaders captured: the game works, but its first start is slower"
