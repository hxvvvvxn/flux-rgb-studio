#define UNICODE
#define _UNICODE
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#include <windows.h>
#include <wchar.h>

// Only return the executable basename. The optional activity mode sends
// an anonymous pulse when Windows reports recent input in the specified app.
static int foreground(char utf8[1024]) {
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

    int n = WideCharToMultiByte(CP_UTF8, 0, base ? base + 1 : path, -1,
        utf8, 1024, NULL, NULL);
    return n;
}
int main(int argc, char **argv) {
    char utf8[1024];
    DWORD written;
    if (argc==2) {
        LASTINPUTINFO info = {sizeof(LASTINPUTINFO), 0};
        DWORD last=0;
        if (!GetLastInputInfo(&info)) return 0;
        last=info.dwTime;
        for (;;) {
            Sleep(95);
            if (foreground(utf8)<2 || _stricmp(utf8, argv[1])) break;
            if (GetLastInputInfo(&info) && info.dwTime!=last) {
                last=info.dwTime;
                if (!WriteFile(GetStdHandle(STD_OUTPUT_HANDLE), ".", 1, &written, NULL)) break;
            }
        }
        return 0;
    }
    int n = foreground(utf8);
    if (n > 1) WriteFile(GetStdHandle(STD_OUTPUT_HANDLE), utf8, n-1, &written, NULL);
    return 0;
}
