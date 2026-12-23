#define UNICODE
#define _UNICODE
#include <windows.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <wchar.h>

static int fail(const wchar_t *message) {
    MessageBoxW(NULL, message, L"PRISM RGB Studio", MB_ICONERROR | MB_OK);
    return 1;
}

// A stable local URL keeps the editor's browser storage across launches.
static BOOL save_editor(HINSTANCE instance, wchar_t *file) {
    HRSRC res = FindResourceW(instance, MAKEINTRESOURCEW(101), RT_RCDATA);
    if (!res) return FALSE;
    DWORD length = SizeofResource(instance, res);
    const void *html = LockResource(LoadResource(instance, res));
    if (!html || !length) return FALSE;
    wchar_t dir[MAX_PATH], temp[MAX_PATH];
    if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA, NULL, 0, dir))
        || !PathAppendW(dir, L"PrismRGB")) return FALSE;
    if (!CreateDirectoryW(dir, NULL) && GetLastError() != ERROR_ALREADY_EXISTS)
        return FALSE;
    if (!PathCombineW(file, dir, L"Prism.html")
        || !GetTempFileNameW(dir, L"rgb", 0, temp)) return FALSE;
    HANDLE out = CreateFileW(temp, GENERIC_WRITE, 0, NULL, TRUNCATE_EXISTING,
                             FILE_ATTRIBUTE_NORMAL, NULL);
    BOOL ok = FALSE;
    if (out != INVALID_HANDLE_VALUE) {
        DWORD count = 0;
        ok = WriteFile(out, html, length, &count, NULL) && count == length;
        if (!CloseHandle(out)) ok = FALSE;
    }
    if (ok && MoveFileExW(temp, file, MOVEFILE_REPLACE_EXISTING)) return TRUE;
    DeleteFileW(temp);
    return FALSE;
}

int WINAPI WinMain(HINSTANCE instance, HINSTANCE previous, LPSTR cmd, int show) {
    wchar_t file[MAX_PATH], url[4096], args[4200];
    if (!save_editor(instance, file))
        return fail(L"Не удалось сохранить редактор в %LOCALAPPDATA%\\PrismRGB.");
    DWORD size = ARRAYSIZE(url);
    if (FAILED(UrlCreateFromPathW(file, url, &size, 0)))
        return fail(L"Не удалось открыть локальный путь.");
    swprintf(args, ARRAYSIZE(args), L"--start-maximized --app=\"%ls\"", url);
    const int dirs[] = {CSIDL_PROGRAM_FILESX86, CSIDL_PROGRAM_FILES, CSIDL_LOCAL_APPDATA};
    const wchar_t *browsers[] = {L"Microsoft\\Edge\\Application\\msedge.exe",
                                 L"Google\\Chrome\\Application\\chrome.exe"};
    for (unsigned b = 0; b < ARRAYSIZE(browsers); ++b) {
        for (unsigned d = 0; d < ARRAYSIZE(dirs); ++d) {
            wchar_t path[MAX_PATH];
            if (FAILED(SHGetFolderPathW(NULL, dirs[d], NULL, 0, path))
                || !PathAppendW(path, browsers[b]) || !PathFileExistsW(path))
                continue;
            if ((INT_PTR)ShellExecuteW(NULL, L"open", path, args, NULL, SW_SHOWNORMAL) > 32)
                return 0;
        }
    }
    return fail(L"Для работы с USB установите Microsoft Edge или Google Chrome.");
}
