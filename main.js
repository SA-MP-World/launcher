const { app, BrowserWindow, screen, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn, exec } = require("child_process");
const https = require("https");
const http = require("http");
const crypto = require("crypto");
const { Client: DiscordRpcClient } = require("@xhayper/discord-rpc");
const { createExtractorFromFile } = require("node-unrar-js");
const AdmZip = require("adm-zip");
const { nativeImage } = require("electron");
const { applySplash } = require("./splash");

const CLEO_DOWNLOAD_URL = "https://raw.githubusercontent.com/derrick0930/mods-saworld/refs/heads/main/cleo.rar";
const CLEO_FOLDER_NAME = "CLEO";
const CLEO_ASI_NAME = "cleo.asi";
const CLEO_DOWNLOAD_MAX_REDIRECTS = 5;

const MOD_ZIP_DEFINITIONS = {
  codsmp: {
    url: "https://raw.githubusercontent.com/derrick0930/mods-saworld/refs/heads/main/codsmp.zip",
    checkFileName: "codsmp.asi",
    label: "COD SMP"
  },
  modloader: {
    url: "https://raw.githubusercontent.com/derrick0930/mods-saworld/refs/heads/main/modloader.zip",
    checkFileName: "modloader.asi",
    label: "ModLoader"
  }
};

const REPAIR_COMPONENT_DEFINITIONS = [
  {
    id: "samp_launcher",
    label: "samp_launcher.exe",
    url: "https://raw.githubusercontent.com/SA-MP-World/launcher/refs/heads/main/bin/samp_launcher.exe",
    getDestPath: function () {
      const base = app.isPackaged ? process.resourcesPath : __dirname;
      return path.join(base, "bin", "samp_launcher.exe");
    }
  },
  {
    id: "saworld_client",
    label: "saworld-client.dll",
    url: "https://raw.githubusercontent.com/SA-MP-World/launcher/refs/heads/main/bin/client/saworld-client.dll",
    getDestPath: function () {
      const base = app.isPackaged ? process.resourcesPath : __dirname;
      return path.join(base, "bin", "client", "saworld-client.dll");
    }
  },
  {
    id: "file_detect",
    label: "FileDetect.asi",
    url: "https://raw.githubusercontent.com/SA-MP-World/launcher/refs/heads/main/bin/AC/FileDetect.asi",
    getDestPath: function () {
      const base = app.isPackaged ? process.resourcesPath : __dirname;
      return path.join(base, "bin", "AC", "FileDetect.asi");
    }
  }
];

app.setName("SAMP World");

let mainWindow = null;

const LOG_FILE_NAME = "SAMP-World.txt";
const MAX_LOG_SIZE_BYTES = 2 * 1024 * 1024;

function getLogPath() {
  try {
    const config = readConfig();
    if (config.gtaSaDirectory && fs.existsSync(config.gtaSaDirectory)) {
      return path.join(config.gtaSaDirectory, LOG_FILE_NAME);
    }
  } catch (err) { }
  return path.join(app.getPath("userData"), LOG_FILE_NAME);
}

function writeLog(level, message) {
  try {
    const logPath = getLogPath();
    if (fs.existsSync(logPath)) {
      const stats = fs.statSync(logPath);
      if (stats.size > MAX_LOG_SIZE_BYTES) {
        fs.writeFileSync(logPath, "", "utf8");
      }
    } else {
      fs.mkdirSync(path.dirname(logPath), { recursive: true });
    }
    const timestamp = new Date().toISOString();
    const line = "[" + timestamp + "] [" + level + "] " + message + "\n";
    fs.appendFileSync(logPath, line, "utf8");
  } catch (err) {
    console.error("Gagal menulis log ke " + LOG_FILE_NAME + ":", err.message);
  }
  if (level === "ERROR") {
    console.error(message);
  } else {
    console.log(message);
  }
}

const SERVERS_PATH = path.join(app.getPath("userData"), "servers.json");

function readServers() {
  try {
    if (fs.existsSync(SERVERS_PATH)) {
      const raw = fs.readFileSync(SERVERS_PATH, "utf8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item) => item && typeof item.host === "string" && typeof item.port === "number"
        );
      }
    }
  } catch (err) {
    console.error("Gagal membaca servers.json:", err.message);
  }
  return [];
}

function writeServers(servers) {
  try {
    fs.mkdirSync(path.dirname(SERVERS_PATH), { recursive: true });
    fs.writeFileSync(SERVERS_PATH, JSON.stringify(servers, null, 2), "utf8");
    return true;
  } catch (err) {
    writeLog("ERROR", "Gagal menyimpan servers.json: " + err.message);
    return false;
  }
}
const dgram = require("dgram");

function decodeSampString(buffer) {
  return buffer.toString("latin1");
}

function sendSampQuery(host, port, opcode, timeoutMs) {
  return new Promise((resolve) => {
    const socket = dgram.createSocket("udp4");
    const hostParts = host.split(".");
    const packet = Buffer.alloc(11);

    packet.write("SAMP", 0, "ascii");
    for (let i = 0; i < 4; i++) {
      packet[4 + i] = parseInt(hostParts[i], 10) || 0;
    }
    packet[8] = port & 0xff;
    packet[9] = (port >> 8) & 0xff;
    packet[10] = opcode.charCodeAt(0);

    const sentAt = Date.now();
    let settled = false;

    function finish(result) {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      try {
        socket.close();
      } catch (err) { }
      resolve(result);
    }

    const timer = setTimeout(() => finish(null), timeoutMs || 1500);

    socket.on("message", (message) => {
      const ping = Date.now() - sentAt;

      if (message.length < 11) {
        finish(null);
        return;
      }

      finish({ body: message.slice(11), ping: ping });
    });

    socket.on("error", () => finish(null));

    try {
      socket.send(packet, 0, packet.length, port, host, (err) => {
        if (err) {
          finish(null);
        }
      });
    } catch (err) {
      finish(null);
    }
  });
}

async function queryServerInfo(host, port) {
  const result = await sendSampQuery(host, port, "i");
  if (!result) {
    return null;
  }

  try {
    const body = result.body;
    let offset = 0;

    const passworded = body.readUInt8(offset);
    offset += 1;

    const online = body.readUInt16LE(offset);
    offset += 2;

    const maxplayers = body.readUInt16LE(offset);
    offset += 2;

    let strlen = body.readUInt32LE(offset);
    offset += 4;
    const hostname = decodeSampString(body.slice(offset, offset + strlen));
    offset += strlen;

    strlen = body.readUInt32LE(offset);
    offset += 4;
    const gamemode = decodeSampString(body.slice(offset, offset + strlen));
    offset += strlen;

    strlen = body.readUInt32LE(offset);
    offset += 4;
    const language = decodeSampString(body.slice(offset, offset + strlen));
    offset += strlen;

    return {
      hostname: hostname,
      gamemode: gamemode,
      language: language,
      passworded: passworded === 1,
      maxplayers: maxplayers,
      online: online,
      ping: result.ping
    };
  } catch (err) {
    return null;
  }
}

async function queryServerRules(host, port) {
  const result = await sendSampQuery(host, port, "r");
  if (!result) {
    return null;
  }

  try {
    const body = result.body;
    let offset = 0;

    let ruleCount = body.readUInt16LE(offset);
    offset += 2;

    const rules = {};

    while (ruleCount > 0) {
      let strlen = body.readUInt8(offset);
      offset += 1;
      const property = decodeSampString(body.slice(offset, offset + strlen));
      offset += strlen;

      strlen = body.readUInt8(offset);
      offset += 1;
      const value = decodeSampString(body.slice(offset, offset + strlen));
      offset += strlen;

      rules[property] = value;
      ruleCount -= 1;
    }

    return rules;
  } catch (err) {
    return null;
  }
}

const PLAYER_QUERY_TIMEOUT_MS = 3000;

async function queryServerPlayersDetailed(host, port) {
  const result = await sendSampQuery(host, port, "d", PLAYER_QUERY_TIMEOUT_MS);
  if (!result) {
    return null;
  }

  const body = result.body;
  if (body.length < 2) {
    return [];
  }

  const playerCount = body.readUInt16LE(0);
  let offset = 2;

  const players = [];
  for (let i = 0; i < playerCount; i++) {
    if (offset + 2 > body.length) {
      break;
    }

    offset += 1;

    const nameLen = body.readUInt8(offset);
    offset += 1;

    if (offset + nameLen + 8 > body.length) {
      break;
    }

    const name = decodeSampString(body.slice(offset, offset + nameLen));
    offset += nameLen;

    const score = body.readInt32LE(offset);
    offset += 4;

    const ping = body.readInt32LE(offset);
    offset += 4;

    players.push({ name: name, score: score, ping: ping });
  }

  return players;
}

async function queryServerPlayersShort(host, port) {
  const result = await sendSampQuery(host, port, "c", PLAYER_QUERY_TIMEOUT_MS);
  if (!result) {
    return null;
  }

  const body = result.body;
  if (body.length < 2) {
    return [];
  }

  const playerCount = body.readUInt16LE(0);
  let offset = 2;

  const players = [];
  for (let i = 0; i < playerCount; i++) {
    if (offset + 1 > body.length) {
      break;
    }

    const nameLen = body.readUInt8(offset);
    offset += 1;

    if (offset + nameLen + 4 > body.length) {
      break;
    }

    const name = decodeSampString(body.slice(offset, offset + nameLen));
    offset += nameLen;

    const score = body.readInt32LE(offset);
    offset += 4;

    players.push({ name: name, score: score, ping: null });
  }

  return players;
}

