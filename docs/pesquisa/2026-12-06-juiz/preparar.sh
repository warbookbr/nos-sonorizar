#!/bin/sh
# preparar.sh <pasta de trabalho> <pasta dos renders> [wav extra...]
# Monta a pasta de trabalho do juiz, fora do git:
#   ref/<fonte>/<id>.wav  gravações de referência (prévias mp3 da Freesound em .cache/gravacoes/, 44,1 kHz, estéreo)
#   cand/<nome>.wav       sons gerados, passados uma vez pelo mesmo mp3 de 128 kbit/s das prévias,
#                         para o juiz não separar pelo codec
# O trovão usa as onze gravações do verbete (treino e prova da Freesound); os sons curtos, as oito
# de gravacoes/<fonte>.json. Wavs extras (recriações) entram em cand/ com o nome do arquivo.
set -e
T=$1; RD=$2; shift 2
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
mkdir -p "$T/ref" "$T/cand"
conv() { ffmpeg -loglevel error -y -i "$1" -ac 2 -ar 44100 -c:a pcm_s16le "$2"; }
mp3() { ffmpeg -loglevel error -y -i "$1" -ac 2 -ar 44100 -c:a libmp3lame -b:a 128k "$T/_t.mp3"; conv "$T/_t.mp3" "$2"; }
for id in 151190 151194 151197 151201 160770 348076 653664 397952 760212 760213 760215; do
  mkdir -p "$T/ref/trovao"; conv "$REPO/.cache/gravacoes/$id.mp3" "$T/ref/trovao/$id.wav"; done
for f in passo-grama passo-pedra disparo-pistola explosao moeda; do
  mkdir -p "$T/ref/$f"
  for id in $(python3 -I -c "import json;print(' '.join(str(g['id']) for g in json.load(open('$REPO/gravacoes/$f.json'))['gravacoes']))"); do
    conv "$REPO/.cache/gravacoes/$id.mp3" "$T/ref/$f/$id.wav"; done; done
for w in "$RD"/*.wav "$@"; do mp3 "$w" "$T/cand/$(basename "$w")"; done
cp "$RD/lista.json" "$T/lista.json"; rm -f "$T/_t.mp3"
echo ok
