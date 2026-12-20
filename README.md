# SA:MP World

<p align="center">
  <img src="https://raw.githubusercontent.com/derrick0930/SAMP-World/refs/heads/main/assets/logo.png?v=105" alt="SA:MP World Logo" width="256">
</p>

A modern desktop launcher for SA-MP, designed to make joining and enjoying your favorite servers simple and seamless.

The launcher supports **multiple servers**, allowing users to add, remove, and select their own SA-MP servers from a list. Information for each server is retrieved directly from the target server using a **UDP socket (`dgram`)** following the SA-MP Query Mechanism, without relying on any external API endpoint.

For the complete list of features in each version, please see the [Releases](https://github.com/derrick0930/SAMP-World/releases) page.

---

## Project Structure

```
SAMP-World/
│
├── package.json
├── package-lock.json
├── main.js
├── preload.js
├── splash.js
├── installer.nsh
├── generate-installer-graphics.ps1
├── LICENSE
├── README.md
├── assets/
│   ├── icon.ico
│   ├── logo.png
│   ├── loadscreen.png
│   ├── installerHeader.bmp
│   ├── installerSidebar.bmp
│   └── uninstallerSidebar.bmp
├── bin/
│   ├── samp_launcher.exe
│   ├── client/
│   │   └── saworld-client.dll
│   ├── settings/
│   │   ├── saworld-loader.exe
│   │   └── saworld-settings.dll
│   ├── shared/
│   └── versions/
│       ├── 037-R1/
│       ├── 037-R2/
│       ├── 037-R3/
│       ├── 037-R3-1/
│       ├── 037-R4/
│       ├── 037-R5/
│       └── 03DL/
├── plugin/
│   ├── main.cpp
│   ├── loader.cpp
│   ├── config.h
│   ├── log.h
│   ├── build.sh
│   ├── MinHook-LICENSE.txt
│   ├── imgui/
│   ├── include/
│   └── src/
└── renderer/
    ├── index.html
    ├── style.css
    └── app.js
```

When running, the launcher automatically creates several configuration and log files in Electron's `userData` folder (on Windows, usually `%APPDATA%\SA:MP World\`):

- `config.json` — stores launcher settings.
- `servers.json` — stores the list of SA-MP servers added by the user.
- `SAMP-World.txt` — application log file.

---

## Requirements

- Node.js 18 LTS or newer
- npm (included with the Node.js installation)
- Build host for the Windows target: **Debian Linux** (using Wine for the NSIS packaging process)
- Discord Desktop running in the background (for the Discord Rich Presence feature)
- A network that allows outgoing **UDP** (used for server information queries) and outgoing **HTTPS** (used for update checks)
- Some features (writing the nickname to the Windows Registry, detecting the `gta_sa.exe` process for Discord Rich Presence, DLL injection) are only active on the **Windows** platform; on other platforms these features are skipped automatically without errors

---

## Install Dependencies

Go to the project folder, then run:

```
npm install
```

This downloads `electron`, `electron-builder`, and `@xhayper/discord-rpc` as defined in `package.json`. Server information queries use Node.js's built-in `dgram` module, so no additional dependencies are required for this feature.

---

## Run the Launcher (Development Mode)

```
npm start
```

This opens a 900x550 Electron window with the launcher interface.

---

## Build for Windows (SA:MP-World-Setup.exe and SA:MP-World-Portable.exe)

```
npm run dist
```

This produces both the NSIS installer (`SA:MP-World-Setup.exe`) and the portable version (`SA:MP-World-Portable.exe`) in a single build, because the `win` target in `electron-builder` is configured with two targets: `nsis` and `portable`.

Build output is placed in the folder:

```
dist/
```

After the build finishes, the `dist/` folder contains:

```
dist/SA:MP-World-Setup.exe
dist/SA:MP-World-Portable.exe
```

---

## Build Guide on Debian Linux (Complete)

Below are the complete steps for building the Windows x64 application on **Debian Linux** using **Electron Builder**.

### 1. Update the System

```
sudo apt update
sudo apt upgrade -y
```

### 2. Install Node.js and npm

The Node.js version shipped with Debian is usually outdated, so using the NodeSource repository is recommended:

```
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

Check the installed versions:

```
node -v
npm -v
```

### 3. Install Build Essential (required by some native dependencies)

```
sudo apt install -y build-essential
```

### 4. Install Wine (required by Electron Builder to build the Windows target from Linux)

Enable the 32-bit architecture first:

```
sudo dpkg --add-architecture i386
sudo apt update
```

Install Wine:

```
sudo apt install -y wine wine32 wine64
```

Verify the Wine installation:

```
wine --version
```

### 5. Install Additional Dependencies (mono and libgnutls, optional but recommended for a smooth NSIS process)

```
sudo apt install -y mono-complete
sudo apt install -y libgnutls30
```

### 6. Enter the Project Folder

```
cd SAMP-World
```

### 7. Install Project Dependencies (Electron and Electron Builder)

```
npm install
```

### 8. Run the Windows x64 Build

```
npm run dist
```

Electron Builder will automatically:

- Bundle the application using Electron for the Windows x64 platform.
- Create the NSIS installer (`SA:MP-World-Setup.exe`).
- Create the portable version (`SA:MP-World-Portable.exe`).
- Use Wine for signing/packaging the `.exe` resources in the Linux environment.

### 9. Get the Build Output

After the build completes, the output files can be found at:

```
dist/SA:MP-World-Setup.exe
dist/SA:MP-World-Portable.exe
```

These files are ready to be distributed and run on Windows x64.

---

## Important Notes

- The `samp.exe`/`samp.dll` files are **not included** in this project because they are official files from the GTA: San Andreas Multiplayer (SA-MP) game client and are not part of the launcher's source code.
- Server information is retrieved directly via UDP query (`dgram`) to each server, **not** through an external API endpoint.
- All communication between the main and renderer processes uses IPC (`ipcMain.handle` / `ipcRenderer.invoke`), securely bridged through `preload.js` using `contextBridge`.
- The launcher window has a fixed size of **900x550**, is not resizable, and cannot be set to fullscreen.
- Discord Rich Presence, registry nickname writing, game process monitoring, and update checking are optional and non-blocking. They will not stop the launcher from running if unavailable (for example on non-Windows platforms, when Discord is not running, or when there is no internet connection).

---

## Technologies Used

- [Electron](https://www.electronjs.org/) — framework for building cross-platform desktop applications with JavaScript.
- [Electron Builder](https://www.electron.build/) — tool for packaging and building Electron application installers.
- [@xhayper/discord-rpc](https://www.npmjs.com/package/@xhayper/discord-rpc) — library for Discord Rich Presence integration.
- `dgram` (Node.js built-in module) — for querying SA-MP server information over UDP.
- HTML5, CSS3, and Vanilla JavaScript (ES6+) — no additional frontend frameworks.

---

## License

MIT License — free to use and modify.
