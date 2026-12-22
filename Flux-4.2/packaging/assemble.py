"""Reproduce the v4.2.0 portable Windows archive on Linux with Info-ZIP 3.0."""
from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
import hashlib
import json
import os
import shutil
import struct
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PKG = ROOT / 'packaging'
RUNTIME_SHA = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'


def normalize_owner(archive):
    # The original Info-ZIP build stored UID/GID 1000 in both sets of headers.
    # Normalize just the Unix extra fields, independent of the build machine.
    with ZipFile(archive) as package:
        central = package.start_dir
        offsets = [entry.header_offset for entry in package.infolist()]
    with archive.open('r+b') as handle:
        def update(offset, is_central):
            handle.seek(offset + (28 if is_central else 26))
            name, extra, comment = struct.unpack('<HHH', handle.read(6))
            start = offset + (46 if is_central else 30) + name
            handle.seek(start)
            end = start + extra
            while handle.tell() < end:
                kind, length = struct.unpack('<HH', handle.read(4))
                if kind == 0x7875 and length == 11:
                    handle.write(struct.pack('<BBIBI', 1, 4, 1000, 4, 1000))
                else:
                    handle.seek(length, 1)
            return end + comment
        for offset in offsets:
            update(offset, False)
            central = update(central, True)


def assemble(runtime, destination):
    with runtime.open('rb') as binary:
        if hashlib.file_digest(binary, 'sha256').hexdigest() != RUNTIME_SHA:
            raise ValueError('Electron checksum mismatch')
    destination.mkdir(exist_ok=True)
    layout = json.loads((PKG / 'layout.json').read_text())
    windows = destination / 'Flux-4.2-Windows-x64.zip'
    web = destination / 'Flux-4.2-Web.zip'
    shutil.copyfile(ROOT / web.name, web)
    shutil.copyfile(ROOT / 'GUIDE.txt', destination / 'Flux-4.2-Guide.txt')
    shutil.copyfile(ROOT / 'SHA256SUMS.txt', destination / 'Flux-4.2-SHA256SUMS.txt')
    with TemporaryDirectory() as work, ZipFile(runtime) as electron, \
            ZipFile(PKG / 'application.zip') as app, ZipFile(web) as browser:
        for extra in ('Flux-4.2.html', 'Flux-4.2-Sky.json', 'Flux-4.2-Art.json', 'Flux-4.2-Live.json', 'Flux-4.2-Typing.json'):
            (destination / extra).write_bytes(browser.read(extra))
        profiles = 'Flux-4.2-Profiles.zip'
        shutil.copyfile(ROOT / 'Flux-4.2-G213.json', destination / 'Flux-4.2-G213.json')
        shutil.copyfile(ROOT / profiles, destination / profiles)
        for name in layout:
            target = Path(work) / name
            if not target.resolve().is_relative_to(Path(work)):
                raise ValueError(name)
            if name.endswith('/'):
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            if name == 'Flux/README-RU.txt':
                shutil.copyfile(ROOT / 'GUIDE.txt', target)
            elif name == 'Flux/Last-Train.mp3':
                target.write_bytes(browser.read('Flux-4.2-Last-Train.mp3'))
            elif name in ('Flux/Flux-4.2-Sky.json', 'Flux/Flux-4.2-Live.json', 'Flux/Flux-4.2-Art.json', 'Flux/Flux-4.2-Typing.json'):
                target.write_bytes(browser.read(target.name))
            elif name == 'Flux/resources/app/index.html':
                target.write_bytes(browser.read('Flux-4.2.html'))
            elif name.startswith('Flux/resources/app/'):
                target.write_bytes(app.read(name))
            else:
                source = 'electron.exe' if name == 'Flux/Flux.exe' else name.removeprefix('Flux/')
                with electron.open(source) as src, target.open('wb') as dst:
                    shutil.copyfileobj(src, dst)
        for name, (mode, modified, accessed) in layout.items():
            target = Path(work) / name
            target.chmod(int(mode, 8))
            os.utime(target, (accessed, modified))
        subprocess.run(['zip', '-q', '-3', 'portable.zip', '-@'], check=True, cwd=work,
                       input='\n'.join(layout) + '\n', text=True, env={**os.environ, 'TZ': 'UTC'})
        normalize_owner(Path(work) / 'portable.zip')
        shutil.move(Path(work) / 'portable.zip', windows)
    subprocess.run(['sha256sum', '-c', 'Flux-4.2-SHA256SUMS.txt'], cwd=destination, check=True)


if __name__ == '__main__':
    assemble(Path(sys.argv[1]), Path(sys.argv[2]))
