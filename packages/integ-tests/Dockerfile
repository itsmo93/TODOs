FROM mcr.microsoft.com/dotnet/sdk:8.0
WORKDIR /src

# Copy both projects (build context is repo root)
COPY packages/backend/TodosApi.csproj packages/backend/
COPY packages/integ-tests/TodosApi.Tests.csproj packages/integ-tests/
RUN dotnet restore packages/integ-tests/TodosApi.Tests.csproj

COPY packages/backend/ packages/backend/
COPY packages/integ-tests/ packages/integ-tests/

ENTRYPOINT ["dotnet", "test", "packages/integ-tests/TodosApi.Tests.csproj", "--verbosity", "normal"]
