# Jawab: no dependencies, so there is no install step (architecture §3, §13.1).
FROM node:24-slim
WORKDIR /app
COPY package.json ./
COPY server ./server
COPY public ./public
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
