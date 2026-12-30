# Copy this file to local-env.ps1 and fill in your values. local-env.ps1 is git-ignored.
$env:DB_USER = "root"
$env:DB_PASSWORD = "your-mysql-password"
$env:JWT_SECRET = "a-long-random-secret-of-at-least-32-characters"
$env:INTERNAL_KEY = "a-random-key-shared-by-the-services"
# Initial administrator password, used only when the admin account is first created.
# It must be changed at first sign-in either way.
# $env:ADMIN_PASSWORD = "Admin@123"

# Register every service in Eureka as "localhost" (single-machine setup). Without this the
# services register with the current network IP, which breaks when the network changes.
$env:EUREKA_INSTANCE_HOSTNAME = "localhost"
$env:EUREKA_INSTANCE_PREFERIPADDRESS = "false"
