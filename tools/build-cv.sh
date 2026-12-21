#!/bin/sh
# Renders both CVs to PDF with headless Chrome:
#   cv/industry-cv.html -> assets/cv-industry.pdf
#   cv/academic-cv.html -> assets/cv-academic.pdf
cd "$(dirname "$0")/.." || exit 1
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for name in industry academic; do
  "$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --allow-file-access-from-files \
    --virtual-time-budget=8000 \
    --print-to-pdf="$PWD/assets/cv-$name.pdf" "file://$PWD/cv/$name-cv.html" 2>/dev/null
  printf '%s: ' "$name"; pdfinfo "assets/cv-$name.pdf" | grep Pages
done
