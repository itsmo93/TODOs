FROM mcr.microsoft.com/dotnet/sdk:8.0 AS openapi-export
WORKDIR /src
COPY packages/backend/Directory.Build.props packages/backend/
COPY packages/backend/TodosApi/TodosApi.csproj packages/backend/TodosApi/
COPY packages/backend/TodosApi/.config/ packages/backend/TodosApi/.config/
RUN dotnet restore packages/backend/TodosApi/TodosApi.csproj
RUN dotnet tool restore --tool-manifest packages/backend/TodosApi/.config/dotnet-tools.json
COPY packages/backend/TodosApi/ packages/backend/TodosApi/
ENV Jwt__Key="SwaggerExportKeyNotUsedForSigning00000000000000"
ENV ConnectionStrings__DefaultConnection="Data Source=:memory:"
RUN dotnet build packages/backend/TodosApi -o /tmp/build
RUN cd packages/backend/TodosApi && dotnet swagger tofile --output /tmp/openapi.json /tmp/build/TodosApi.dll v1

FROM node:22-alpine AS sdk-build
WORKDIR /sdk
COPY packages/sdk/package.json packages/sdk/package-lock.json ./
RUN npm ci
COPY packages/sdk/tsconfig.json ./
COPY packages/sdk/src/ src/
COPY --from=openapi-export /tmp/openapi.json .
RUN npx openapi-typescript openapi.json -o src/generated/schema.ts
RUN npx tsc
