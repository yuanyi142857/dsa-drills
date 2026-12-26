#!/bin/zsh
# Double-click in Finder to start DSA Drills.
cd "$(dirname "$0")" && exec python3 dsa_drills.py "$@"
