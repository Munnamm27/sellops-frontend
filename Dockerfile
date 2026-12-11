FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Vite bakes these into the bundle at build time: rebuild the image to change them
ARG VITE_API_URL
ARG VITE_AI_GATEWAY_URL
ARG VITE_USD_TO_BDT=124
ENV VITE_API_URL=$VITE_API_URL VITE_AI_GATEWAY_URL=$VITE_AI_GATEWAY_URL VITE_USD_TO_BDT=$VITE_USD_TO_BDT

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
