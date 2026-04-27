FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dev
WORKDIR /src
COPY TodosApi.csproj Directory.Build.props ./
RUN dotnet restore
COPY . .
ENV ASPNETCORE_URLS=http://+:5079
EXPOSE 5079
CMD ["dotnet", "watch", "run"]

FROM dev AS build
RUN dotnet publish -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:5079
EXPOSE 5079
ENTRYPOINT ["dotnet", "TodosApi.dll"]
