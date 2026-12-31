# Deployment (Raspberry Pi 5, Podman Quadlet)

Only the backend API is deployed as a container. The mobile apps (Android/iOS) are built and distributed separately.

## 1. Build and push the image

Workflow `.github/workflows/ci.yml`:

- Push to `main` / pull requests: lint, test (with a Postgres service container), build.
- Manual run (`workflow_dispatch`): additionally builds the `linux/arm64` image and pushes
  `registry.my-knowledgebase.ch/paratus-backend` with tags `<version>` (`test-<version>` outside `main`) and `sha-<short>`.
- Repository secrets: `DOCKER_USERNAME`, `DOCKER_PASSWORD`.
- The root `package.json` version is currently `0.0.0`; use the `sha-<short>` tag (or bump the version) so that updates are distinguishable.

## 2. Apache

Enable modules once: `a2enmod ssl proxy proxy_http headers`. Create the certificate with
`certbot --apache -d paratus.my-knowledgebase.ch` (the DNS record must exist), then add a vhost:

```apache
<VirtualHost *:443>
    ServerName paratus.my-knowledgebase.ch

    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/paratus.my-knowledgebase.ch/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/paratus.my-knowledgebase.ch/privkey.pem

    ProxyPreserveHost On
    RequestHeader set X-Forwarded-Proto "https"
    ProxyPass /api http://localhost:3360/api
    ProxyPassReverse /api http://localhost:3360/api

    # Optional: downloads for the Android APK
    Alias /download /var/www/paratus-download
    <Directory /var/www/paratus-download>
        Require all granted
    </Directory>

    Include /etc/letsencrypt/options-ssl-apache.conf
</VirtualHost>
```

No UI is served. Reload with `systemctl reload apache2`.

## 3. Quadlet files

Place in `~/.config/containers/systemd/`.

`paratus-prod-network.network`:

```ini
[Network]
NetworkName=paratus_prod_network
```

`paratus-prod-postgres.container`:

```ini
[Unit]
Description=Paratus PROD Postgres
Requires=paratus-prod-network.service
After=paratus-prod-network.service

[Container]
Image=docker.io/library/postgres:17-alpine
ContainerName=paratus_prod_postgres
Network=paratus_prod_network
Volume=paratus-prod-pgdata:/var/lib/postgresql/data
EnvironmentFile=%h/.config/containers/systemd/paratus-prod-postgres.env
LogDriver=journald

[Service]
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
```

`paratus-prod-backend.container`:

```ini
[Unit]
Description=Paratus PROD Backend
Requires=paratus-prod-postgres.service paratus-prod-network.service
After=paratus-prod-postgres.service paratus-prod-network.service

[Container]
Image=registry.my-knowledgebase.ch/paratus-backend:sha-REPLACE
ContainerName=paratus_prod_backend
Network=paratus_prod_network
PublishPort=127.0.0.1:3360:3000
EnvironmentFile=%h/.config/containers/systemd/paratus-prod.env
Pull=newer
LogDriver=journald

[Service]
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
```

Env files (`chmod 600`, never commit). Placeholders only:

```ini
# paratus-prod-postgres.env
POSTGRES_DB=paratus
POSTGRES_USER=paratus
POSTGRES_PASSWORD=replace-me

# paratus-prod.env
PORT=3000
DATABASE_URL=postgres://paratus:replace-me@paratus_prod_postgres:5432/paratus
BETTER_AUTH_SECRET=replace-with-openssl-rand-base64-32
BETTER_AUTH_URL=https://paratus.my-knowledgebase.ch
AUTH_TRUSTED_ORIGINS=capacitor://localhost,http://localhost
GOOGLE_CLIENT_ID=replace-me.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=replace-me
```

`AUTH_TRUSTED_ORIGINS` must list the app origins (iOS `capacitor://localhost`, Android `http://localhost`). The app also sends `X-Paratus-Origin`; the backend copies it to `Origin` when missing and trusted (native HTTP can drop `Origin`).

Do not set `AUTH_DEV_MODE` in production. Migrations run automatically on backend start.

Activate:

```sh
podman login registry.my-knowledgebase.ch
loginctl enable-linger $USER
systemctl --user daemon-reload
systemctl --user start paratus-prod-backend   # Quadlet units are generated; no `enable` needed
curl -i http://localhost:3360/api/v1/
```

Update: change the tag in the `.container` file, `daemon-reload`, `systemctl --user restart paratus-prod-backend`.
Rollback: set the previous tag.

The Pi boots from microSD: Postgres writes are on the `paratus-prod-pgdata` volume, logs go to journald (limit with `SystemMaxUse=` in `journald.conf`). An external SSD for the volume is recommended for durable storage.

## 4. Mobile apps

- The apps talk to `https://paratus.my-knowledgebase.ch/api/v1`; the production build (`nx build paratus`) sets this via `environment.production.ts`. Use `--configuration=native` for a LAN backend (`environment.native.ts`). Add this domain and the Google OAuth redirect to the Google Cloud console.
- Android: `nx build paratus`, `npx cap sync android`, build a signed APK in Android Studio/Gradle, copy it to `/var/www/paratus-download/`.
- iOS: needs macOS, Xcode and an Apple Developer account (TestFlight or ad-hoc); it cannot be downloaded via a plain link.
- Automated mobile build workflows are not part of this setup yet.
