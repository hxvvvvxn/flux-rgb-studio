# Flux RGB Studio 4.2

**[Скачать для Windows x64 · 162 МБ](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Windows-x64.zip)** · [Веб-версия](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Web.zip) · [Один HTML-файл](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2.html)

В Flux RGB Studio 4.2 добавлена **Logitech G213**. Обе MelGeek, Centauri80 и MADE68 Ultra V2, остаются в списке устройств.

## Как настроить G213

1. Распакуйте архив целиком и запустите `Flux/Flux.exe`. Для браузера откройте `Flux-4.2.html` отдельной вкладкой настольного Chrome или Edge.
2. Выберите **Logitech G213** слева вверху. В меню **5 зон** задайте цвета и выберите реакцию на нажатия. Нажмите **Открыть как сцену**.
3. Закройте G HUB, подключите клавиатуру кабелем и нажмите **Подключить**. Для проверки пяти зон по очереди нажмите A, H, Enter, стрелку влево и плюс цифрового блока.

У G213 один цвет на каждую из пяти зон. Все клавиши в зоне светятся вместе. Рисунки адаптируются к этим пяти цветам. Границы зон в предпросмотре приблизительные. Поддерживается проводной интерфейс **046D:C336** с длинным отчётом HID++ 0x11.

## Файлы

- [6 профилей для G213](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-G213.json) · [Все профили](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Profiles.zip) — 157 для G213 и по 151 для каждой MelGeek.
- [Печать](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Typing.json) · [Живые](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Live.json) · [Рисунки](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Art.json) · [Небо](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Sky.json). Для импорта JSON откройте **Профили → Импорт**.
- [Инструкция](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-Guide.txt) · [SHA-256](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.2.0/Flux-4.2-SHA256SUMS.txt).

Сборка Windows без цифровой подписи. Интерфейс проверен в Chromium и Electron на Linux, USB проверен на имитаторе. Испытания в Windows и на физических устройствах не проводились. У G213 при остановке вывода может остаться последний цвет. Для возврата штатного режима переподключите USB или запустите G HUB. Для корпуса Centauri80 нужна совместимая карта Hive. Фоновый ввод в Windows включается отдельно и видит состояния клавиш во всех окнах.

[Релиз 4.2](https://github.com/hxvvvvxn/flux-rgb-studio/releases/tag/v4.2.0) · [Каталог 4.1](../Flux-4.1)

## Сборка для Windows

Для воспроизведения сборки на Linux нужны Python 3.11 или новее и Info-ZIP 3.0. Из каталога `Flux-4.2` выполните

```sh
curl -fL https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip -o electron.zip
python3 packaging/assemble.py electron.zip dist
```

Сценарий проверяет SHA-256 дистрибутива Electron и готовых файлов.
