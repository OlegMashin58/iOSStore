## Локальная разработка

Запустите Docker Desktop. В корне проекта выполните `npm run debug`, чтобы поднять PostgreSQL, фронтенд и API. Откройте `http://localhost:5173`.

Для остановки нажмите `Ctrl+C` в терминале и выполните `npm run docker:down`.

`npm run build` собирает фронтенд и API для проверки перед коммитом или публикацией.

## Автоматический деплой на Beget

После пуша в `main` откройте [GitHub Actions](https://github.com/OlegMashin58/iOSStore/actions/workflows/beget.yml). Зелёный шаг `Deploy and check production` с сообщением `Deployed` и SHA подтверждает выкладку. Для повтора выберите **Run workflow → main**. Старый коммит пропускается, если в ветке уже есть новый.

В pull request выполняются сборка и тесты. Доступ к секретам окружения `production` есть только у задачи деплоя из `main`. Фронтенд использует `/api`, Mini App собирается для `/telegram/`. Сервер сравнивает Git-дерево `telegram-mini-app` с последним успешным релизом и обновляет контейнер Telegram только при изменениях в этой папке.

Перед заменой API проверяется схема PostgreSQL. При ошибке `Pending schema changes` подготовьте и примените проверенную миграцию и повторите запуск. В production автоматическая синхронизация TypeORM отключена. После переключения проверяются главная страница, `/api/apps` и `/telegram/`. При ошибке скрипт восстанавливает предыдущие образы. Содержимое баз данных при этом не откатывается.

### Настройки сервера

На Beget используются существующие проекты Docker Compose в `/opt/iosstore` и `/opt/iosstore-miniapp`. Файлы окружения, Caddyfile, uploads и тома баз остаются на сервере. Настройки Compose на сервере управляются отдельно.

Секреты GitHub `BEGET_HOST`, `BEGET_KNOWN_HOSTS` и `BEGET_SSH_KEY` относятся к пользователю `iosdeploy`. Его ключ ограничен запуском `sudo -n /usr/local/sbin/iosstore-deploy` без аргументов. При изменении серверной части деплоя администратор отдельно устанавливает `deploy/deploy.sh` по этому пути, а `deploy/unpack.py` и оба Dockerfile из `deploy/` в `/opt/iosstore/ci/`. Файл `telegram.tree` в этом каталоге хранит идентификатор последней выложенной версии Mini App.
