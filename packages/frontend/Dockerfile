FROM node:22-alpine AS dev
WORKDIR /app

# Copy SDK built output
COPY --from=sdk /sdk/dist/ /sdk/dist/
COPY --from=sdk /sdk/package.json /sdk/package.json
COPY --from=sdk /sdk/node_modules/ /sdk/node_modules/

COPY package.json package-lock.json ./
RUN sed -i 's|file:../sdk|file:/sdk|' package.json
RUN npm ci
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM dev AS build
RUN npm run build

FROM nginx:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
