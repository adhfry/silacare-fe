# CI/CD SiLaCare

Push ke `main` = produksi. GitHub Actions (`.github/workflows/build.yml`) menguji build;
timer di server memeriksa tiap menit dan memasang commit yang lulus. GitHub tidak
memegang kunci atau rahasia server.

## Pasang sekali di server

    useradd --system --create-home --home-dir /var/lib/silacare-web --shell /usr/sbin/nologin silacare-web
    install -d -o silacare-web -g silacare-web /var/www/silacare-web /var/www/silacare-web/releases
    install -m 600 -o silacare-web -g silacare-web <env-produksi> /var/www/silacare-web/.env
    install -m 755 deploy/silacare-web-deploy.sh /usr/local/sbin/silacare-web-deploy
    install -m 644 deploy/*.service deploy/*.timer /etc/systemd/system/
    systemctl daemon-reload
    systemctl start silacare-web-deploy          # pemasangan pertama
    systemctl enable --now silacare-web silacare-web-deploy.timer

## Sehari-hari

- Log: `journalctl -u silacare-web-deploy` dan `journalctl -u silacare-web`
- Coba lagi commit yang gagal: `sudo -u silacare-web HOME=/var/lib/silacare-web silacare-web-deploy --paksa`
- Rollback: `git revert` lalu push.