async function fetchServerPlayers(host, port) {
  const [detailed, short] = await Promise.all([
    queryServerPlayersDetailed(host, port),
    queryServerPlayersShort(host, port)
  ]);

  const detailedCount = Array.isArray(detailed) ? detailed.length : -1;
  const shortCount = Array.isArray(short) ? short.length : -1;

  if (detailedCount < 0 && shortCount < 0) {
    return { connected: false, players: [] };
  }

  if (detailedCount >= shortCount) {
    return { connected: true, players: detailed, detailed: true };
  }

  return { connected: true, players: short, detailed: false };
}

// Logo & banner server open.mp (query opcode "o").
// Server SA-MP biasa tidak membalas opcode ini, jadi hasilnya null.
const ARTWORK_CACHE_MS = 5 * 60 * 1000;
const ARTWORK_RETRY_MS = 60 * 1000;
const MAX_ARTWORK_URL_LENGTH = 160;
const artworkCache = new Map();

function parseExtraInfo(body) {
  let offset = 0;
  function readString(maxLength) {
    if (offset + 4 > body.length) return null;
    const length = body.readUInt32LE(offset);
    offset += 4;
    if (length > maxLength || offset + length > body.length) return null;
    const value = body.toString("utf8", offset, offset + length);
    offset += length;
    return value;
  }

  const discord = readString(50);
  const bannerLight = discord === null ? null : readString(MAX_ARTWORK_URL_LENGTH);
  const bannerDark = bannerLight === null ? null : readString(MAX_ARTWORK_URL_LENGTH);
  if (bannerDark === null) return null;
  // Logo baru ada di server open.mp yang lebih baru.
  const logo = readString(MAX_ARTWORK_URL_LENGTH) || "";

  const clean = (url) => (/^https?:\/\/\S+$/i.test(url.trim()) ? url.trim() : "");
  return { logo: clean(logo), bannerLight: clean(bannerLight), bannerDark: clean(bannerDark) };
}

async function fetchServerArtwork(host, port) {
  const key = host + ":" + port;
  const cached = artworkCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const result = await sendSampQuery(host, port, "o");
  const data = result ? parseExtraInfo(result.body) : null;
  artworkCache.set(key, {
    data: data,
    expiresAt: Date.now() + (data ? ARTWORK_CACHE_MS : ARTWORK_RETRY_MS)
  });
  return data;
}

const KNOWN_RULE_KEYS = ["mapname", "version", "weburl", "weather", "worldtime", "lagcomp"];

function extractCustomRules(rules) {
  const customRules = {};
  if (!rules || typeof rules !== "object") {
    return customRules;
  }
  for (const key of Object.keys(rules)) {
    if (KNOWN_RULE_KEYS.indexOf(key) === -1) {
      customRules[key] = rules[key];
    }
  }
  return customRules;
}

async function fetchServerStatus(host, port) {
  const info = await queryServerInfo(host, port);

  if (!info) {
    return { connected: false };
  }

  const rules = await queryServerRules(host, port);

  return {
    connected: true,
    serverName: info.hostname || "",
    gamemode: info.gamemode || "",
    language: info.language || "",
    mapname: rules && typeof rules.mapname === "string" ? rules.mapname : "",
    version: rules && typeof rules.version === "string" ? rules.version : "",
    weburl: rules && typeof rules.weburl === "string" ? rules.weburl : "",
    weather: rules && typeof rules.weather === "string" ? rules.weather : "",
    worldtime: rules && typeof rules.worldtime === "string" ? rules.worldtime : "",
    lagcomp: rules && typeof rules.lagcomp === "string" ? rules.lagcomp : "",
    customRules: extractCustomRules(rules),
    online: info.online,
    max: info.maxplayers,
    ping: info.ping,
    passworded: !!info.passworded
  };
}

const DISCORD_CLIENT_ID = "1522511223940186253";
const DISCORD_SERVER_URL = "https://discord.gg/b5wrXeehTm";
const DISCORD_DOWNLOAD_URL = "https://github.com/SA-MP-World/launcher/releases";
// Gambar kecil presence. Gambar besar = logo server (hanya server open.mp yang punya); tanpa logo server, tanpa ikon.
const DISCORD_LOGO_SMALL = "https://i.imgur.com/MgfTZiJ.png";
const DISCORD_ID_PATTERN = /^\d{15,25}$/;

const UPDATE_CHECK_REPO_OWNER = "SA-MP-World";
const UPDATE_CHECK_REPO_NAME = "launcher";
const UPDATE_CHECK_API_URL =
  "https://api.github.com/repos/" + UPDATE_CHECK_REPO_OWNER + "/" + UPDATE_CHECK_REPO_NAME + "/releases/latest";
const UPDATE_CHECK_RELEASES_PAGE_URL =
  "https://github.com/" + UPDATE_CHECK_REPO_OWNER + "/" + UPDATE_CHECK_REPO_NAME + "/releases";
const UPDATE_CHECK_TIMEOUT_MS = 8000;

function fetchLatestGithubRelease() {
  return new Promise((resolve, reject) => {
    const req = https.get(
      UPDATE_CHECK_API_URL,
      {
        headers: {
          "User-Agent": "SAMP-World-Launcher",
          Accept: "application/vnd.github+json"
        },
        timeout: UPDATE_CHECK_TIMEOUT_MS
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error("GitHub API status " + res.statusCode));
          return;
        }

        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("Timeout saat menghubungi GitHub API"));
    });
    req.on("error", (err) => reject(err));
  });
}

function isNewerVersion(latestVersion, currentVersion) {
  const clean = (v) => String(v || "").replace(/^v/i, "").split("-")[0];
  const latestParts = clean(latestVersion).split(".").map((n) => parseInt(n, 10) || 0);
  const currentParts = clean(currentVersion).split(".").map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(latestParts.length, currentParts.length);

  for (let i = 0; i < maxLen; i++) {
    const l = latestParts[i] || 0;
    const c = currentParts[i] || 0;
    if (l > c) return true;
    if (l < c) return false;
  }
  return false;
}

async function checkForUpdatesAndNotify() {
  try {
    const release = await fetchLatestGithubRelease();
    const latestTag = release && release.tag_name;
    const currentVersion = app.getVersion();

    if (!latestTag) {
      writeLog("WARN", "Update check: response GitHub tidak punya tag_name.");
      return;
    }

    writeLog("INFO", "Update check: versi terpasang " + currentVersion + ", versi terbaru di GitHub " + latestTag);

    if (!isNewerVersion(latestTag, currentVersion)) {
      return;
    }

    const releaseUrl = (release.html_url) || UPDATE_CHECK_RELEASES_PAGE_URL;
    const releaseNotes = release.body ? String(release.body).slice(0, 500) : "";

    writeLog("INFO", "Update tersedia: " + latestTag + " (versi terpasang " + currentVersion + ")");

    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("update-available", {
        latestVersion: latestTag,
        currentVersion: currentVersion,
        releaseUrl: releaseUrl,
        releaseNotes: releaseNotes
      });
    }
  } catch (err) {

    writeLog("WARN", "Update check gagal: " + err.message);
  }
}



const DISCORD_ACTIVITY_REFRESH_MS = 5000;
const DISCORD_JOIN_GRACE_PERIOD_MS = 45000;

let discordClient = null;
let discordReady = false;
let discordConfigured = false;
let discordLastError = "";
let activityStartTimestamp = null;
let lastActivityArgs = null; // argumen terakhir setDiscordPlayingActivity, untuk dipulihkan saat toggle ON
let discordClearedByToggle = false;
let playerMissCount = 0; // berapa kali berturut-turut pemain tidak ada di daftar server
let activityAnnounced = false;
let discordGateWarned = false;
const DISCORD_PLAYER_MISS_LIMIT = 3; // satu query UDP yang meleset tidak boleh menghapus presence
let discordRetryTimer = null;

let activeSession = null;
let activityRefreshTimer = null;
let hasSeenPlayerOnline = false;
let sessionJoinedAt = null;

function connectDiscordClient(clientId) {
  if (discordClient) {
    try {
      discordClient.destroy();
    } catch (err) { }
  }

  discordClient = new DiscordRpcClient({
    clientId: clientId,
    transport: "ipc"
  });

  discordClient.on("ready", () => {
    discordReady = true;
    discordLastError = "";
    writeLog("INFO", "Discord Rich Presence terhubung.");
  });

  discordClient.on("disconnected", () => {
    discordReady = false;
    writeLog("WARN", "Discord Rich Presence terputus.");
  });

  discordClient.login().catch((err) => {
    discordReady = false;
    discordLastError = err.message;
    writeLog("WARN", "Discord Rich Presence belum terhubung (Discord mungkin belum dibuka): " + err.message);
  });
}

function initDiscordRpc() {
  const trimmedId = (DISCORD_CLIENT_ID || "").trim();
  discordConfigured = DISCORD_ID_PATTERN.test(trimmedId);

  if (!discordConfigured) {
    discordLastError =
      'DISCORD_CLIENT_ID tidak valid. Nilai saat ini: "' +
      trimmedId +
      '". Client ID Discord harus berupa angka 15-25 digit.';
    writeLog("WARN", "Discord Rich Presence dilewati: " + discordLastError);
    return;
  }

  connectDiscordClient(trimmedId);

  if (discordRetryTimer) {
    clearInterval(discordRetryTimer);
  }

  discordRetryTimer = setInterval(() => {
    if (!discordReady && discordConfigured) {
      connectDiscordClient(trimmedId);
    }
  }, 20000);
}

