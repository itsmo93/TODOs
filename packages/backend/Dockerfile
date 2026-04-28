FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dev
WORKDIR /src
COPY Directory.Build.props ./
COPY TodosApi/TodosApi.csproj TodosApi/
COPY TodosApi/.config/ TodosApi/.config/
RUN dotnet restore TodosApi/TodosApi.csproj
RUN cd TodosApi && dotnet tool restore
COPY TodosApi/ TodosApi/
WORKDIR /src/TodosApi
ENV ASPNETCORE_URLS=http://+:5079
EXPOSE 5079
CMD ["dotnet", "watch", "run"]

FROM dev AS test
WORKDIR /src
COPY TodosApi.Tests/TodosApi.Tests.csproj TodosApi.Tests/
RUN dotnet restore TodosApi.Tests/TodosApi.Tests.csproj
COPY TodosApi.Tests/ TodosApi.Tests/
RUN dotnet test TodosApi.Tests --verbosity normal --no-restore \
    /p:CollectCoverage=true \
    /p:CoverletOutputFormat=cobertura \
    /p:Include="[TodosApi]*" \
    /p:Exclude="[TodosApi]TodosApi.Migrations.*" \
    /p:ThresholdType=line \
    /p:Threshold=60

FROM dev AS openapi-export
ENV Jwt__Key="SwaggerExportKeyNotUsedForSigning00000000000000"
ENV ConnectionStrings__DefaultConnection="Data Source=:memory:"
RUN dotnet build -o /tmp/build
RUN dotnet swagger tofile --output /tmp/openapi.json /tmp/build/TodosApi.dll v1

FROM dev AS build
COPY --from=test /src/TodosApi.Tests/TodosApi.Tests.csproj /tmp/test-passed
RUN dotnet publish -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:5079
EXPOSE 5079
ENTRYPOINT ["dotnet", "TodosApi.dll"]
