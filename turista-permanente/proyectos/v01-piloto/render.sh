#!/bin/bash
# cuerpo 0–60,4 en 4 trozos paralelos + cola por variante; luego concatena
cd "$(dirname "$0")"
B=(0 15.1 30.2 45.3 60.4)
for i in 0 1 2 3; do python3 comp.py seguir ${B[$i]} ${B[$((i+1))]} chunks/c$i.mp4 & done
python3 comp.py seguir 60.4 67.2 chunks/tail_seguir.mp4 &
wait
python3 comp.py suscribir 60.4 67.2 chunks/tail_suscribir.mp4
for v in seguir suscribir; do
  printf "file 'c0.mp4'\nfile 'c1.mp4'\nfile 'c2.mp4'\nfile 'c3.mp4'\nfile 'tail_$v.mp4'\n" > chunks/list_$v.txt
  ffmpeg -v error -y -f concat -safe 0 -i chunks/list_$v.txt -c copy out/v01b_${v}_video.mp4
done
echo done
