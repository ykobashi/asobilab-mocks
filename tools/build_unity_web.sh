#!/usr/bin/env bash
# Build one MokumokuMocks game for the Web from the committed `develop`, then place it here.
#
#   bash tools/build_unity_web.sh <GameFolder> <slug> "<page title>" ["<steps>"]
#   e.g. bash tools/build_unity_web.sh ParcelRoom tuck-away "Tuck Away"
# The steps play a little of the game to find out which shaders it needs, see capture_shaders.mjs.
#
# The build runs in a separate checkout (a detached git worktree of MokumokuMocks under
# Documents/Unity/Builds/AsobiLabMocks/<GameFolder>), never in the Unity project itself:
# other sessions may have unfinished work there that does not compile. The checkout keeps
# its Library between runs, so only the first build is slow.
#
# Unity puts every Resources folder into a build, even when the scene never loads it, so
# the other games' Resources folders are deleted in that checkout before building.
set -euo pipefail

game=${1:?GameFolder}; slug=${2:?slug}; title=${3:?title}
mocks="$HOME/Documents/Unity/MokumokuMocks"
work="$HOME/Documents/Unity/Builds/AsobiLabMocks/$game"
unity="C:/Program Files/Unity/Hub/Editor/6000.0.67f1/Editor/Unity.exe"
site="$(cd "$(dirname "$0")/.." && pwd)"

if [ -d "$work/.git" ] || [ -f "$work/.git" ]; then
  git -C "$work" reset -q --hard develop
  git -C "$work" clean -qfd -e Library -e Builds -e Logs -e UserSettings
else
  git -C "$mocks" worktree add -q --detach "$work" develop
fi
echo "Building $game from $(git -C "$work" log --oneline -1)"

for dir in "$work"/Assets/Games/*/; do
  name=$(basename "$dir")
  [ "$name" = "$game" ] && continue
  find "$dir" -type d -name Resources -prune -exec rm -rf {} + -exec rm -f {}.meta \;
done

rm -rf "$work/Builds/$game/Web"
log="$work/Logs/web-build.log"
"$unity" -batchmode -buildTarget WebGL -projectPath "$work" \
  -executeMethod "$game.Export.BuildWeb" -logFile "$log" || { echo "Unity failed, see $log"; exit 1; }

python "$site/tools/place_build.py" "$work/Builds/$game/Web" "$slug" "$title"
node "$site/tools/capture_shaders.mjs" "$slug" "${4:-wait 5}" || echo "No shaders captured: the game works, but its first start is slower"
