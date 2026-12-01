#!/usr/bin/env sh

set -eu

# Fix git config ownership since we use a bind mount for the workspace owned by root
git config --global --add safe.directory .

# Add any additional commands you want to run each time the container starts here.
