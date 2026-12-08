FROM maven:3.9-eclipse-temurin-17-alpine AS build

WORKDIR /app

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
COPY src/ src/

RUN cp src/main/resources/application.properties.example src/main/resources/application.properties \
    && ./mvnw -B -DskipTests package

FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

RUN addgroup -S spring && adduser -S spring -G spring
COPY --from=build /app/target/soce-*.jar /app/app.jar

USER spring

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
