#!/usr/bin/env sh
set -eu

# Fix ownership for bash history volume
sudo chown -R "$(whoami):" "$HOME/.cache"

# Add any additional commands you want to run each time the container is created here.
