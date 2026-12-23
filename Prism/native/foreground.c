#define UNICODE
#define _UNICODE
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <wchar.h>

// Return only the foreground executable's basename. No window titles or input.
int main(void) {
    DWORD pid = 0;
    HWND hwnd = GetForegroundWindow();
    if (!hwnd || !GetWindowThreadProcessId(hwnd, &pid) || !pid) return 0;
    HANDLE p = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
    if (!p) return 0;
    wchar_t path[32768];
    DWORD size = ARRAYSIZE(path);
    BOOL ok = QueryFullProcessImageNameW(p, 0, path, &size);
    CloseHandle(p);
    if (!ok) return 0;
    const wchar_t *base = wcsrchr(path, L'\\');
    char utf8[1024];
    int n = WideCharToMultiByte(CP_UTF8, 0, base ? base + 1 : path, -1,
        utf8, sizeof(utf8), NULL, NULL);
    DWORD written;
    if (n > 1) WriteFile(GetStdHandle(STD_OUTPUT_HANDLE), utf8, n-1, &written, NULL);
    return 0;
}
