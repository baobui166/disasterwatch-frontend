# The built app served by nginx, which also passes /api and /socket.io on to
# the backend: the browser sees one address, so the sign-in cookies stay
# same-site. Built by the backend repo's docker-compose.yml (`docker compose up`).

FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# A path: the API is on this same server, behind nginx (nginx.conf).
ENV VITE_API_URL=/api/v1
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