// Logo server open.mp untuk presence. Mengembalikan string URL, "" (server tidak punya logo / bukan open.mp),
// atau undefined (belum diketahui; kueri dijalankan di latar belakang lalu presence diperbarui).
// Data kedaluwarsa tetap dipakai selagi diperbarui agar gambar tidak berkedip.
let artworkRefreshKey = "";
function getServerLogoForPresence(host, port) {
  const key = host + ":" + port;
  const entry = artworkCache.get(key);
  if (!entry || Date.now() >= entry.expiresAt) {
    if (artworkRefreshKey !== key) {
      artworkRefreshKey = key;
      fetchServerArtwork(host, port).catch(() => null).then(() => {
        artworkRefreshKey = "";
        if (lastActivityArgs && lastActivityArgs[0] === host && lastActivityArgs[1] === port) {
          setDiscordPlayingActivity(...lastActivityArgs);
        }
      });
    }
  }
  if (!entry) return undefined;
  const logo = entry.data && typeof entry.data.logo === "string" ? entry.data.logo : "";
  try {
    const parsed = new URL(logo);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname ? logo : "";
  } catch (err) {
    return "";
  }
}

function setDiscordPlayingActivity(host, port, serverName, onlinePlayers, maxPlayers) {
  lastActivityArgs = [host, port, serverName, onlinePlayers, maxPlayers];
  if (!discordReady || !discordClient || !discordClient.user) {
    if (!discordGateWarned) {
      discordGateWarned = true;
      writeLog("WARN", "Discord Rich Presence belum bisa diatur: launcher belum terhubung ke aplikasi Discord (pastikan Discord desktop berjalan).");
    }
    return;
  }
  if (!readConfig().discordRpcEnabled) {
    return;
  }

  if (!activityStartTimestamp) {
    activityStartTimestamp = Date.now();
  }

  const safeServerName = serverName || host + ":" + port;
  const safeOnline = typeof onlinePlayers === "number" && !isNaN(onlinePlayers) ? onlinePlayers : 0;
  const safeMax = typeof maxPlayers === "number" && !isNaN(maxPlayers) ? maxPlayers : 0;

  const activityPayload = {
    details: safeServerName,
    state: host + ":" + port,
    startTimestamp: activityStartTimestamp,
    instance: false
  };

  // Gambar besar: logo server dari open.mp. Server SA-MP biasa tidak punya, jadi tanpa gambar sama sekali.
  // Gambar kecil hanya tampil di Discord bersama gambar besar, jadi hanya dikirim saat logo server ada.
  const serverLogo = getServerLogoForPresence(host, port);
  const smallLogo = (DISCORD_LOGO_SMALL || "").trim();
  if (serverLogo) {
    activityPayload.largeImageKey = serverLogo;
    activityPayload.largeImageText = safeServerName.length >= 2 ? safeServerName.slice(0, 128) : "Server";
    if (smallLogo.indexOf("https://") === 0) {
      activityPayload.smallImageKey = smallLogo;
      activityPayload.smallImageText = ("SA:MP World - " + safeOnline + "/" + safeMax + " Players").slice(0, 128);
    }
  }

  const buttons = [];
  const trimmedServerUrl = (DISCORD_SERVER_URL || "").trim();
  const trimmedDownloadUrl = (DISCORD_DOWNLOAD_URL || "").trim();

  if (trimmedServerUrl.indexOf("https://") === 0) {
    buttons.push({ label: "Join Server", url: trimmedServerUrl });
  }
  if (trimmedDownloadUrl.indexOf("https://") === 0) {
    buttons.push({ label: "Download Launcher", url: trimmedDownloadUrl });
  }
  if (buttons.length > 0) {
    activityPayload.buttons = buttons;
  }

  discordClient.user.setActivity(activityPayload).then(() => {
    if (!activityAnnounced) {
      activityAnnounced = true;
      writeLog("INFO", "Discord Rich Presence diatur: " + safeServerName + " (" + host + ":" + port + ")");
    }
  }).catch((err) => {
    writeLog("ERROR", "Gagal mengatur Discord activity: " + err.message);
  });
}

function startDiscordActivityAutoRefresh() {
  if (activityRefreshTimer) {
    clearInterval(activityRefreshTimer);
  }

  activityRefreshTimer = setInterval(async () => {
    // Pengaturan bisa diubah dari menu pause di dalam game.
    if (!readConfig().discordRpcEnabled) {
      if (!discordClearedByToggle && discordReady && discordClient && discordClient.user) {
        discordClearedByToggle = true; // hapus sekali saja agar tidak menambah batas laju Discord
        writeLog("INFO", "Discord Rich Presence dimatikan dari game: status dihapus.");
        discordClient.user.clearActivity().catch((err) => writeLog("ERROR", "Gagal menghapus Discord activity: " + err.message));
      }
    } else if (discordClearedByToggle) {
      discordClearedByToggle = false;
      writeLog("INFO", "Discord Rich Presence diaktifkan lagi dari game: " + (lastActivityArgs ? "status dikirim ulang." : "belum ada data status untuk dikirim."));
      if (lastActivityArgs) setDiscordPlayingActivity(...lastActivityArgs); // langsung, tanpa menunggu query server
    }

    if (!activeSession) {
      clearInterval(activityRefreshTimer);
      activityRefreshTimer = null;
      return;
    }

    const session = activeSession; // sesi bisa di-null-kan saat menunggu jaringan
    const status = await fetchServerStatus(session.host, session.port);
    if (activeSession !== session) return;
    if (status) {
      setDiscordPlayingActivity(session.host, session.port, status.serverName, status.online, status.max);
    }

    if (!session.playerName) {
      return;
    }

    const playersResult = await fetchServerPlayers(session.host, session.port);
    if (activeSession !== session) return;
    if (!playersResult || !playersResult.connected) {
      return;
    }

    const normalizedPlayerName = session.playerName.toLowerCase();
    const isPlayerListed =
      Array.isArray(playersResult.players) &&
      playersResult.players.some(
        (player) => typeof player.name === "string" && player.name.toLowerCase() === normalizedPlayerName
      );

    if (isPlayerListed) {
      if (!hasSeenPlayerOnline) {
        writeJoinedFlag(); // beri tahu DLL game: pemain sudah masuk server, overlay splash boleh ditutup
      }
      hasSeenPlayerOnline = true;
      playerMissCount = 0;
      return;
    }

    if (hasSeenPlayerOnline) {
      // Daftar pemain bisa kosong/tidak lengkap (mis. server dengan >100 pemain). Itu bukan tanda pemain keluar.
      const onlineCount = status && typeof status.online === "number" ? status.online : -1;
      if (onlineCount < 0 || playersResult.players.length < onlineCount - 1) {
        return;
      }
      playerMissCount++;
      if (playerMissCount < DISCORD_PLAYER_MISS_LIMIT) {
        return; // mungkin hanya query yang meleset
      }
      writeLog("INFO", session.playerName + " sudah tidak terdaftar di server, menghapus Discord Rich Presence.");
      clearDiscordActivity();
      return;
    }

    if (sessionJoinedAt && Date.now() - sessionJoinedAt >= DISCORD_JOIN_GRACE_PERIOD_MS) {
      writeLog("INFO", session.playerName + " tidak pernah terdeteksi masuk ke server, menghapus Discord Rich Presence.");
      clearDiscordActivity();
    }
  }, DISCORD_ACTIVITY_REFRESH_MS);
}

function stopDiscordActivityAutoRefresh() {
  if (activityRefreshTimer) {
    clearInterval(activityRefreshTimer);
    activityRefreshTimer = null;
  }
}

function clearDiscordActivity() {
  playerMissCount = 0;
  activityAnnounced = false;
  lastActivityArgs = null;
  discordClearedByToggle = false;
  activityStartTimestamp = null;
  activeSession = null;
  hasSeenPlayerOnline = false;
  sessionJoinedAt = null;
  stopDiscordActivityAutoRefresh();

  if (!discordReady || !discordClient || !discordClient.user) {
    return;
  }

  discordClient.user.clearActivity().catch((err) => {
    writeLog("ERROR", "Gagal menghapus Discord activity: " + err.message);
  });
}

const GTA_PROCESS_NAME = "gta_sa.exe";
const GTA_MONITOR_GRACE_PERIOD_MS = 3000;
const GTA_MONITOR_POLL_INTERVAL_MS = 2000;
const GTA_MONITOR_MISS_LIMIT = 3; // beberapa hasil "tidak ada" berturut-turut sebelum game dianggap tutup

function isGtaProcessRunning(callback) {
  if (process.platform !== "win32") {
    callback(true);
    return;
  }

  exec('tasklist /FI "IMAGENAME eq ' + GTA_PROCESS_NAME + '" /NH', (err, stdout) => {
    if (err) {
      console.error("Gagal menjalankan tasklist untuk cek proses game:", err.message);
      callback(false, true); // gagal memeriksa: status tidak diketahui
      return;
    }
    const output = (stdout || "").toLowerCase();
    callback(output.indexOf(GTA_PROCESS_NAME) !== -1);
  });
}

function monitorGtaProcessForDiscord() {
  console.log("Mulai memantau proses " + GTA_PROCESS_NAME + " untuk Discord Rich Presence.");

  setTimeout(() => {
    let hasSeenGtaProcess = false;
    let missCount = 0;

    const pollTimer = setInterval(() => {
      if (!activeSession) {
        clearInterval(pollTimer);
        return;
      }

      isGtaProcessRunning((isRunning, checkFailed) => {
        if (checkFailed) {
          return; // jangan menyimpulkan game tutup dari pemeriksaan yang gagal
        }
        if (isRunning) {
          missCount = 0;
          if (!hasSeenGtaProcess) {
            console.log(GTA_PROCESS_NAME + " terdeteksi berjalan.");
          }
          hasSeenGtaProcess = true;
          return;
        }

        if (hasSeenGtaProcess) {
          missCount++;
          if (missCount < GTA_MONITOR_MISS_LIMIT) {
            return; // satu hasil kosong bisa saja salah baca
          }
          console.log(GTA_PROCESS_NAME + " sudah tidak berjalan, menghapus Discord Rich Presence.");
          dumpSettingsLog("game ditutup");
          clearInterval(pollTimer);
          clearDiscordActivity();
          if (mainWindow && !mainWindow.isDestroyed()) {
            if (mainWindow.isMinimized()) {
              mainWindow.restore();
            }
            mainWindow.show();
            mainWindow.focus();
            setTimeout(enforceWindowResolution, 300);
            setTimeout(enforceWindowResolution, 1000);
          }
        }
      });
    }, GTA_MONITOR_POLL_INTERVAL_MS);
  }, GTA_MONITOR_GRACE_PERIOD_MS);
}

