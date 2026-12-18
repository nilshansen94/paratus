FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
# Context is the repo root; dist/apps/backend comes from `nx run backend:prune`.
COPY dist/apps/backend/package.json dist/apps/backend/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY dist/apps/backend/main.js ./main.js
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "main.js"]
