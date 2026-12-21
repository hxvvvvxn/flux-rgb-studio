# Flux RGB Studio 4.1

**[Скачать для Windows x64 · 162 МБ](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Windows-x64.zip)** · [Скачать для браузера](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Web.zip) · [Скачать один HTML-файл](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1.html)

В Flux 4.1 появился раздел **Печать** для MelGeek Centauri80 и MADE68 Ultra V2. В новом проекте открыт «Разлив». На синем фоне нажатая клавиша вспыхивает бирюзовым, а свет плавно переходит на соседние клавиши.

Также доступны «Клавиша», «По строке», «Волна», «Связь» и «Вверх». При переключении между этими режимами сохраняются выбранные цвета и длительность следа.

**Установка**

1. Перед обновлением сохраните свои профили в JSON.
2. В Windows распакуйте весь архив и запустите `Flux/Flux.exe`. Для веб-версии откройте `Flux-4.1.html` в настольном Chrome или Edge.
3. Если при запуске открылся старый проект, выберите **Печать → Разлив**. Установите яркость фона на 0%, если хотите подсвечивать только нажатия.

**Профили и файлы**

- [Шесть режимов печати · JSON](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Typing.json) и [все профили · ZIP](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Profiles.zip) по 151 на каждую модель.
- Подборки для импорта через «Профили» → «Импорт» — [Живые](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Live.json), [Рисунки](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Art.json), [Небо](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Sky.json).
- [Инструкция](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-Guide.txt) и [контрольные суммы SHA-256](https://github.com/hxvvvvxn/flux-rgb-studio/releases/download/v4.1.0/Flux-4.1-SHA256SUMS.txt).

Сборка Windows без цифровой подписи. Интерфейс проверен в Chromium и Electron на Linux, USB проверен на имитаторе. Испытания в Windows и на физических клавиатурах не проводились. Для подсветки корпуса Centauri80 нужна совместимая карта MelGeek Hive. Фоновый ввод в Windows включается отдельно и видит состояния клавиш во всех окнах.

[Релиз 4.1](https://github.com/hxvvvvxn/flux-rgb-studio/releases/tag/v4.1.0) · [Предыдущая версия 4.0](https://github.com/hxvvvvxn/flux-rgb-studio/releases/tag/v4.0.0)

## Сборка для Windows

Для воспроизведения сборки на Linux нужны Python 3.11 или новее и Info-ZIP 3.0. Из каталога `Flux-4.1` выполните

```sh
curl -fL https://github.com/electron/electron/releases/download/v45.8.2/electron-v45.8.2-win32-x64.zip -o electron.zip
python3 packaging/assemble.py electron.zip dist
```

Сценарий проверяет SHA-256 дистрибутива Electron и готовых файлов.
