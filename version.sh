#!/bin/sh
# Ejecutar antes de publicar: pone la misma versión nueva en index.html y version.json.
# La versión sale del contenido, así que solo cambia si cambió algo.
cd "$(dirname "$0")" || exit 1
limpio() { sed -E 's/\?v=[0-9a-f]+//g; s/VERSION = "[^"]*"/VERSION = ""/' index.html; }
v=$( (limpio; cat style.css js/*.js lib/*.js) | sha256sum | cut -c1-10)
limpio | sed -E "s/VERSION = \"\"/VERSION = \"$v\"/; s#(href=\"style\.css|src=\"(js|lib)/[a-z.]+\.js)\"#\1?v=$v\"#g" > index.tmp && mv index.tmp index.html
printf '{"version":"%s"}\n' "$v" > version.json
echo "$v"
