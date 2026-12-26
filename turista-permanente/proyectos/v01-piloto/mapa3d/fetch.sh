#!/bin/bash
# DEM: AWS Terrain Tiles (terrarium) z13 · Satélite: EOX Sentinel-2 cloudless 2016 (CC BY 4.0) z14
cd "$(dirname "$0")/tiles"
for x in $(seq 1295 1302); do for y in $(seq 2771 2778); do
  [ -s dem/t_${x}_${y}.png ] || echo "curl -s -o dem/t_${x}_${y}.png https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/$x/$y.png"; done; done > /tmp/jobs.txt
for x in $(seq 2590 2605); do for y in $(seq 5542 5557); do
  [ -s sat/s_${x}_${y}.jpg ] || echo "curl -s -o sat/s_${x}_${y}.jpg https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/14/$y/$x.jpg"; done; done >> /tmp/jobs.txt
xargs -P 8 -I{} sh -c '{}' < /tmp/jobs.txt
