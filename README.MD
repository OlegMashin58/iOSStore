## Локальная разработка

Запустите Docker Desktop. В корне проекта выполните `npm run debug`, чтобы поднять PostgreSQL, фронтенд и API. Откройте `http://localhost:5173`.

Для остановки нажмите `Ctrl+C` в терминале и выполните `npm run docker:down`.

`npm run build` собирает фронтенд и API для проверки перед коммитом или публикацией.

## Аккаунты App Store

Администратор управляет аккаунтами в личном кабинете по адресу `/account/accounts`. Кнопка «Скопировать ссылку» каждый раз создаёт новую ссылку на 15 минут. Любой, кто получил ссылку, может прочитать данные до истечения срока. Сохранение изменений и удаление аккаунта блокируют последующие запросы по старым ссылкам. Истечение ссылки не меняет пароль в App Store.

Для нового окружения сгенерируйте отдельный ключ командой `openssl rand -hex 32` и задайте `ACCOUNTS_ENCRYPTION_KEY` в серверном окружении API (локально в `backend/.env`). Сохраните резервную копию ключа отдельно от базы. Без исходного ключа расшифровать сохранённые логины и пароли не получится.

В production перед первой выкладкой примените `backend/migrations/001_shared_accounts.sql` к базе приложения. Локально таблицу создаёт TypeORM.

## Названия ссылок в мессенджерах

Сборка фронтенда создаёт `catalog.html`, `guide.html`, `access.html` и `download.html` со своими названиями из `frontend/src/shared/seo/seo.pages.ts`. Чтобы Caddy на VPS отдавал их, блок сайта в Caddyfile должен выглядеть так:

```caddyfile
handle {
    root * /srv
    @download path /download/*
    rewrite @download /download
    try_files {path} {path}.html /index.html
    file_server
}
```

## CDN для IPA

CDN получает версию IPA из приватного Timeweb S3 через `origin-downloads.1osstore.ru`. Для этого в Caddyfile на VPS добавьте отдельный HTTPS-сайт с тем же адресом бэкенда, который уже используется для `/api` основного сайта.

```caddyfile
origin-downloads.1osstore.ru {
    import domain_tls
    handle /cdn-health {
        respond "iosstore-origin-ok" 200
    }
    handle /api/cdn-origin/ipa/* {
        reverse_proxy backend:3000
    }
    handle {
        respond 404
    }
}
```

После перезагрузки Caddy проверьте `/cdn-health` на поддомене источника и на `nagasaxesured.begetcdn.cloud`. Оба адреса должны вернуть `iosstore-origin-ok`.

В Beget укажите этот хост как HTTPS-источник и включите оптимизацию больших файлов. Для доступа посетителей включите авторизацию CDNvideo по кодовому слову с проверкой срока ссылки и отключённой привязкой к IP. В запросах **к источнику** добавьте заголовок `X-IPA-Origin-Secret` с отдельным случайным секретом.

В `/opt/iosstore/backend.env` задайте `IPA_CDN_URL=https://nagasaxesured.begetcdn.cloud`, `IPA_CDN_SECURE_TOKEN` с кодовым словом CDN, `IPA_CDN_ORIGIN_SECRET` со значением заголовка и `IPA_CDN_APP_ID` с ID одного приложения для проверки. После перезапуска бэкенда ссылка этого приложения в `manifest.plist` будет указывать на CDN. Остальные приложения получают подписанные ссылки Timeweb S3.

На тестовом приложении проверьте `206` и `Content-Range` через CDN, отказ при прямом запросе к источнику без секретного заголовка, а также отказ по ссылке без подписи и по просроченной ссылке после прогрева кэша. После проверки удалите `IPA_CDN_APP_ID`, чтобы включить CDN для всех приложений. Если в панели недоступна авторизация по кодовому слову, оставьте переменные CDN пустыми. Для возврата к выдаче из S3 уберите `IPA_CDN_URL` и `IPA_CDN_SECURE_TOKEN` и перезапустите бэкенд.

## Автоматический деплой на Beget

После пуша в `main` откройте [GitHub Actions](https://github.com/OlegMashin58/iOSStore/actions/workflows/beget.yml). Зелёный шаг `Deploy and check production` с сообщением `Deployed` и SHA подтверждает выкладку. Для повтора выберите **Run workflow → main**. Старый коммит пропускается, если в ветке уже есть новый.

В pull request выполняются сборка и тесты. Доступ к секретам окружения `production` есть только у задачи деплоя из `main`. Фронтенд использует `/api`, Mini App собирается для `/telegram/`. Сервер сравнивает Git-дерево `telegram-mini-app` с последним успешным релизом и обновляет контейнер Telegram только при изменениях в этой папке.

Перед заменой API проверяется схема PostgreSQL. При ошибке `Pending schema changes` подготовьте и примените проверенную миграцию и повторите запуск. В production автоматическая синхронизация TypeORM отключена. После переключения проверяются главная страница, `/api/apps` и `/telegram/`. При ошибке скрипт восстанавливает предыдущие образы. Содержимое баз данных при этом не откатывается.

### Настройки сервера

На Beget используются существующие проекты Docker Compose в `/opt/iosstore` и `/opt/iosstore-miniapp`. Файлы окружения, Caddyfile, uploads и тома баз остаются на сервере. Настройки Compose на сервере управляются отдельно.

Секреты GitHub `BEGET_HOST`, `BEGET_KNOWN_HOSTS` и `BEGET_SSH_KEY` относятся к пользователю `iosdeploy`. Его ключ ограничен запуском `sudo -n /usr/local/sbin/iosstore-deploy` без аргументов. При изменении серверной части деплоя администратор отдельно устанавливает `deploy/deploy.sh` по этому пути, а `deploy/unpack.py` и оба Dockerfile из `deploy/` в `/opt/iosstore/ci/`. Файл `telegram.tree` в этом каталоге хранит идентификатор последней выложенной версии Mini App.
