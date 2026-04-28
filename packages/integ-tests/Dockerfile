FROM node:22-alpine
WORKDIR /app

# Copy SDK built output
COPY --from=sdk /sdk/dist/ /sdk/dist/
COPY --from=sdk /sdk/package.json /sdk/package.json
COPY --from=sdk /sdk/node_modules/ /sdk/node_modules/

COPY package.json package-lock.json ./
RUN sed -i 's|file:../sdk|file:/sdk|' package.json
RUN npm ci
COPY tsconfig.json vitest.config.ts ./
COPY src/ src/

ENTRYPOINT ["npx", "vitest", "--run"]
