
FROM dockerio.docker.bin.sbb.ch/node:26-trixie

# renovate: datasource=npm depName=npm
ENV NPM_VERSION=12.2.3
RUN npm install --global "npm@${NPM_VERSION}"

# Make tools installed to the venv, e.g., ruff, available in bash/zsh
ENV PATH="/workspace/node_modules/.bin:${PATH}"



# You can add additional things here
# RUN apt-get update && apt-get install -y <your-package-here>
