FROM node:22-bookworm-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --include=dev

COPY . .
RUN mkdir -p /app/uploads

EXPOSE 3000

CMD ["sh", "-c", "if [ -n \"$DATABASE_URL\" ] && ! echo \"$DATABASE_URL\" | grep -q 'sslmode='; then if echo \"$DATABASE_URL\" | grep -q '?'; then export DATABASE_URL=\"${DATABASE_URL}&sslmode=require\"; else export DATABASE_URL=\"${DATABASE_URL}?sslmode=require\"; fi; fi; npx sequelize-cli db:migrate && (npx sequelize-cli db:seed:all || true) && node server.js"]
