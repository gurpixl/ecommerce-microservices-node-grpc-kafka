FROM node:20
WORKDIR /app
COPY package*.json ./
COPY proto ./proto
RUN npm install
COPY . .
CMD ["npx","nodemon", "server.js"]