const CONFIG_PATH = path.join(app.getPath("userData"), "config.json");

const SESSION_START_URL = "https://samp.derrick.web.id/api/session-start";
const SESSION_HEARTBEAT_URL = "https://samp.derrick.web.id/api/session-heartbeat";
const SESSION_STOP_URL = "https://samp.derrick.web.id/api/session-stop";
const SESSION_HEARTBEAT_INTERVAL_MS = 30000;

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, "utf8");
      const parsed = JSON.parse(raw);
      return {
        gtaSaDirectory: typeof parsed.gtaSaDirectory === "string" ? parsed.gtaSaDirectory : "",
        lastUsername: typeof parsed.lastUsername === "string" ? parsed.lastUsername : "",
        serverUsernames: parsed.serverUsernames && typeof parsed.serverUsernames === "object" ? parsed.serverUsernames : {},
        theme: parsed.theme === "light" ? "light" : "dark",
        deviceId: typeof parsed.deviceId === "string" ? parsed.deviceId : "",
        discordRpcEnabled: parsed.discordRpcEnabled !== false,
        customSplashEnabled: parsed.customSplashEnabled !== false
      };
    }
  } catch (err) {
    console.error("Gagal membaca config.json:", err.message);
  }
  return { gtaSaDirectory: "", lastUsername: "", serverUsernames: {}, theme: "dark", deviceId: "", discordRpcEnabled: true, customSplashEnabled: true };
}

function getOrCreateDeviceId() {
  const config = readConfig();
  if (config.deviceId && typeof config.deviceId === "string" && config.deviceId.trim()) {
    return config.deviceId.trim();
  }
  const newDeviceId = crypto.randomBytes(3).toString("hex").toUpperCase();
  writeConfig({ deviceId: newDeviceId });
  return newDeviceId;
}

function sendSessionPostRequest(urlStr, deviceId) {
  return new Promise((resolve) => {
    try {
      const url = new URL(urlStr);
      const postData = JSON.stringify({ device_id: deviceId });
      const isHttps = url.protocol === "https:";
      const transport = isHttps ? https : http;

      const options = {
        hostname: url.hostname,
        port: url.port ? parseInt(url.port, 10) : (isHttps ? 443 : 80),
        path: url.pathname + url.search,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(postData)
        },
        timeout: 10000
      };

      const req = transport.request(options, (res) => {
        let body = "";
        res.on("data", (chunk) => { body += chunk; });
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ success: true, status: res.statusCode, body: body });
          } else {
            resolve({ success: false, status: res.statusCode, body: body });
          }
        });
      });

      req.on("error", (err) => {
        resolve({ success: false, error: err.message });
      });

      req.on("timeout", () => {
        req.destroy();
        resolve({ success: false, error: "Timeout" });
      });

      req.write(postData);
      req.end();
    } catch (err) {
      resolve({ success: false, error: err.message });
    }
  });
}

let sessionHeartbeatTimer = null;

async function sendSessionStart() {
  const deviceId = getOrCreateDeviceId();
  writeLog("INFO", "Mengirimkan session-start untuk device_id: " + deviceId);
  const result = await sendSessionPostRequest(SESSION_START_URL, deviceId);
  if (result.success) {
    writeLog("INFO", "Session-start berhasil dicatat untuk device_id: " + deviceId);
  } else {
    writeLog("WARN", "Session-start gagal: " + (result.error || ("HTTP " + result.status)));
  }
}

async function sendSessionHeartbeat() {
  const deviceId = getOrCreateDeviceId();
  const result = await sendSessionPostRequest(SESSION_HEARTBEAT_URL, deviceId);
  if (!result.success) {
    writeLog("WARN", "Session-heartbeat gagal: " + (result.error || ("HTTP " + result.status)));
  }
}

async function sendSessionStop() {
  const deviceId = getOrCreateDeviceId();
  writeLog("INFO", "Mengirimkan session-stop untuk device_id: " + deviceId);
  await sendSessionPostRequest(SESSION_STOP_URL, deviceId);
}

function initSessionTracker() {
  sendSessionStart();

  if (sessionHeartbeatTimer) {
    clearInterval(sessionHeartbeatTimer);
  }

  sessionHeartbeatTimer = setInterval(() => {
    sendSessionHeartbeat();
  }, SESSION_HEARTBEAT_INTERVAL_MS);
}

function stopSessionTracker() {
  if (sessionHeartbeatTimer) {
    clearInterval(sessionHeartbeatTimer);
    sessionHeartbeatTimer = null;
  }
  sendSessionStop();
}

function writeConfig(partialConfig) {
  try {
    const currentConfig = readConfig();
    const mergedConfig = Object.assign({}, currentConfig, partialConfig);
    if (partialConfig && partialConfig.serverUsernames) {
      mergedConfig.serverUsernames = Object.assign({}, currentConfig.serverUsernames, partialConfig.serverUsernames);
    }
    fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(mergedConfig, null, 2), "utf8");
    return true;
  } catch (err) {
    writeLog("ERROR", "Gagal menyimpan config.json: " + err.message);
    return false;
  }
}

const NICKNAME_PATTERN = /^[A-Za-z0-9_\[\]]{3,20}$/;
const SAMP_VERSION_FOLDER_MAP = {
  "0.3.7-R1": "037-R1",
  "0.3.7-R2": "037-R2",
  "0.3.7-R3": "037-R3",
  "0.3.7-R3-1": "037-R3-1",
  "0.3.7-R4": "037-R4",
  "0.3.7-R5": "037-R5",
  "0.3.DL": "03DL"
};
const DEFAULT_SAMP_VERSION = "0.3.DL";

function resolveVersionDllPath(sampVersion) {
  const folder = SAMP_VERSION_FOLDER_MAP[sampVersion];
  if (!folder) {
    return null;
  }
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "bin", "versions")
    : path.join(__dirname, "bin", "versions");
  return path.join(base, folder, "samp.dll");
}

function resolveSharedFilesDir() {
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "bin", "shared")
    : path.join(__dirname, "bin", "shared");
  return base;
}

function copyMissingSharedFiles(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) {
    return;
  }
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyMissingSharedFiles(srcPath, destPath);
    } else if (!fs.existsSync(destPath)) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function ensureSharedFilesInstalled(gtaSaDirectory) {
  const sharedDir = resolveSharedFilesDir();
  try {
    copyMissingSharedFiles(sharedDir, gtaSaDirectory);
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

const CUSTOM_SHARED_ASSETS = ["mouse.png", "sampgui.png"];

function ensureCustomSharedAssetsInstalled(gtaSaDirectory) {
  const sharedDir = resolveSharedFilesDir();
  for (const fileName of CUSTOM_SHARED_ASSETS) {
    const srcPath = path.join(sharedDir, fileName);
    const destPath = path.join(gtaSaDirectory, fileName);

    if (!fs.existsSync(srcPath)) {
      return { success: false, message: fileName + " tidak ditemukan di: " + srcPath };
    }

    try {
      fs.copyFileSync(srcPath, destPath);
    } catch (err) {
      return { success: false, message: "Gagal menyalin " + fileName + ": " + err.message };
    }
  }
  return { success: true };
}

// Gambar loading screen SA:MP World ditaruh utuh (tanpa dipotong) di tengah tekstur.
// Tekstur direntangkan GTA ke seluruh layar, jadi lebarnya dikoreksi dengan rasio layar agar tidak lonjong.
function getSplashAspect() {
  const size = screen.getPrimaryDisplay().size;
  return size.width / size.height;
}

function renderSplashArt(width, height) {
  const img = nativeImage.createFromBuffer(fs.readFileSync(path.join(__dirname, "assets", "loadscreen.png"))); // fs aman untuk asar
  if (img.isEmpty()) throw new Error("assets/loadscreen.png tidak bisa dibaca");
  const imgSize = img.getSize();
  const imgAspect = imgSize.width / imgSize.height;
  const screenAspect = getSplashAspect() * height / width; // rasio layar relatif terhadap tekstur
  let fw = 1, fh = 1;
  if (screenAspect >= imgAspect) fw = imgAspect / screenAspect; else fh = screenAspect / imgAspect;
  const w = Math.max(1, Math.round(width * fw)), h = Math.max(1, Math.round(height * fh));
  const bgra = img.resize({ width: w, height: h, quality: "best" }).toBitmap();
  const out = Buffer.alloc(width * height * 3); // latar hitam
  const left = (width - w) >> 1, top = (height - h) >> 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4, d = ((top + y) * width + left + x) * 3;
      out[d] = bgra[s + 2]; out[d + 1] = bgra[s + 1]; out[d + 2] = bgra[s];
    }
  }
  return out;
}

// Kegagalan fitur tambahan tidak boleh menggagalkan launch, tapi harus terlihat oleh user.
function notifyIssue(message) {
  try {
    const { Notification } = require("electron");
    if (Notification.isSupported()) new Notification({ title: "SA-MP World", body: message }).show();
  } catch (err) {
    writeLog("WARN", "Notifikasi gagal: " + err.message);
  }
}

// Overlay splash di dalam game (digambar DLL lewat D3D9). Gambar diberikan sebagai BMP 32-bit di folder data.
function getJoinedFlagPath() {
  return path.join(app.getPath("userData"), "player-joined.flag");
}

