FROM node:20-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dependencies
COPY . .
CMD ["node","server.js"]
