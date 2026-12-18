#!/usr/bin/env bash
# Unpacks the download for this machine and tries it: the command line answers with its version,
# the interface code has the mod in it, and on Linux the window starts and stays up.
set -euo pipefail
dist=$1
work=$(mktemp -d)
case "$(uname -s)" in
  Linux) tar -xzf "$dist"/*.tar.gz -C "$work" ;;
  Darwin) ditto -x -k "$dist"/*.zip "$work" ;;
  *) python -m zipfile -e "$dist"/code-oss-activity-bar-icon-size-windows-x64.zip "$work" ;;  # Windows runners have no unzip
esac
# Linux and Windows: bin/code-oss; macOS: Code - OSS.app/Contents/Resources/app/bin/code
cli=$(find "$work" \( -path '*bin/code-oss' -o -path '*bin/code-oss.cmd' -o -path '*Contents/Resources/app/bin/code' \) -type f | sort | head -1 || true)
[ -n "$cli" ] || { echo "no code-oss command in the download"; exit 1; }
echo "command: $cli"
version=$("$cli" --version | head -1)
echo "version: $version"
[ "$version" = "1.151.0" ] || { echo "expected 1.151.0"; exit 1; }
grep -rlq --include='*.js' "workbench.activityBar.iconSize" "$work" || { echo "the mod is not in the interface code"; exit 1; }
echo "the mod is in the interface code"
if [ "$(uname -s)" = Linux ]; then
  app=$(find "$work" -maxdepth 2 -name code-oss -type f -perm -u+x | head -1)
  xvfb-run -a "$app" --no-sandbox --disable-gpu --user-data-dir "$work/profile" --extensions-dir "$work/ext" "$work" > "$work/run.log" 2>&1 &
  sleep 25
  pgrep -f "$work/profile" > /dev/null || { echo "the window did not stay up"; cat "$work/run.log"; exit 1; }
  echo "the window started and stayed up"
  pkill -f "$work/profile" || true
fi
echo OK