function writeJoinedFlag() {
  try {
    fs.writeFileSync(getJoinedFlagPath(), String(Date.now()));
    writeLog("INFO", "Pemain terdeteksi masuk server; overlay splash di game boleh ditutup.");
  } catch (err) {
    writeLog("WARN", "Gagal menulis penanda masuk server: " + err.message);
  }
}

function syncSplashOverlayAssets(enabled) {
  const dir = app.getPath("userData");
  const bmpPath = path.join(dir, "splash.bmp");
  fs.rmSync(getJoinedFlagPath(), { force: true }); // sesi baru: belum masuk server
  if (!enabled) {
    fs.rmSync(bmpPath, { force: true }); // tanpa BMP, DLL tidak menggambar overlay
    return;
  }
  const pngPath = path.join(__dirname, "assets", "loadscreen.png");
  if (fs.existsSync(bmpPath) && fs.statSync(bmpPath).mtimeMs >= fs.statSync(pngPath).mtimeMs) return;
  const W = 1280, H = 720;
  const img = nativeImage.createFromBuffer(fs.readFileSync(pngPath));
  if (img.isEmpty()) throw new Error("assets/loadscreen.png tidak bisa dibaca");
  const pixels = Buffer.from(img.resize({ width: W, height: H, quality: "best" }).toBitmap()); // BGRA
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  const head = Buffer.alloc(54);
  head.write("BM", 0); head.writeUInt32LE(54 + pixels.length, 2); head.writeUInt32LE(54, 10);
  head.writeUInt32LE(40, 14); head.writeInt32LE(W, 18); head.writeInt32LE(-H, 22); // tinggi negatif: baris dari atas
  head.writeUInt16LE(1, 26); head.writeUInt16LE(32, 28);
  fs.writeFileSync(bmpPath, Buffer.concat([head, pixels]));
  writeLog("INFO", "Gambar overlay splash dibuat: " + bmpPath);
}

// Gagal memasang splash tidak boleh menggagalkan launch.
function syncSplash(gtaSaDirectory) {
  try {
    syncSplashOverlayAssets(readConfig().customSplashEnabled);
  } catch (err) {
    writeLog("WARN", "Overlay splash dilewati: " + err.message);
  }
  try {
    // Biarkan LOADSCS.txd tetap asli agar tidak bertumpuk/bergaris dengan splash bawaan SA-MP/CodsMP;
    // splash kustom digambar penuh oleh overlay D3D9 (splash.bmp) di saworld-settings.dll.
    const result = applySplash(gtaSaDirectory, false, renderSplashArt, "v3-" + getSplashAspect().toFixed(3));
    writeLog("INFO", "Splash screen: " + result);
  } catch (err) {
    writeLog("WARN", "Splash screen dilewati: " + err.message);
    notifyIssue("Loading screen kustom gagal dipasang: " + err.message);
  }
}

// Salin ekor saworld-settings.log (ditulis DLL di dalam game) ke log launcher agar mudah dilaporkan.
function dumpSettingsLog(reason) {
  const candidates = [path.join(app.getPath("userData"), "saworld-settings.log"), path.join(app.getPath("appData"), "SAMP World", "saworld-settings.log")];
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) {
    writeLog("WARN", "[settings.log] (" + reason + ") tidak ditemukan; DLL belum menulis log. Dicari di: " + candidates.join(" | "));
    return;
  }
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).slice(-40);
  writeLog("INFO", "[settings.log] (" + reason + ") " + file + "\n" + lines.join("\n"));
}

// Menu "SA-MP World Settings": DLL tetap di folder launcher, dimuat oleh saworld-loader.exe.
function startSettingsLoader(gtaSaDirectory) {
  if (process.platform !== "win32") return;
  const dir = path.join(app.isPackaged ? process.resourcesPath : __dirname, "bin", "settings");
  const loader = path.join(dir, "saworld-loader.exe");
  const dll = path.join(dir, "saworld-settings.dll");
  if (!fs.existsSync(loader) || !fs.existsSync(dll)) {
    writeLog("WARN", "Modul SA-MP World Settings tidak lengkap di: " + dir);
    notifyIssue("Menu SA-MP World Settings tidak aktif: saworld-loader.exe / saworld-settings.dll hilang (cek antivirus).");
    return;
  }
  const child = spawn(loader, [gtaSaDirectory, dll], { detached: true, stdio: "ignore", windowsHide: true, env: Object.assign({}, process.env, { SAWORLD_DATA_DIR: app.getPath("userData") }) });
  writeLog("INFO", "Loader settings dijalankan: " + loader + " | folder data: " + app.getPath("userData"));
  child.on("error", (err) => { writeLog("ERROR", "Loader settings gagal dijalankan: " + err.message); notifyIssue("Menu SA-MP World Settings gagal dimuat: " + err.message); });
  child.on("exit", (code) => {
    writeLog(code === 0 ? "INFO" : "WARN", "Loader settings selesai, kode " + code + " (detail: saworld-settings.log)");
    setTimeout(() => dumpSettingsLog("30 detik setelah loader"), 30000);
    if (code !== 0) notifyIssue("Menu SA-MP World Settings gagal dimuat (kode " + code + "). Lihat saworld-settings.log.");
  });
  child.unref();
}

function resolveClientDllPath() {
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "bin", "client")
    : path.join(__dirname, "bin", "client");
  return path.join(base, "saworld-client.dll");
}

function resolveAnticheatDir() {
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "bin", "AC")
    : path.join(__dirname, "bin", "AC");
  return base;
}

function ensureAnticheatInstalled(gtaSaDirectory) {
  const anticheatDir = resolveAnticheatDir();
  const srcPath = path.join(anticheatDir, "FileDetect.asi");
  const destPath = path.join(gtaSaDirectory, "FileDetect.asi");

  if (!fs.existsSync(srcPath)) {
    return { success: false, message: "FileDetect.asi tidak ditemukan di: " + srcPath };
  }

  try {
    fs.copyFileSync(srcPath, destPath);
    return { success: true };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

function isCleoInstalled(gtaSaDirectory) {
  try {
    const cleoFolderPath = path.join(gtaSaDirectory, CLEO_FOLDER_NAME);
    const cleoAsiPath = path.join(gtaSaDirectory, CLEO_ASI_NAME);
    const folderOk = fs.existsSync(cleoFolderPath) && fs.statSync(cleoFolderPath).isDirectory();
    const asiOk = fs.existsSync(cleoAsiPath) && fs.statSync(cleoAsiPath).isFile();
    return folderOk && asiOk;
  } catch (err) {
    return false;
  }
}

function downloadFileWithProgress(url, destPath, onProgress, redirectCount) {
  return new Promise((resolve, reject) => {
    const currentRedirectCount = redirectCount || 0;

    if (currentRedirectCount > CLEO_DOWNLOAD_MAX_REDIRECTS) {
      reject(new Error("Terlalu banyak redirect saat mendownload file"));
      return;
    }

    const request = https.get(
      url,
      { headers: { "User-Agent": "SAMP-World-Launcher" } },
      (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          downloadFileWithProgress(res.headers.location, destPath, onProgress, currentRedirectCount + 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error("Gagal mendownload file (status " + res.statusCode + ")"));
          return;
        }

        const totalBytes = parseInt(res.headers["content-length"], 10) || 0;
        let downloadedBytes = 0;

        const fileStream = fs.createWriteStream(destPath);

        res.on("data", (chunk) => {
          downloadedBytes += chunk.length;
          if (typeof onProgress === "function") {
            onProgress(downloadedBytes, totalBytes);
          }
        });

        res.pipe(fileStream);

        fileStream.on("finish", () => {
          fileStream.close(() => resolve());
        });

        fileStream.on("error", (err) => {
          reject(err);
        });

        res.on("error", (err) => {
          reject(err);
        });
      }
    );

    request.on("error", (err) => {
      reject(err);
    });
  });
}

async function extractRarFile(rarFilePath, targetDirectory) {
  const extractor = await createExtractorFromFile({
    filepath: rarFilePath,
    targetPath: targetDirectory
  });

  const extracted = extractor.extract();
  for (const file of extracted.files) {
    void file;
  }
}

function extractZipFile(zipFilePath, targetDirectory) {
  const zip = new AdmZip(zipFilePath);
  zip.extractAllTo(targetDirectory, true);
}

function isModZipInstalled(gtaSaDirectory, modId) {
  const def = MOD_ZIP_DEFINITIONS[modId];
  if (!def) {
    return false;
  }
  try {
    const filePath = path.join(gtaSaDirectory, def.checkFileName);
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  } catch (err) {
    return false;
  }
}

async function downloadAndInstallModZip(modId) {
  const def = MOD_ZIP_DEFINITIONS[modId];
  if (!def) {
    return { success: false, message: "Mod tidak dikenal: " + modId };
  }

  const config = readConfig();
  const gtaSaDirectory = config.gtaSaDirectory;

  if (!gtaSaDirectory || !fs.existsSync(gtaSaDirectory)) {
    return {
      success: false,
      message: "Directory GTA SA belum diatur. Silakan atur lewat menu Setting terlebih dahulu."
    };
  }

  if (isModZipInstalled(gtaSaDirectory, modId)) {
    writeLog("INFO", def.label + " sudah terinstall, download dilewati.");
    return { success: true, alreadyInstalled: true };
  }

  function sendProgress(payload) {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("mod-download-progress", Object.assign({ modId: modId }, payload));
    }
  }

  const tempZipPath = path.join(app.getPath("temp"), "sampworld-" + modId + "-" + Date.now() + ".zip");

  try {
    sendProgress({ stage: "downloading", percent: 0, downloadedBytes: 0, totalBytes: 0 });

    await downloadFileWithProgress(def.url, tempZipPath, (downloadedBytes, totalBytes) => {
      const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
      sendProgress({ stage: "downloading", percent: percent, downloadedBytes: downloadedBytes, totalBytes: totalBytes });
    });

    writeLog("INFO", def.label + " berhasil didownload ke: " + tempZipPath);

    sendProgress({ stage: "extracting", percent: 100 });

    extractZipFile(tempZipPath, gtaSaDirectory);

    try {
      fs.unlinkSync(tempZipPath);
    } catch (err) { }

    if (!isModZipInstalled(gtaSaDirectory, modId)) {
      const message =
        "File " + def.label + " sudah diekstrak, tapi " + def.checkFileName + " tidak ditemukan di directory GTA SA. Periksa isi archive-nya.";
      writeLog("WARN", message);
      sendProgress({ stage: "error", message: message });
      return { success: false, message: message };
    }

    writeLog("INFO", def.label + " berhasil diinstall ke: " + gtaSaDirectory);
    sendProgress({ stage: "done", percent: 100 });

    return { success: true };
  } catch (err) {
    try {
      if (fs.existsSync(tempZipPath)) {
        fs.unlinkSync(tempZipPath);
      }
    } catch (cleanupErr) { }

    writeLog("ERROR", "Gagal mendownload/install " + def.label + ": " + err.message);
    sendProgress({ stage: "error", message: err.message });

    return { success: false, message: "Gagal mendownload/install " + def.label + ": " + err.message };
  }
}

