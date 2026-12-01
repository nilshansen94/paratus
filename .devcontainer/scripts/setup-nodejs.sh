#!/usr/bin/env sh
set -eu

# Fix ownership for node_modules
sudo chown -R "$(whoami):" node_modules

echo -e "\033[1;36m🔧 Installing project dependencies...\033[0m"
npm install
