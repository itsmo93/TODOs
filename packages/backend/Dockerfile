FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dev
WORKDIR /src
COPY TodosApi.csproj Directory.Build.props ./
COPY .config/ .config/
RUN dotnet restore
RUN dotnet tool restore
COPY . .
ENV ASPNETCORE_URLS=http://+:5079
EXPOSE 5079
CMD ["dotnet", "watch", "run"]

FROM dev AS openapi-export
ENV Jwt__Key="SwaggerExportKeyNotUsedForSigning00000000000000"
ENV ConnectionStrings__DefaultConnection="Data Source=:memory:"
RUN dotnet build -o /tmp/build
RUN dotnet swagger tofile --output /tmp/openapi.json /tmp/build/TodosApi.dll v1

FROM dev AS build
RUN dotnet publish -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:5079
EXPOSE 5079
ENTRYPOINT ["dotnet", "TodosApi.dll"]