function setSampPlayerNameRegistry(playerName) {
  return new Promise((resolve) => {
    if (process.platform !== "win32") {
      resolve({ success: true, skipped: true });
      return;
    }

    const regProcess = spawn(
      "reg",
      ["add", "HKCU\\SOFTWARE\\SAMP", "/v", "PlayerName", "/t", "REG_SZ", "/d", playerName, "/f"],
      { windowsHide: true }
    );

    regProcess.on("error", (err) => {
      writeLog("ERROR", "Gagal menjalankan reg.exe: " + err.message);
      resolve({ success: false, skipped: false });
    });

    regProcess.on("close", (code) => {
      resolve({ success: code === 0, skipped: false });
    });
  });
}

const SPLASH_WIDTH = 460;
const SPLASH_HEIGHT = 420;
let isSplashActive = true;
let splashFallbackTimer = null;

function finishSplash() {
  if (splashFallbackTimer) {
    clearTimeout(splashFallbackTimer);
    splashFallbackTimer = null;
  }
  if (!isSplashActive || !mainWindow || mainWindow.isDestroyed()) return;
  isSplashActive = false;
  // Windows tidak selalu mau mengubah ukuran jendela yang non-resizable.
  mainWindow.setResizable(true);
  mainWindow.setMaximumSize(0, 0);
  mainWindow.setContentSize(1280, 760);
  mainWindow.center();
  const [width, height] = mainWindow.getSize();
  mainWindow.setMinimumSize(width, height);
  mainWindow.setMaximumSize(width, height);
  mainWindow.setResizable(false);
}

ipcMain.handle("finish-splash", () => finishSplash());

// Folder di "Program Files" tidak bisa ditulis tanpa admin.
function isGameFolderWritable(dir) {
  const probe = path.join(dir, ".saworld-write-test");
  try {
    fs.writeFileSync(probe, "");
    fs.unlinkSync(probe);
    for (const name of ["mouse.png", "sampgui.png", "samp.dll", "FileDetect.asi"]) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) fs.closeSync(fs.openSync(file, "r+"));
    }
    return true;
  } catch (err) {
    return false;
  }
}

