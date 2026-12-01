#!/usr/bin/env sh
set -eu

# Fix ownership for bash history volume
sudo chown -R "$(whoami):" /commandhistory


# Set up bash history to use a docker volume for persistence
{
    echo "# Set HISTFILE to docker volume " ;
    echo "export PROMPT_COMMAND='history -a'" ;
    echo "export HISTFILE=/commandhistory/.bash_history" ;
} >> "$HOME/.bashrc"

# Set up zsh history to use a docker volume for persistence
{
  echo "autoload -Uz add-zsh-hook" ;
  echo "append_history() { fc -W }" ;
  echo "add-zsh-hook precmd append_history" ;
  echo "export HISTFILE=/commandhistory/.zsh_history"
} >>"$HOME/.zshrc"
