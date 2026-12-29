#!/bin/bash
# The page as one static folder: ./build-page.sh <outdir> <esbuild>
set -e; O=$1; mkdir -p $O/web/fonts; cp web/fonts/* $O/web/fonts/; cp web/style.css web/icon.svg $O/web/
$2 web/app.mjs --bundle --format=esm --minify --outfile=$O/web/app.js --log-level=error
sed 's#web/app.mjs#web/app.js#' web/index.html > $O/index.html
cp state/last.json $O/morning.json && node -e "const f=process.argv[1],fs=require('fs'),m=JSON.parse(fs.readFileSync(f));delete m.titles;fs.writeFileSync(f,JSON.stringify(m))" $O/morning.json