// Minta UAC satu kali untuk memberi hak "Modify" ke grup Users pada folder GTA.
function ensureGameFolderWritable(gtaSaDirectory) {
  const dir = path.resolve(gtaSaDirectory);
  if (process.platform !== "win32" || isGameFolderWritable(dir)) {
    return Promise.resolve({ success: true });
  }

  // Jangan pernah mengubah izin drive atau folder yang bukan folder game.
  if (dir === path.parse(dir).root || !fs.existsSync(path.join(dir, "gta_sa.exe"))) {
    return Promise.resolve({ success: false, message: "Folder GTA SA tidak valid. Periksa lewat menu Setting." });
  }

  const args = '"' + dir + '" /grant *S-1-5-32-545:(OI)(CI)M /T /C /Q';
  const script =
    "$ErrorActionPreference = 'Stop'; Start-Process -FilePath icacls.exe -Verb RunAs -Wait " +
    "-WindowStyle Hidden -ArgumentList '" + args.replace(/['\u2018\u2019\u201A\u201B]/g, "$&$&") + "'";

  writeLog("INFO", "Meminta izin tulis untuk folder GTA SA: " + dir);

  return new Promise((resolve) => {
    exec(
      "powershell.exe -NoProfile -EncodedCommand " + Buffer.from(script, "utf16le").toString("base64"),
      { windowsHide: true },
      () => {
        if (isGameFolderWritable(dir)) {
          resolve({ success: true });
          return;
        }
        writeLog("ERROR", "Izin tulis folder GTA SA tidak didapat.");
        resolve({
          success: false,
          message: "Folder GTA SA belum bisa ditulis. Klik Connect lagi lalu pilih \"Yes\" pada jendela izin Windows."
        });
      }
    );
  });
}

function enforceWindowResolution() {
  if (isSplashActive || !mainWindow || mainWindow.isDestroyed()) return;
  const [currentW, currentH] = mainWindow.getSize();
  if (currentW !== 1280 || currentH !== 760) {
    mainWindow.setContentSize(1280, 760);
    mainWindow.setSize(1280, 760);
    mainWindow.center();
  }
  if (mainWindow.webContents && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.setZoomLevel(0);
    mainWindow.webContents.setZoomFactor(1.0);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: SPLASH_WIDTH,
    height: SPLASH_HEIGHT,
    useContentSize: true,
    center: true,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    backgroundColor: "#0f1115",
    icon: path.join(__dirname, "assets", "icon.ico"),
    title: "SA:MP World",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.setMenuBarVisibility(false);
  isSplashActive = true;
  // Cadangan kalau renderer gagal mengirim sinyal siap.
  if (splashFallbackTimer) clearTimeout(splashFallbackTimer);
  splashFallbackTimer = setTimeout(finishSplash, 15000);
  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.webContents.setVisualZoomLevelLimits(1, 1);
  mainWindow.webContents.on("zoom-changed", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.setZoomLevel(0);
    }
  });

  mainWindow.on("focus", () => {
    enforceWindowResolution();
  });

  mainWindow.on("restore", () => {
    enforceWindowResolution();
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    checkForUpdatesAndNotify();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function applyPendingGtaSaPathFromInstaller() {
  const markerPath = path.join(app.getPath("userData"), "pending-gtasa-path.txt");
  if (!fs.existsSync(markerPath)) {
    return;
  }

  try {
    const gtaSaDirectory = fs.readFileSync(markerPath, "utf8").trim();
    if (gtaSaDirectory && fs.existsSync(path.join(gtaSaDirectory, "gta_sa.exe"))) {
      writeConfig({ gtaSaDirectory });
      const sharedResult = ensureSharedFilesInstalled(gtaSaDirectory);
      if (!sharedResult.success) {
        writeLog("WARN", "Gagal menyiapkan shared files dari path installer: " + sharedResult.message);
      }
      writeLog("INFO", "Directory GTA SA dari installer diterapkan otomatis: " + gtaSaDirectory);
    } else {
      writeLog("WARN", "Path GTA SA dari installer tidak valid, dilewati: " + gtaSaDirectory);
    }
  } catch (err) {
    writeLog("ERROR", "Gagal membaca pending-gtasa-path.txt: " + err.message);
  } finally {
    try {
      fs.unlinkSync(markerPath);
    } catch (err) {
    }
  }
}

app.whenReady().then(() => {
  writeLog("INFO", "==================== SA:MP World dibuka ====================");
  writeLog("INFO", "Patch Settings/Splash: v14 (splash tutup saat game selesai dimuat, salinan tabel pause ikut disamakan)");
  applyPendingGtaSaPathFromInstaller();
  createWindow();
  initDiscordRpc();
  initSessionTracker();

  screen.on("display-metrics-changed", () => {
    setTimeout(enforceWindowResolution, 300);
    setTimeout(enforceWindowResolution, 1000);
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    writeLog("INFO", "Launcher ditutup.");
    app.quit();
  }
});

app.on("before-quit", () => {
  stopSessionTracker();
  if (discordClient) {
    try {
      discordClient.destroy();
    } catch (err) {
      writeLog("ERROR", "Gagal menutup koneksi Discord: " + err.message);
    }
  }
});

ipcMain.handle("get-servers", async () => {
  return readServers();
});

ipcMain.handle("add-server", async (event, payload) => {
  const host = payload && payload.host ? String(payload.host).trim() : "";
  const port = payload && payload.port ? parseInt(payload.port, 10) : NaN;

  if (!host) {
    return { success: false, message: "IP/Host tidak boleh kosong" };
  }

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    return { success: false, message: "Port tidak valid" };
  }

  const servers = readServers();
  const alreadyExists = servers.some((item) => item.host === host && item.port === port);
  if (alreadyExists) {
    return { success: false, message: "Server ini sudah ada di daftar" };
  }

  const status = await fetchServerStatus(host, port);
  if (!status || !status.connected) {
    return {
      success: false,
      message: "Server tidak dapat dihubungi. Periksa kembali IP dan Port-nya."
    };
  }

  servers.push({ host: host, port: port });
  const saved = writeServers(servers);

  if (!saved) {
    return { success: false, message: "Gagal menyimpan server" };
  }

  writeLog("INFO", "Server ditambahkan ke daftar: " + host + ":" + port);

  return { success: true, servers: servers };
});

ipcMain.handle("remove-server", async (event, payload) => {
  const host = payload && payload.host ? String(payload.host).trim() : "";
  const port = payload && payload.port ? parseInt(payload.port, 10) : NaN;

  let servers = readServers();
  servers = servers.filter((item) => !(item.host === host && item.port === port));
  writeServers(servers);

  writeLog("INFO", "Server dihapus dari daftar: " + host + ":" + port);

  return { success: true, servers: servers };
});

ipcMain.handle("get-server-status", async (event, payload) => {
  const host = payload && payload.host ? String(payload.host).trim() : "";
  const port = payload && payload.port ? parseInt(payload.port, 10) : NaN;

  if (!host || !Number.isInteger(port)) {
    return null;
  }

  return fetchServerStatus(host, port);
});

ipcMain.handle("get-server-artwork", async (event, payload) => {
  const host = payload && payload.host ? String(payload.host).trim() : "";
  const port = payload && payload.port ? parseInt(payload.port, 10) : NaN;

  if (!host || !Number.isInteger(port) || port <= 0 || port > 65535) {
    return null;
  }

  return fetchServerArtwork(host, port);
});

ipcMain.handle("get-server-players", async (event, payload) => {
  const host = payload && payload.host ? String(payload.host).trim() : "";
  const port = payload && payload.port ? parseInt(payload.port, 10) : NaN;

  if (!host || !Number.isInteger(port)) {
    return { connected: false, players: [] };
  }

  return fetchServerPlayers(host, port);
});

ipcMain.handle("open-external-url", async (event, payload) => {
  const url = payload && payload.url ? String(payload.url).trim() : "";

  if (!/^https?:\/\//i.test(url)) {
    return { success: false, message: "URL tidak valid" };
  }

  try {
    await shell.openExternal(url);
    return { success: true };
  } catch (err) {
    writeLog("ERROR", "Gagal membuka link eksternal: " + err.message);
    return { success: false, message: "Gagal membuka link: " + err.message };
  }
});

ipcMain.handle("launch-samp", async (event, payload) => {
  const host = payload && payload.host ? String(payload.host).trim() : "";
  const port = payload && payload.port ? parseInt(payload.port, 10) : NaN;
  const playerName = payload && payload.playerName ? String(payload.playerName).trim() : "";
  const serverName = payload && payload.serverName ? String(payload.serverName) : "";
  const onlinePlayers = payload && typeof payload.onlinePlayers === "number" ? payload.onlinePlayers : 0;
  const maxPlayers = payload && typeof payload.maxPlayers === "number" ? payload.maxPlayers : 0;
  const serverPassword = payload && payload.serverPassword ? String(payload.serverPassword) : "";
  const sampVersion = payload && payload.sampVersion && SAMP_VERSION_FOLDER_MAP[payload.sampVersion]
    ? payload.sampVersion
    : DEFAULT_SAMP_VERSION;

  if (!host || !Number.isInteger(port)) {
    return { success: false, message: "Server tujuan tidak valid" };
  }

  if (!playerName) {
    return { success: false, message: "Username tidak boleh kosong" };
  }

  if (!NICKNAME_PATTERN.test(playerName)) {
    return {
      success: false,
      message: "Username hanya boleh huruf, angka, underscore, dan kurung siku [ ], panjang 3-20 karakter"
    };
  }

  const serverKey = host + ":" + port;
  writeConfig({
    lastUsername: playerName,
    lastSampVersion: sampVersion,
    serverUsernames: { [serverKey]: playerName }
  });

  const config = readConfig();
  const gtaSaDirectory = config.gtaSaDirectory;

  if (!gtaSaDirectory) {
    writeLog("WARN", "Percobaan connect gagal: directory GTA SA belum diatur.");
    return {
      success: false,
      message: "Directory GTA SA belum diatur. Silakan atur lewat menu Setting."
    };
  }

  const missingComps = REPAIR_COMPONENT_DEFINITIONS.filter((c) => !fs.existsSync(c.getDestPath()));
  if (missingComps.length > 0) {
    writeLog("WARN", "Komponen launcher tidak lengkap: " + missingComps.map((c) => c.label).join(", "));
    return {
      success: false,
      needsRepair: true,
      missingComponents: missingComps.map((c) => ({ id: c.id, label: c.label }))
    };
  }

  const launcherPath = app.isPackaged
    ? path.join(process.resourcesPath, "bin", "samp_launcher.exe")
    : path.join(__dirname, "bin", "samp_launcher.exe");

  const access = await ensureGameFolderWritable(gtaSaDirectory);
  if (!access.success) {
    return access;
  }

  const sharedResult = ensureSharedFilesInstalled(gtaSaDirectory);
  if (!sharedResult.success) {
    writeLog("ERROR", "Gagal menyiapkan file shared SAMP: " + sharedResult.message);
    return {
      success: false,
      message: "Gagal menyiapkan file pendukung SAMP: " + sharedResult.message
    };
  }

  const customAssetsResult = ensureCustomSharedAssetsInstalled(gtaSaDirectory);
  if (!customAssetsResult.success) {
    writeLog("ERROR", "Gagal menyiapkan mouse.png/sampgui.png: " + customAssetsResult.message);
    return {
      success: false,
      message: "Gagal menyiapkan mouse.png/sampgui.png: " + customAssetsResult.message
    };
  }

  const anticheatResult = ensureAnticheatInstalled(gtaSaDirectory);
  if (!anticheatResult.success) {
    writeLog("ERROR", "Gagal menyiapkan anticheat FileDetect.asi: " + anticheatResult.message);
    return {
      success: false,
      message: "Gagal menyiapkan anticheat FileDetect.asi: " + anticheatResult.message
    };
  }

  syncSplash(gtaSaDirectory);
  // Sisa versi ASI sebelumnya, dihapus agar menu tidak dimuat dua kali.
  try {
    fs.rmSync(path.join(gtaSaDirectory, "saworld-settings.asi"), { force: true });
  } catch (err) {
    writeLog("WARN", "saworld-settings.asi lama tidak bisa dihapus: " + err.message);
  }

  const versionDllPath = resolveVersionDllPath(sampVersion);
  if (!versionDllPath || !fs.existsSync(versionDllPath)) {
    writeLog("ERROR", "samp.dll untuk versi " + sampVersion + " tidak ditemukan di: " + versionDllPath);
    return {
      success: false,
      message: "File samp.dll untuk versi " + sampVersion + " tidak ditemukan. Coba install ulang aplikasi."
    };
  }

  const sampDllPath = path.join(gtaSaDirectory, "samp.dll");
  try {
    fs.copyFileSync(versionDllPath, sampDllPath);
  } catch (err) {
    writeLog("ERROR", "Gagal menyalin samp.dll versi " + sampVersion + " ke folder GTA SA: " + err.message);
    return {
      success: false,
      message: "Gagal menyiapkan samp.dll versi " + sampVersion + ": " + err.message
    };
  }

  const regResult = await setSampPlayerNameRegistry(playerName);
  if (!regResult.success && !regResult.skipped) {
    writeLog(
      "WARN",
      "Gagal menulis nickname ke registry. samp.exe kemungkinan akan memakai nickname lama dari sesi sebelumnya."
    );
  }

  try {
    const clientDllPath = resolveClientDllPath();
    const clientDllAvailable = fs.existsSync(clientDllPath);
    if (!clientDllAvailable) {
      writeLog("WARN", "saworld-client.dll tidak ditemukan di: " + clientDllPath + " (lanjut tanpa modul tambahan).");
    }
    const launcherArgs = [
      playerName,
      host,
      String(port),
      gtaSaDirectory,
      serverPassword,
      "",
      clientDllAvailable ? clientDllPath : ""
    ];

    const child = spawn(launcherPath, launcherArgs, {
      cwd: gtaSaDirectory,
      detached: true,
      stdio: "ignore",
      env: Object.assign({}, process.env, { SAWORLD_DATA_DIR: app.getPath("userData") }) // dibaca DLL Settings
    });

    child.on("error", (err) => {
      writeLog("ERROR", "Gagal menjalankan samp_launcher.exe: " + err.message);
    });

    child.unref();
    startSettingsLoader(gtaSaDirectory);

    writeLog(
      "INFO",
      "samp_launcher.exe dijalankan (PID " + child.pid + ") versi " + sampVersion + " untuk connect ke " + host + ":" + port + " sebagai " + playerName + "."
    );

    activeSession = { host: host, port: port, playerName: playerName };
    hasSeenPlayerOnline = false;
    sessionJoinedAt = Date.now();
    setDiscordPlayingActivity(host, port, serverName, onlinePlayers, maxPlayers);
    startDiscordActivityAutoRefresh();
    monitorGtaProcessForDiscord();

    return {
      success: true,
      message: "Menyambungkan sebagai " + playerName + " ke server..."
    };
  } catch (error) {
    writeLog("ERROR", "Exception saat menjalankan samp_launcher.exe: " + error.message);
    return {
      success: false,
      message: "Gagal menjalankan samp_launcher.exe: " + error.message
    };
  }
});

ipcMain.handle("get-settings", async () => {
  return readConfig();
});

ipcMain.handle("save-settings", async (event, payload) => {
  const gtaSaDirectory = payload && payload.gtaSaDirectory ? String(payload.gtaSaDirectory).trim() : "";

  if (!gtaSaDirectory) {
    return { success: false, message: "Directory GTA SA tidak boleh kosong" };
  }

  if (!fs.existsSync(gtaSaDirectory)) {
    return { success: false, message: "Directory yang dipilih tidak ditemukan" };
  }

  const gtaExeCheck = path.join(gtaSaDirectory, "gta_sa.exe");
  if (!fs.existsSync(gtaExeCheck)) {
    return {
      success: false,
      message: "gta_sa.exe tidak ditemukan di directory tersebut. Pastikan ini folder instalasi GTA San Andreas."
    };
  }

  const saved = writeConfig({ gtaSaDirectory });

  if (!saved) {
    return { success: false, message: "Gagal menyimpan pengaturan" };
  }

  const sharedResult = ensureSharedFilesInstalled(gtaSaDirectory);
  if (!sharedResult.success) {
    writeLog("WARN", "Gagal menyiapkan file shared SAMP saat save-settings: " + sharedResult.message);
  }

  writeLog("INFO", "Directory GTA SA disimpan: " + gtaSaDirectory);

  return { success: true, message: "Directory GTA SA berhasil disimpan", gtaSaDirectory };
});

ipcMain.handle("open-discord-server", async () => {
  const url = (DISCORD_SERVER_URL || "").trim();

  if (url.indexOf("https://") !== 0) {
    return { success: false, message: "Link Discord server belum diatur di main.js" };
  }

  try {
    await shell.openExternal(url);
    return { success: true };
  } catch (err) {
    writeLog("ERROR", "Gagal membuka link Discord server: " + err.message);
    return { success: false, message: "Gagal membuka Discord: " + err.message };
  }
});

ipcMain.handle("save-theme", async (event, payload) => {
  const theme = payload && payload.theme === "light" ? "light" : "dark";
  writeConfig({ theme: theme });
  return { success: true, theme: theme };
});

ipcMain.handle("check-cleo-installed", async () => {
  const config = readConfig();
  const gtaSaDirectory = config.gtaSaDirectory;

  if (!gtaSaDirectory || !fs.existsSync(gtaSaDirectory)) {
    return { installed: false, gtaSaDirectory: "" };
  }

  return { installed: isCleoInstalled(gtaSaDirectory), gtaSaDirectory: gtaSaDirectory };
});

ipcMain.handle("download-cleo", async () => {
  const config = readConfig();
  const gtaSaDirectory = config.gtaSaDirectory;

  if (!gtaSaDirectory || !fs.existsSync(gtaSaDirectory)) {
    return {
      success: false,
      message: "Directory GTA SA belum diatur. Silakan atur lewat menu Setting terlebih dahulu."
    };
  }

  if (isCleoInstalled(gtaSaDirectory)) {
    writeLog("INFO", "CLEO 4 sudah terinstall, download dilewati.");
    return { success: true, alreadyInstalled: true };
  }

  const access = await ensureGameFolderWritable(gtaSaDirectory);
  if (!access.success) {
    return access;
  }

  function sendProgress(payload) {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("cleo-download-progress", payload);
    }
  }

  const tempRarPath = path.join(app.getPath("temp"), "sampworld-cleo-" + Date.now() + ".rar");

  try {
    sendProgress({ stage: "downloading", percent: 0, downloadedBytes: 0, totalBytes: 0 });

    await downloadFileWithProgress(CLEO_DOWNLOAD_URL, tempRarPath, (downloadedBytes, totalBytes) => {
      const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
      sendProgress({ stage: "downloading", percent: percent, downloadedBytes: downloadedBytes, totalBytes: totalBytes });
    });

    writeLog("INFO", "CLEO 4 berhasil didownload ke: " + tempRarPath);

    sendProgress({ stage: "extracting", percent: 100 });

    await extractRarFile(tempRarPath, gtaSaDirectory);

    try {
      fs.unlinkSync(tempRarPath);
    } catch (err) {
    }

    if (!isCleoInstalled(gtaSaDirectory)) {
      const message =
        "File CLEO 4 sudah diekstrak, tapi folder CLEO/cleo.asi tidak ditemukan di directory GTA SA. Periksa isi archive-nya.";
      writeLog("WARN", message);
      sendProgress({ stage: "error", message: message });
      return { success: false, message: message };
    }

    writeLog("INFO", "CLEO 4 berhasil diinstall ke: " + gtaSaDirectory);
    sendProgress({ stage: "done", percent: 100 });

    return { success: true };
  } catch (err) {
    try {
      if (fs.existsSync(tempRarPath)) {
        fs.unlinkSync(tempRarPath);
      }
    } catch (cleanupErr) {
    }

    writeLog("ERROR", "Gagal mendownload/install CLEO 4: " + err.message);
    sendProgress({ stage: "error", message: err.message });

    return { success: false, message: "Gagal mendownload/install CLEO 4: " + err.message };
  }
});

ipcMain.handle("check-mod-installed", async (event, payload) => {
  const modId = payload && payload.modId;
  const config = readConfig();
  const gtaSaDirectory = config.gtaSaDirectory;

  if (!MOD_ZIP_DEFINITIONS[modId]) {
    return { installed: false, gtaSaDirectory: "" };
  }

  if (!gtaSaDirectory || !fs.existsSync(gtaSaDirectory)) {
    return { installed: false, gtaSaDirectory: "" };
  }

  return { installed: isModZipInstalled(gtaSaDirectory, modId), gtaSaDirectory: gtaSaDirectory };
});

ipcMain.handle("download-mod", async (event, payload) => {
  const modId = payload && payload.modId;
  const { gtaSaDirectory } = readConfig();
  if (gtaSaDirectory && fs.existsSync(gtaSaDirectory)) {
    const access = await ensureGameFolderWritable(gtaSaDirectory);
    if (!access.success) {
      return access;
    }
  }
  return downloadAndInstallModZip(modId);
});

ipcMain.handle("select-directory", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Pilih Directory GTA San Andreas",
    properties: ["openDirectory"]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, directory: "" };
  }

  return { canceled: false, directory: result.filePaths[0] };
});

