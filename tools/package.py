"""Makes the playable game folder with the exe.

    python tools/package.py            -> game/ for Windows (downloads Electron once, ~110 MB)
    python tools/package.py --linux    -> game/ for Linux (used for testing)

Keeps game/art/ (downloaded and baked card art) if it's already there.
Run it once; after that, `python build.py` is enough to update the game.
Needs only the Python standard library.
"""
import os, shutil, stat, sys, urllib.request, zipfile

ELECTRON = '45.8.2'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = os.path.join(ROOT, 'game')
CACHE = os.path.join(ROOT, 'tools', '.cache')
NAME = 'Foundations Card Club'

def main():
    plat = 'linux-x64' if '--linux' in sys.argv else 'win32-x64'
    zname = f'electron-v{ELECTRON}-{plat}.zip'
    zpath = os.path.join(CACHE, zname)
    if not os.path.exists(zpath):
        os.makedirs(CACHE, exist_ok=True)
        url = f'https://github.com/electron/electron/releases/download/v{ELECTRON}/{zname}'
        print('downloading', url)
        urllib.request.urlretrieve(url, zpath + '.part')
        os.replace(zpath + '.part', zpath)
    # keep the art folder, replace everything else
    keep = os.path.join(ROOT, '.art_keep')
    if os.path.isdir(os.path.join(GAME, 'art')): shutil.move(os.path.join(GAME, 'art'), keep)
    if os.path.isdir(GAME): shutil.rmtree(GAME)
    os.makedirs(GAME)
    with zipfile.ZipFile(zpath) as z:
        z.extractall(GAME)
        for info in z.infolist():  # zipfile drops the executable bit on Linux
            if (info.external_attr >> 16) & 0o111:
                p = os.path.join(GAME, info.filename); os.chmod(p, os.stat(p).st_mode | stat.S_IEXEC)
    if plat.startswith('win'):
        os.replace(os.path.join(GAME, 'electron.exe'), os.path.join(GAME, NAME + '.exe'))
    else:
        os.replace(os.path.join(GAME, 'electron'), os.path.join(GAME, NAME.replace(' ', '-').lower()))
    default_app = os.path.join(GAME, 'resources', 'default_app.asar')
    if os.path.exists(default_app): os.remove(default_app)
    if os.path.isdir(keep): shutil.move(keep, os.path.join(GAME, 'art'))
    os.makedirs(os.path.join(GAME, 'art', 'src'), exist_ok=True)
    sys.path.insert(0, ROOT)
    import build
    build.build_app(os.path.join(GAME, 'resources', 'app'))
    print('done:', GAME)

if __name__ == '__main__':
    main()
