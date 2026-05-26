FROM node:20

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --include=dev

COPY . .

RUN npm run build   

EXPOSE 8080

CMD ["node", "dist/app.js"]