function getChatlogPath() {
  const documentsPath = app.getPath("documents");
  return path.join(documentsPath, "GTA San Andreas User Files", "SAMP", "chatlog.txt");
}

ipcMain.handle("get-chatlog", async () => {
  const filePath = getChatlogPath();
  try {
    if (!fs.existsSync(filePath)) {
      return {
        success: false,
        exists: false,
        filePath: filePath,
        content: "",
        message: "File chatlog.txt belum ditemukan. Jalankan SA-MP terlebih dahulu."
      };
    }
    const content = fs.readFileSync(filePath, "utf8");
    return { success: true, exists: true, filePath: filePath, content: content };
  } catch (err) {
    writeLog("ERROR", "Gagal membaca chatlog: " + err.message);
    return {
      success: false,
      exists: false,
      filePath: filePath,
      content: "",
      message: "Gagal membaca chatlog: " + err.message
    };
  }
});

ipcMain.handle("save-chatlog", async (event, payload) => {
  const filePath = getChatlogPath();
  const content = payload && typeof payload.content === "string" ? payload.content : "";
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, "utf8");
    writeLog("INFO", "Chatlog berhasil disimpan ke: " + filePath);
    return { success: true, filePath: filePath, message: "Chatlog berhasil disimpan" };
  } catch (err) {
    writeLog("ERROR", "Gagal menyimpan chatlog: " + err.message);
    return { success: false, message: "Gagal menyimpan chatlog: " + err.message };
  }
});

ipcMain.handle("open-chatlog-folder", async () => {
  const filePath = getChatlogPath();
  const dirPath = path.dirname(filePath);
  try {
    if (fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
    } else {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      await shell.openPath(dirPath);
    }
    return { success: true };
  } catch (err) {
    writeLog("ERROR", "Gagal membuka folder chatlog: " + err.message);
    return { success: false, message: "Gagal membuka folder: " + err.message };
  }
});

ipcMain.handle("check-repair", async () => {
  return REPAIR_COMPONENT_DEFINITIONS.map((f) => ({
    id: f.id,
    label: f.label,
    missing: !fs.existsSync(f.getDestPath()),
    destPath: f.getDestPath()
  }));
});

ipcMain.handle("repair-launcher", async (event, payload) => {
  const force = payload && payload.force;
  const toRepair = force
    ? REPAIR_COMPONENT_DEFINITIONS
    : REPAIR_COMPONENT_DEFINITIONS.filter((f) => !fs.existsSync(f.getDestPath()));

  if (toRepair.length === 0) {
    return { success: true, nothingMissing: true, message: "Semua komponen launcher sudah lengkap." };
  }

  // Jangan potong splash screen di tengah proses unduh resource awal.
  if (splashFallbackTimer) {
    clearTimeout(splashFallbackTimer);
    splashFallbackTimer = null;
  }

  function sendRepairProgress(payload) {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("repair-progress", payload);
    }
  }

  for (const file of toRepair) {
    const destPath = file.getDestPath();
    writeLog("INFO", "Repair: Memulai unduh " + file.label + " dari " + file.url);
    sendRepairProgress({ stage: "downloading", fileId: file.id, label: file.label, percent: 0, downloadedBytes: 0, totalBytes: 0 });

    try {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });

      await downloadFileWithProgress(file.url, destPath, (downloadedBytes, totalBytes) => {
        const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
        sendRepairProgress({ stage: "downloading", fileId: file.id, label: file.label, percent, downloadedBytes, totalBytes });
      });

      writeLog("INFO", "Repair: " + file.label + " berhasil dipulihkan ke " + destPath);
      sendRepairProgress({ stage: "done", fileId: file.id, label: file.label, percent: 100 });
    } catch (err) {
      writeLog("ERROR", "Repair: Gagal mengunduh " + file.label + ": " + err.message);
      sendRepairProgress({ stage: "error", fileId: file.id, label: file.label, message: err.message });

      try {
        if (fs.existsSync(destPath)) { fs.unlinkSync(destPath); }
      } catch (cleanupErr) { }

      return { success: false, message: "Gagal memulihkan " + file.label + ": " + err.message };
    }
  }

  return { success: true, message: "Repair selesai. Semua komponen berhasil dipulihkan." };
});
