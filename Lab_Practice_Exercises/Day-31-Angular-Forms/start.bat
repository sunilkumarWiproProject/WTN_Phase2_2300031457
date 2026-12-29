@echo off
rem Starts the Spring Boot API (port 8090) and the Angular app (port 4201) in separate windows.
set "ROOT=%~dp0"
start "Student API (8090)" /D "%ROOT%springboot-api" cmd /k "set "JAVA_HOME=C:\Program Files\Java\jdk-17" && set "PATH=C:\Program Files\Java\jdk-17\bin;C:\Users\Abhinaya Sai\tools\apache-maven-3.9.9\bin;%PATH%" && mvn spring-boot:run"
start "Student Angular (4201)" /D "%ROOT%angular-app" cmd /k "set "PATH=C:\Program Files\nodejs;%PATH%" && set NG_CLI_ANALYTICS=false && npx ng serve --port 4201 --open"
