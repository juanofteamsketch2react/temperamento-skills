#!/bin/sh
# Blender → assets/world.glb + data/world.json → weld + meshopt → assets/world.min.glb
set -e
cd "$(dirname "$0")/.."
/Applications/Blender.app/Contents/MacOS/Blender -b -P blender/world.py 2>&1 | grep -E "written|Error|Traceback" || true
npx -y @gltf-transform/cli@4 weld assets/world.glb "${TMPDIR:-/tmp}/w.glb" >/dev/null
npx -y @gltf-transform/cli@4 meshopt "${TMPDIR:-/tmp}/w.glb" assets/world.min.glb >/dev/null
ls -la assets/world.min.glb
