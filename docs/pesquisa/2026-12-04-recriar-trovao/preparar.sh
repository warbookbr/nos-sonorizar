#!/bin/sh
# Converte as gravações de trovão do cache (fora do git) em wav 44,1 kHz estéreo numa pasta
# de trabalho, também fora do git. Uso: sh preparar.sh <pasta>; depois WAV_TROVAO=<pasta>.
set -e; P=${1:-wav}; mkdir -p "$P"; R=$(cd "$(dirname "$0")/../../.." && pwd)
for id in 151190 151194 151197 151201 160770 348076 653664 397952 760212 760213 760215; do
  ffmpeg -loglevel error -y -i "$R/.cache/gravacoes/$id.mp3" -ac 2 -ar 44100 "$P/ref_$id.wav"
done
