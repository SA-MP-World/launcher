(function () {
  "use strict";

  const STATUS_REFRESH_INTERVAL_MS = 15000;
  const NICKNAME_PATTERN = /^[A-Za-z0-9_\[\]]{3,20}$/;

  const modalOverlay = document.getElementById("modal-overlay");
  const cancelBtn = document.getElementById("cancel-btn");
  const connectBtn = document.getElementById("connect-btn");
  const usernameInput = document.getElementById("username-input");
  const sampVersionSelect = document.getElementById("samp-version-select");
  const errorMessage = document.getElementById("error-message");
  const modalServerIpEl = document.getElementById("modal-server-ip");
  const toast = document.getElementById("toast");

  const passwordModalOverlay = document.getElementById("password-modal-overlay");
  const passwordCancelBtn = document.getElementById("password-cancel-btn");
  const passwordConnectBtn = document.getElementById("password-connect-btn");
  const serverPasswordInput = document.getElementById("server-password-input");
  const passwordErrorMessage = document.getElementById("password-error-message");
  const passwordModalServerIpEl = document.getElementById("password-modal-server-ip");


  const settingsBtn = document.getElementById("settings-btn");
  const settingsModalOverlay = document.getElementById("settings-modal-overlay");
  const settingsCancelBtn = document.getElementById("settings-cancel-btn");
  const settingsSaveBtn = document.getElementById("settings-save-btn");
  const browseBtn = document.getElementById("browse-btn");
  const directoryInput = document.getElementById("directory-input");
  const settingsErrorMessage = document.getElementById("settings-error-message");
  const repairBtn = document.getElementById("repair-btn");
  const repairStatusText = document.getElementById("repair-status-text");
  const repairFileList = document.getElementById("repair-file-list");
  const settingsTabBtns = document.querySelectorAll(".settings-tab-btn");
  const settingsTabPanels = document.querySelectorAll(".settings-tab-panel");
  const langOptionBtns = document.querySelectorAll(".language-option-btn");
  const securityScanBtn = document.getElementById("security-scan-btn");
  const securityStatusText = document.getElementById("security-status-text");
  const securityProgressWrap = document.getElementById("security-progress-wrap");
  const securityProgressFile = document.getElementById("security-progress-file");
  const securityProgressPercent = document.getElementById("security-progress-percent");
  const securityProgressFill = document.getElementById("security-progress-fill");
  const securityResultsList = document.getElementById("security-results-list");
  const repairModalOverlay = document.getElementById("repair-modal-overlay");
  const repairModalFileList = document.getElementById("repair-modal-file-list");
  const repairModalProgressWrap = document.getElementById("repair-modal-progress-wrap");
  const repairModalProgressFill = document.getElementById("repair-modal-progress-fill");
  const repairModalStatusText = document.getElementById("repair-modal-status-text");
  const repairModalPercentText = document.getElementById("repair-modal-percent-text");
  const repairModalCancelBtn = document.getElementById("repair-modal-cancel-btn");
  const repairModalConfirmBtn = document.getElementById("repair-modal-confirm-btn");
  const discordServerBtn = document.getElementById("discord-server-btn");
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const themeToggleIcon = document.getElementById("theme-toggle-icon");

  const addServerBtn = document.getElementById("add-server-btn");
  const addServerModalOverlay = document.getElementById("add-server-modal-overlay");
  const addServerCancelBtn = document.getElementById("add-server-cancel-btn");
  const addServerConfirmBtn = document.getElementById("add-server-confirm-btn");
  const addServerIpInput = document.getElementById("add-server-ip-input");
  const addServerErrorMessage = document.getElementById("add-server-error-message");

  const serversTableBody = document.getElementById("servers-table-body");
  const serversEmptyState = document.getElementById("servers-empty-state");
  const sortableHeaders = document.querySelectorAll(".sortable-th");
  const serversTabButtons = document.querySelectorAll(".servers-tab-btn");
  const serversTableWrapper = document.querySelector(".servers-table-wrapper");
  const serversTabsHint = document.getElementById("servers-tabs-hint");

  const modsPanel = document.getElementById("mods-panel");
  const cleoDownloadBtn = document.getElementById("cleo-download-btn");
  const cleoProgressWrapper = document.getElementById("cleo-progress-wrapper");
  const cleoProgressFill = document.getElementById("cleo-progress-fill");
  const cleoProgressLabel = document.getElementById("cleo-progress-label");

  const codsmpDownloadBtn = document.getElementById("codsmp-download-btn");
  const codsmpProgressWrapper = document.getElementById("codsmp-progress-wrapper");
  const codsmpProgressFill = document.getElementById("codsmp-progress-fill");
  const codsmpProgressLabel = document.getElementById("codsmp-progress-label");

  const modloaderDownloadBtn = document.getElementById("modloader-download-btn");
  const modloaderProgressWrapper = document.getElementById("modloader-progress-wrapper");
  const modloaderProgressFill = document.getElementById("modloader-progress-fill");
  const modloaderProgressLabel = document.getElementById("modloader-progress-label");

  const chatlogPanel = document.getElementById("chatlog-panel");
  const chatlogPathLabel = document.getElementById("chatlog-path-label");
  const chatlogTextarea = document.getElementById("chatlog-textarea");
  const chatlogRefreshBtn = document.getElementById("chatlog-refresh-btn");
  const chatlogCopyBtn = document.getElementById("chatlog-copy-btn");
  const chatlogFolderBtn = document.getElementById("chatlog-folder-btn");
  const chatlogSaveBtn = document.getElementById("chatlog-save-btn");
  const chatlogStatusInfo = document.getElementById("chatlog-status-info");

  const serverSidebar = document.getElementById("server-sidebar");
  const sidebarCloseBtn = document.getElementById("sidebar-close-btn");
  const sidebarServerName = document.getElementById("sidebar-server-name");
  const sidebarServerIp = document.getElementById("sidebar-server-ip");
  const sidebarStatPlayers = document.getElementById("sidebar-stat-players");
  const sidebarStatPing = document.getElementById("sidebar-stat-ping");
  const sidebarStatStatus = document.getElementById("sidebar-stat-status");
  const sidebarGamemode = document.getElementById("sidebar-gamemode");
  const sidebarMapEl = document.getElementById("sidebar-map");
  const sidebarLanguageEl = document.getElementById("sidebar-language");
  const sidebarVersion = document.getElementById("sidebar-version");
  const sidebarLocked = document.getElementById("sidebar-locked");
  const sidebarMax = document.getElementById("sidebar-max");
  const sidebarWeatherEl = document.getElementById("sidebar-weather");
  const sidebarWorldtimeEl = document.getElementById("sidebar-worldtime");
  const sidebarLagcompEl = document.getElementById("sidebar-lagcomp");
  const sidebarInfoGrid = document.getElementById("sidebar-info-grid");
  const sidebarWebsiteBtn = document.getElementById("sidebar-website-btn");
  const sidebarPingChart = document.getElementById("sidebar-ping-chart");
  const sidebarPingBadge = document.getElementById("sidebar-ping-badge");
  const sidebarPlayerCount = document.getElementById("sidebar-player-count");
  const sidebarPlayerList = document.getElementById("sidebar-player-list");
  const sidebarConnectBtn = document.getElementById("sidebar-connect-btn");
  const sidebarRemoveBtn = document.getElementById("sidebar-remove-btn");

  const updateModalOverlay = document.getElementById("update-modal-overlay");
  const updateModalLatestVersion = document.getElementById("update-modal-latest-version");
  const updateModalCurrentVersion = document.getElementById("update-modal-current-version");
  const updateModalNotes = document.getElementById("update-modal-notes");
  const updateModalLaterBtn = document.getElementById("update-modal-later-btn");
  const updateModalDownloadBtn = document.getElementById("update-modal-download-btn");

  const RECOMMENDED_SERVERS = [{ host: "51.254.139.153", port: 7777 }];

  const SIDEBAR_REFRESH_INTERVAL_MS = 3000;
  const PING_HISTORY_MAX = 40;

  let toastTimeout = null;
  let savedServers = [];
  let statusCache = {};
  let selectedServer = null;
  let pendingPlayerName = "";
  let pendingSampVersion = "";
  let currentSortKey = null;
  let currentSortDirection = "asc";
  let currentTab = "favorite";

  let sidebarSelected = null;
  let sidebarRefreshTimer = null;
  let pingHistory = [];
  let rowClickTimer = null;
  let lastClickedRowKey = null;
  let pendingUpdateReleaseUrl = "";
  let sidebarCurrentWebsiteUrl = "";

  function serverKey(host, port) {
    return host + ":" + port;
  }

  const artworkCache = {};
  // url -> { status: "loading" | "ready" | "broken", image }
  const imageCache = new Map();
  const IMAGE_RETRY_MS = 60 * 1000;

  const sidebarBanner = document.getElementById("sidebar-banner");
  const sidebarLogo = document.getElementById("sidebar-logo");
  const modalBanner = document.getElementById("modal-banner");

  // Download and decode images off-screen to avoid partial renders.
  function loadImage(url) {
    let entry = imageCache.get(url);
    if (entry) return entry;

    entry = { status: "loading", image: new Image() };
    imageCache.set(url, entry);

    const markBroken = () => {
      entry.status = "broken";
      setTimeout(() => imageCache.delete(url), IMAGE_RETRY_MS);
      renderArtwork();
    };
    entry.image.onerror = markBroken;
    entry.image.src = url;
    entry.image.decode().then(() => {
      entry.status = "ready";
      renderArtwork();
    }, markBroken);
    return entry;
  }

  function usableUrl(url) {
    return url && loadImage(url).status === "ready" ? url : "";
  }

  // null means no banner; empty string means still loading.
  function pickBanner(artwork) {
    if (!artwork) return null;
    const light = document.body.classList.contains("theme-light");
    const urls = light
      ? [artwork.bannerLight, artwork.bannerDark]
      : [artwork.bannerDark, artwork.bannerLight];
    const url = urls.find((item) => item && loadImage(item).status !== "broken");
    return url ? usableUrl(url) : null;
  }

  function setImage(img, url) {
    img.classList.toggle("is-loading", url === "");
    img.hidden = url === null;
    if (url === "") {
      // Transparent placeholder prevents a visible border while loading.
      img.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    } else if (!url) {
      img.removeAttribute("src");
    } else if (img.getAttribute("src") !== url) {
      img.src = url;
    }
  }

  function renderArtwork() {
    const side = sidebarSelected && artworkCache[serverKey(sidebarSelected.host, sidebarSelected.port)];
    setImage(sidebarBanner, pickBanner(side));
    setImage(sidebarLogo, usableUrl(side && side.logo) || null);

    const modal = selectedServer && artworkCache[serverKey(selectedServer.host, selectedServer.port)];
    setImage(modalBanner, pickBanner(modal));

    serversTableBody.querySelectorAll(".server-row").forEach(applyRowLogo);
  }

  // Fall back to the server's initial letter when no logo is available.
  function applyRowLogo(row) {
    const key = serverKey(row.dataset.host, row.dataset.port);
    const avatar = row.querySelector(".server-avatar");
    const url = usableUrl(artworkCache[key] && artworkCache[key].logo);
    const current = avatar.querySelector("img");

    if (url) {
      if (current && current.getAttribute("src") === url) return;
      const img = document.createElement("img");
      img.className = "server-logo";
      img.alt = "";
      img.src = url;
      avatar.replaceChildren(img);
    } else {
      const name = statusCache[key] ? statusCache[key].name : key;
      avatar.textContent = (name.match(/[A-Za-z0-9]/) || ["?"])[0].toUpperCase();
    }
  }

  async function fetchAndCacheArtwork(host, port) {
    try {
      const artwork = await window.sampLauncher.getServerArtwork(host, port);
      // Keep the previously loaded image if the query fails.
      if (artwork) {
        artworkCache[serverKey(host, port)] = artwork;
        // Preload images now so sidebars and popups open immediately.
        [artwork.logo, artwork.bannerLight, artwork.bannerDark].forEach(usableUrl);
        renderArtwork();
      }
    } catch (err) {
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  async function loadServers() {
    try {
      savedServers = await window.sampLauncher.getServers();
    } catch (err) {
      savedServers = [];
    }
    renderServersTable();
    refreshAllServerStatuses();
  }

  function buildOfflineStatus(key, previous) {
    if (previous) {
      return Object.assign({}, previous, { online: false });
    }
    return {
      online: false,
      name: key,
      gamemode: "-",
      mapname: "-",
      language: "-",
      version: "-",
      weburl: "",
      weather: "-",
      worldtime: "-",
      lagcomp: "-",
      customRules: previous && previous.customRules ? previous.customRules : {},
      onlineCount: 0,
      maxCount: 0,
      ping: null,
      locked: null
    };
  }

  function buildOnlineStatus(key, status) {
    return {
      online: true,
      name: status.serverName || key,
      gamemode: status.gamemode || "-",
      mapname: status.mapname || "-",
      language: status.language || "-",
      version: status.version || "-",
      weburl: typeof status.weburl === "string" ? status.weburl : "",
      weather: status.weather || "-",
      worldtime: status.worldtime || "-",
      lagcomp: status.lagcomp || "-",
      customRules: status.customRules && typeof status.customRules === "object" ? status.customRules : {},
      onlineCount: typeof status.online === "number" ? status.online : 0,
      maxCount: typeof status.max === "number" ? status.max : 0,
      ping: typeof status.ping === "number" ? status.ping : null,
      locked: typeof status.passworded === "boolean" ? status.passworded : false
    };
  }

  async function fetchAndCacheServerStatus(host, port) {
    const key = serverKey(host, port);
    const previous = statusCache[key];

    try {
      const status = await window.sampLauncher.getServerStatus(host, port);

      if (status && status.connected) {
        statusCache[key] = buildOnlineStatus(key, status);
      } else {
        statusCache[key] = buildOfflineStatus(key, previous);
      }
    } catch (err) {
      statusCache[key] = buildOfflineStatus(key, previous);
    }
  }

  async function refreshAllServerStatuses() {
    const combinedServers = savedServers.concat(RECOMMENDED_SERVERS);
    await Promise.all(combinedServers.map((srv) => fetchAndCacheServerStatus(srv.host, srv.port)));
    renderServersTable();
    // Intentionally not awaited so the server list does not block on images.
    combinedServers.forEach((srv) => fetchAndCacheArtwork(srv.host, srv.port));
  }

  function getActiveServerList() {
    return currentTab === "recommended" ? RECOMMENDED_SERVERS : savedServers;
  }

  function getSortedServers() {
    const list = getActiveServerList().slice();

    function statusOf(srv) {
      return (
        statusCache[serverKey(srv.host, srv.port)] || {
          onlineCount: 0,
          ping: null,
          name: serverKey(srv.host, srv.port),
          version: "-",
          gamemode: "-",
          locked: null
        }
      );
    }

    if (!currentSortKey) {
      return list;
    }

    const dir = currentSortDirection === "asc" ? 1 : -1;

    list.sort((a, b) => {
      const sa = statusOf(a);
      const sb = statusOf(b);

      if (currentSortKey === "players") {
        return (sa.onlineCount - sb.onlineCount) * dir;
      }

      if (currentSortKey === "ping") {
        const pa = sa.ping;
        const pb = sb.ping;
        if (pa === null || pa === undefined) return 1;
        if (pb === null || pb === undefined) return -1;
        return (pa - pb) * dir;
      }

      if (currentSortKey === "locked") {
        const la = sa.locked === true ? 1 : 0;
        const lb = sb.locked === true ? 1 : 0;
        return (la - lb) * dir;
      }

      const va = String(sa[currentSortKey] || "").toLowerCase();
      const vb = String(sb[currentSortKey] || "").toLowerCase();
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });


    return list;
  }

  function renderServersTable() {
    serversTableBody.innerHTML = "";

    if (getActiveServerList().length === 0) {
      serversEmptyState.style.display = "block";
      serversEmptyState.innerHTML =
        currentTab === "recommended"
          ? "Belum ada server rekomendasi."
          : 'Belum ada server ditambahkan.<br />Klik ikon "+" di pojok kanan atas untuk menambahkan server.';
      updateSidebarRemoveButtonVisibility();
      return;
    }
    serversEmptyState.style.display = "none";

    const isFavoriteTab = currentTab === "favorite";

    getSortedServers().forEach((srv) => {
      const key = serverKey(srv.host, srv.port);
      const status = statusCache[key] || buildOfflineStatus(key, null);

      const tr = document.createElement("tr");
      const isSelectedRow =
        sidebarSelected && sidebarSelected.host === srv.host && sidebarSelected.port === srv.port;
      tr.className =
        "server-row" +
        (status.online ? "" : " server-row--offline") +
        (isSelectedRow ? " server-row--selected" : "");
      tr.dataset.host = srv.host;
      tr.dataset.port = String(srv.port);

      const playersText = status.onlineCount + " / " + status.maxCount;
      const pingText = status.online && typeof status.ping === "number" ? status.ping + " ms" : "-";
      const offlineBadge = status.online ? "" : '<span class="offline-badge">Offline</span>';

      let lockIconHtml =
        '<span class="lock-icon lock-icon--unknown" title="Status password tidak diketahui">' +
        LOCK_ICON_UNKNOWN_SVG +
        "</span>";
      if (status.locked === true) {
        lockIconHtml =
          '<span class="lock-icon lock-icon--locked" title="Server terkunci (perlu password)">' +
          LOCK_ICON_LOCKED_SVG +
          "</span>";
      } else if (status.locked === false) {
        lockIconHtml =
          '<span class="lock-icon lock-icon--unlocked" title="Server terbuka (tanpa password)">' +
          LOCK_ICON_UNLOCKED_SVG +
          "</span>";
      }

      const actionCellHtml = isFavoriteTab
        ? '<button class="remove-server-btn" type="button" title="Hapus Server">&times;</button>'
        : "";

      tr.innerHTML =
        '<td><span class="server-avatar"></span>' + escapeHtml(status.name) + offlineBadge + "</td>" +
        "<td>" + escapeHtml(status.version) + "</td>" +
        "<td>" + escapeHtml(status.gamemode) + "</td>" +
        '<td class="servers-table__players">' + escapeHtml(playersText) + "</td>" +
        '<td class="servers-table__ping">' + escapeHtml(pingText) + "</td>" +
        '<td class="servers-table__lock">' + lockIconHtml + "</td>" +
        "<td>" + actionCellHtml + "</td>";

      tr.addEventListener("click", (event) => {
        if (event.target.closest(".remove-server-btn")) {
          return;
        }

        const rowKey = serverKey(srv.host, srv.port);

        if (rowClickTimer !== null && lastClickedRowKey === rowKey) {
          clearTimeout(rowClickTimer);
          rowClickTimer = null;
          lastClickedRowKey = null;
          openConnectModalFor(srv.host, srv.port, statusCache[rowKey] || status);
          return;
        }

        if (rowClickTimer !== null) {
          clearTimeout(rowClickTimer);
          rowClickTimer = null;
        }

        lastClickedRowKey = rowKey;
        rowClickTimer = setTimeout(() => {
          rowClickTimer = null;
          lastClickedRowKey = null;
          openServerSidebar(srv.host, srv.port);
        }, 220);
      });

      const removeBtn = tr.querySelector(".remove-server-btn");
      if (removeBtn) {
        removeBtn.addEventListener("click", async (event) => {
          event.stopPropagation();
          try {
            await window.sampLauncher.removeServer(srv.host, srv.port);
            showToast("Server dihapus dari daftar", "success");
            if (sidebarSelected && sidebarSelected.host === srv.host && sidebarSelected.port === srv.port) {
              closeServerSidebar();
            }
            await loadServers();
          } catch (err) {
            showToast("Gagal menghapus server: " + err.message, "error");
          }
        });
      }

      applyRowLogo(tr);
      serversTableBody.appendChild(tr);
    });

    updateSidebarRemoveButtonVisibility();
  }

  function updateSelectedRowHighlight() {
    const rows = serversTableBody.querySelectorAll(".server-row");
    rows.forEach((row) => {
      const isSelectedRow =
        sidebarSelected &&
        row.dataset.host === sidebarSelected.host &&
        row.dataset.port === String(sidebarSelected.port);
      row.classList.toggle("server-row--selected", !!isSelectedRow);
    });
  }

  function resolveOnlineText(status) {
    if (!status) return "-";
    return status.online ? "Online" : "Offline";
  }

  function normalizeExternalUrl(rawUrl) {
    if (!rawUrl) return "";
    const trimmed = String(rawUrl).trim();
    if (!trimmed || trimmed.toLowerCase() === "none" || trimmed.toLowerCase() === "-") {
      return "";
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return "http://" + trimmed;
  }

  function renderSidebarCustomRules(status) {
    const customRules = status && status.customRules && typeof status.customRules === "object" ? status.customRules : {};

    sidebarInfoGrid.querySelectorAll(".sidebar-info-row--custom-rule").forEach((row) => row.remove());

    for (const key of Object.keys(customRules)) {
      const row = document.createElement("div");
      row.className = "sidebar-info-row sidebar-info-row--custom-rule";

      const label = document.createElement("span");
      label.className = "info-label";
      label.textContent = key;

      const value = document.createElement("span");
      value.className = "info-value";
      value.textContent = customRules[key];

      row.appendChild(label);
      row.appendChild(value);
      sidebarInfoGrid.appendChild(row);
    }
  }

  function renderSidebarStaticInfo(host, port, status) {
    sidebarServerName.textContent = status && status.name ? status.name : host + ":" + port;
    sidebarServerIp.textContent = host + ":" + port;

    sidebarGamemode.textContent = status && status.gamemode ? status.gamemode : "-";
    sidebarMapEl.textContent = status && status.mapname ? status.mapname : "-";
    sidebarLanguageEl.textContent = status && status.language ? status.language : "-";
    sidebarVersion.textContent = status && status.version ? status.version : "-";
    sidebarMax.textContent = status ? String(status.maxCount) : "-";
    sidebarWeatherEl.textContent = status && status.weather ? status.weather : "-";
    sidebarWorldtimeEl.textContent = status && status.worldtime ? status.worldtime : "-";
    sidebarLagcompEl.textContent = status && status.lagcomp ? status.lagcomp : "-";

    if (!status) {
      sidebarLocked.textContent = "-";
    } else if (status.locked === true) {
      sidebarLocked.textContent = "Terkunci";
    } else if (status.locked === false) {
      sidebarLocked.textContent = "Terbuka";
    } else {
      sidebarLocked.textContent = "Tidak diketahui";
    }

    sidebarCurrentWebsiteUrl = normalizeExternalUrl(status && status.weburl);
    sidebarWebsiteBtn.classList.toggle("visible", !!sidebarCurrentWebsiteUrl);

    sidebarStatPlayers.textContent = status ? status.onlineCount + " / " + status.maxCount : "-";
    sidebarStatPing.textContent = status && status.ping !== null && status.ping !== undefined ? status.ping + " ms" : "-";
    sidebarStatStatus.textContent = resolveOnlineText(status);

    renderSidebarCustomRules(status);
  }

  sidebarWebsiteBtn.addEventListener("click", async () => {
    if (!sidebarCurrentWebsiteUrl) return;
    sidebarWebsiteBtn.disabled = true;
    try {
      const result = await window.sampLauncher.openExternalUrl(sidebarCurrentWebsiteUrl);
      if (!result || !result.success) {
        showToast(result && result.message ? result.message : "Gagal membuka website server", "error");
      }
    } catch (err) {
      showToast("Gagal membuka website server: " + err.message, "error");
    } finally {
      sidebarWebsiteBtn.disabled = false;
    }
  });

  function renderSidebarPlayers(playersResult) {
    if (!playersResult || !playersResult.connected) {
      sidebarPlayerList.innerHTML = '<div class="sidebar-player-empty">Server sedang offline atau tidak merespon.</div>';
      sidebarPlayerCount.textContent = "";
      return;
    }

    const players = playersResult.players || [];
    sidebarPlayerCount.textContent = players.length > 0 ? "(" + players.length + ")" : "";

    if (players.length === 0) {
      sidebarPlayerList.innerHTML = '<div class="sidebar-player-empty">Belum ada player online di server ini.</div>';
      return;
    }

    const rowsHtml = players
      .map((player, index) => {
        const metaParts = [];
        if (typeof player.score === "number") {
          metaParts.push("Score " + player.score);
        }
        if (typeof player.ping === "number") {
          metaParts.push(player.ping + " ms");
        }
        const metaHtml =
          metaParts.length > 0
            ? '<span class="sidebar-player-meta">' + escapeHtml(metaParts.join(" · ")) + "</span>"
            : "";
        return (
          '<div class="sidebar-player-row">' +
          '<span class="sidebar-player-index">' + (index + 1) + ".</span>" +
          '<span class="sidebar-player-name">' + escapeHtml(player.name) + "</span>" +
          metaHtml +
          "</div>"
        );
      })
      .join("");

    sidebarPlayerList.innerHTML = rowsHtml;
  }

  function resizeSidebarCanvasIfNeeded() {
    if (!sidebarPingChart) return;
    const rect = sidebarPingChart.getBoundingClientRect();
    const displayWidth = Math.round(rect.width) || sidebarPingChart.clientWidth || 280;
    const displayHeight = Math.round(rect.height) || sidebarPingChart.clientHeight || 76;
    const dpr = window.devicePixelRatio || 1;

    const targetWidth = Math.round(displayWidth * dpr);
    const targetHeight = Math.round(displayHeight * dpr);

    if (sidebarPingChart.width !== targetWidth || sidebarPingChart.height !== targetHeight) {
      sidebarPingChart.width = targetWidth;
      sidebarPingChart.height = targetHeight;
    }
  }

  function getPingTicks(maxVal) {
    if (maxVal <= 20) return [1, 5, 10, 15, 20];
    if (maxVal <= 50) return [1, 5, 10, 25, 50];
    if (maxVal <= 100) return [1, 5, 10, 30, 60, 100];
    if (maxVal <= 200) return [1, 5, 10, 50, 100, 200];
    const top = Math.ceil(maxVal / 50) * 50;
    return [1, 5, 10, 50, 100, top];
  }

  function updateSidebarPingBadge(ping) {
    if (!sidebarPingBadge) return;
    if (typeof ping === "number") {
      sidebarPingBadge.textContent = ping + " ms";
    } else {
      sidebarPingBadge.textContent = "- ms";
    }
  }

  function drawSidebarPingChart() {
    if (!sidebarPingChart) return;
    resizeSidebarCanvasIfNeeded();

    const ctx = sidebarPingChart.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = sidebarPingChart.width / dpr;
    const h = sidebarPingChart.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const isLight = document.body.classList.contains("theme-light");
    const textColor = isLight ? "#6b7280" : "#8c92a0";
    const gridColor = isLight ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.05)";
    const axisLineColor = isLight ? "rgba(0, 0, 0, 0.10)" : "rgba(255, 255, 255, 0.08)";
    const emptyTextColor = isLight ? "#8b90a0" : "#6c7280";

    const axisWidth = 28;
    const paddingTop = 9;
    const paddingBottom = 9;
    const usableHeight = h - paddingTop - paddingBottom;
    const plotLeft = axisWidth + 4;
    const plotRight = w - 8;
    const plotWidth = plotRight - plotLeft;

    const values = pingHistory.filter((v) => typeof v === "number");
    const maxVal = values.length > 0 ? Math.max.apply(null, values) : 20;
    const ticks = getPingTicks(maxVal);

    ctx.font = "600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    ticks.forEach((tickVal, i) => {
      const frac = i / (ticks.length - 1);
      const tickY = paddingTop + usableHeight - frac * usableHeight;

      ctx.fillStyle = textColor;
      ctx.fillText(String(tickVal), axisWidth - 4, tickY);

      ctx.beginPath();
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.moveTo(axisWidth, Math.round(tickY) + 0.5);
      ctx.lineTo(plotRight, Math.round(tickY) + 0.5);
      ctx.stroke();
    });

    ctx.beginPath();
    ctx.strokeStyle = axisLineColor;
    ctx.lineWidth = 1;
    ctx.moveTo(axisWidth + 0.5, paddingTop - 4);
    ctx.lineTo(axisWidth + 0.5, h - paddingBottom + 4);
    ctx.stroke();

    function getY(v) {
      if (v <= ticks[0]) return paddingTop + usableHeight;
      if (v >= ticks[ticks.length - 1]) return paddingTop;
      for (let k = 0; k < ticks.length - 1; k++) {
        if (v >= ticks[k] && v <= ticks[k + 1]) {
          const span = ticks[k + 1] - ticks[k];
          const localFrac = span > 0 ? (v - ticks[k]) / span : 0;
          const globalFrac = (k + localFrac) / (ticks.length - 1);
          return paddingTop + usableHeight - globalFrac * usableHeight;
        }
      }
      return paddingTop + usableHeight;
    }

    if (values.length === 0) {
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.strokeStyle = gridColor;
      ctx.moveTo(plotLeft, paddingTop + usableHeight / 2);
      ctx.lineTo(plotRight, paddingTop + usableHeight / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "500 10.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = emptyTextColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Menunggu respons ping...", plotLeft + plotWidth / 2, paddingTop + usableHeight / 2);
      ctx.restore();
      return;
    }

    function pointAt(index, value) {
      const x = values.length > 1 ? plotLeft + (index / (values.length - 1)) * plotWidth : plotLeft + plotWidth / 2;
      const y = getY(value);
      return { x, y };
    }

    const baselineY = paddingTop + usableHeight;

    ctx.beginPath();
    values.forEach((value, index) => {
      const p = pointAt(index, value);
      if (index === 0) {
        ctx.moveTo(p.x, p.y);
      } else {
        ctx.lineTo(p.x, p.y);
      }
    });
    const lastP = pointAt(values.length - 1, values[values.length - 1]);
    const firstP = pointAt(0, values[0]);
    ctx.lineTo(lastP.x, baselineY);
    ctx.lineTo(firstP.x, baselineY);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, paddingTop, 0, baselineY);
    if (isLight) {
      grad.addColorStop(0, "rgba(61, 152, 94, 0.26)");
      grad.addColorStop(1, "rgba(61, 152, 94, 0.02)");
    } else {
      grad.addColorStop(0, "rgba(61, 152, 94, 0.22)");
      grad.addColorStop(1, "rgba(61, 152, 94, 0.02)");
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    values.forEach((value, index) => {
      const p = pointAt(index, value);
      if (index === 0) {
        ctx.moveTo(p.x, p.y);
      } else {
        ctx.lineTo(p.x, p.y);
      }
    });
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#3d985e";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#3d985e";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(lastP.x, lastP.y, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.restore();
  }

  function pushPingToHistory(ping) {
    if (typeof ping === "number") {
      pingHistory.push(ping);
    } else {
      pingHistory.push(null);
    }
    if (pingHistory.length > PING_HISTORY_MAX) {
      pingHistory.shift();
    }
    updateSidebarPingBadge(ping);
    drawSidebarPingChart();
  }

  async function refreshSidebarData() {
    if (!sidebarSelected) return;
    const { host, port } = sidebarSelected;

    try {
      const status = await window.sampLauncher.getServerStatus(host, port);
      const key = serverKey(host, port);

      if (status && status.connected) {
        statusCache[key] = buildOnlineStatus(key, status);
      } else {
        statusCache[key] = buildOfflineStatus(key, statusCache[key]);
      }

      if (!sidebarSelected || sidebarSelected.host !== host || sidebarSelected.port !== port) {
        return;
      }

      const cachedStatus = statusCache[key];
      renderSidebarStaticInfo(host, port, cachedStatus);
      pushPingToHistory(cachedStatus.online ? cachedStatus.ping : null);

      const playersResult = await window.sampLauncher.getServerPlayers(host, port);
      if (!sidebarSelected || sidebarSelected.host !== host || sidebarSelected.port !== port) {
        return;
      }
      renderSidebarPlayers(playersResult);
    } catch (err) {
    }
  }

  function stopSidebarRefresh() {
    if (sidebarRefreshTimer) {
      clearInterval(sidebarRefreshTimer);
      sidebarRefreshTimer = null;
    }
  }

  function startSidebarRefresh() {
    stopSidebarRefresh();
    sidebarRefreshTimer = setInterval(refreshSidebarData, SIDEBAR_REFRESH_INTERVAL_MS);
  }

  function openServerSidebar(host, port) {
    sidebarSelected = { host, port };
    pingHistory = [];

    const key = serverKey(host, port);
    const status = statusCache[key] || buildOfflineStatus(key, null);

    renderSidebarStaticInfo(host, port, status);
    updateSidebarPingBadge(status && status.online && typeof status.ping === "number" ? status.ping : null);
    sidebarPlayerList.innerHTML = '<div class="sidebar-player-empty">Memuat daftar player...</div>';
    sidebarPlayerCount.textContent = "";

    serverSidebar.classList.add("active");
    updateSelectedRowHighlight();
    updateSidebarRemoveButtonVisibility();
    renderArtwork();
    fetchAndCacheArtwork(host, port);

    setTimeout(() => {
      resizeSidebarCanvasIfNeeded();
      drawSidebarPingChart();
    }, 60);

    refreshSidebarData();
    startSidebarRefresh();
  }

  function closeServerSidebar() {
    sidebarSelected = null;
    pingHistory = [];
    updateSidebarPingBadge(null);
    stopSidebarRefresh();
    serverSidebar.classList.remove("active");
    updateSelectedRowHighlight();
  }

  function updateSidebarRemoveButtonVisibility() {
    if (!sidebarSelected) {
      sidebarRemoveBtn.style.display = "none";
      return;
    }
    const isFavorite = savedServers.some(
      (item) => item.host === sidebarSelected.host && item.port === sidebarSelected.port
    );
    sidebarRemoveBtn.style.display = isFavorite ? "flex" : "none";
  }

  sidebarCloseBtn.addEventListener("click", closeServerSidebar);

  sidebarConnectBtn.addEventListener("click", () => {
    if (!sidebarSelected) return;
    const key = serverKey(sidebarSelected.host, sidebarSelected.port);
    openConnectModalFor(sidebarSelected.host, sidebarSelected.port, statusCache[key]);
  });

  sidebarRemoveBtn.addEventListener("click", async () => {
    if (!sidebarSelected) return;
    const { host, port } = sidebarSelected;

    sidebarRemoveBtn.disabled = true;
    try {
      await window.sampLauncher.removeServer(host, port);
      showToast("Server dihapus dari daftar", "success");
      closeServerSidebar();
      await loadServers();
    } catch (err) {
      showToast("Gagal menghapus server: " + err.message, "error");
    } finally {
      sidebarRemoveBtn.disabled = false;
    }
  });

  function showAddServerError(message) {
    addServerErrorMessage.textContent = message;
    addServerErrorMessage.classList.add("show");
  }

  function clearAddServerError() {
    addServerErrorMessage.textContent = "";
    addServerErrorMessage.classList.remove("show");
  }

  function openAddServerModal() {
    addServerIpInput.value = "";
    clearAddServerError();
    addServerModalOverlay.classList.add("active");
    setTimeout(() => addServerIpInput.focus(), 150);
  }

  function closeAddServerModal() {
    addServerModalOverlay.classList.remove("active");
    clearAddServerError();
  }

  async function handleAddServer() {
    const rawInput = addServerIpInput.value.trim();

    if (!rawInput) {
      showAddServerError("IP/Host server tidak boleh kosong");
      return;
    }

    let host = rawInput;
    let port = 7777;

    const lastColonIndex = rawInput.lastIndexOf(":");
    if (lastColonIndex !== -1) {
      host = rawInput.substring(0, lastColonIndex).trim();
      const portRaw = rawInput.substring(lastColonIndex + 1).trim();
      port = Number(portRaw);
      if (!/^\d+$/.test(portRaw) || port <= 0 || port > 65535) {
        showAddServerError("Port tidak valid (1-65535)");
        return;
      }
    }

    if (!host) {
      showAddServerError("IP/Host server tidak boleh kosong");
      return;
    }

    clearAddServerError();
    addServerConfirmBtn.disabled = true;
    addServerConfirmBtn.textContent = "Mengecek...";

    try {
      const result = await window.sampLauncher.addServer(host, port);

      if (result && result.success) {
        showToast("Server berhasil ditambahkan", "success");
        closeAddServerModal();
        await loadServers();
      } else {
        showAddServerError(result && result.message ? result.message : "Gagal menambahkan server");
      }
    } catch (err) {
      showAddServerError("Terjadi kesalahan: " + err.message);
    } finally {
      addServerConfirmBtn.disabled = false;
      addServerConfirmBtn.textContent = "Add";
    }
  }

  function openConnectModalFor(host, port, status) {
    selectedServer = { host: host, port: port, status: status };
    modalServerIpEl.textContent = host + ":" + port;
    renderArtwork();
    fetchAndCacheArtwork(host, port);
    openModal();
  }

  async function openModal() {
    clearError();
    modalOverlay.classList.add("active");

    usernameInput.value = "";
    try {
      const settings = await window.sampLauncher.getSettings();
      const srvKey = selectedServer ? (selectedServer.host + ":" + selectedServer.port) : "";
      const serverUsernames = settings && settings.serverUsernames ? settings.serverUsernames : {};
      const savedName = (srvKey && serverUsernames[srvKey]) ? serverUsernames[srvKey] : (settings && settings.lastUsername ? settings.lastUsername : "");
      if (savedName) {
        usernameInput.value = savedName;
      }
      if (settings && settings.lastSampVersion) {
        sampVersionSelect.value = settings.lastSampVersion;
      }
    } catch (err) {
    }

    setTimeout(() => {
      usernameInput.focus();
      usernameInput.select();
    }, 150);
  }

  function closeModal() {
    modalOverlay.classList.remove("active");
    clearError();
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add("show");
    usernameInput.classList.add("input-error");
  }

  function clearError() {
    errorMessage.textContent = "";
    errorMessage.classList.remove("show");
    usernameInput.classList.remove("input-error");
  }

  function showSettingsError(message) {
    settingsErrorMessage.textContent = message;
    settingsErrorMessage.classList.add("show");
  }

  function clearSettingsError() {
    settingsErrorMessage.textContent = "";
    settingsErrorMessage.classList.remove("show");
  }

  const REPAIR_ICON_OK =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const REPAIR_ICON_MISSING =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const REPAIR_ICON_LOADING =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  let repairFileStates = {};

  function renderRepairFileList(items) {
    if (repairFileList) {
      repairFileList.innerHTML = "";
    }
    const hasMissing = (items || []).some(function (i) { return i.missing; });
    if (repairStatusText) {
      if (hasMissing) {
        repairStatusText.textContent = "Beberapa modul perlu diperbaiki";
        repairStatusText.classList.add("warning");
      } else {
        repairStatusText.textContent = "Semua komponen sistem siap";
        repairStatusText.classList.remove("warning");
      }
    }
    if (repairBtn) {
      repairBtn.classList.toggle("btn-repair--warning", hasMissing);
      repairBtn.textContent = hasMissing ? "Perbaiki" : "Cek & Repair";
      repairBtn.disabled = false;
    }
  }

  async function checkRepairStatus(silent) {
    if (!window.sampLauncher || !window.sampLauncher.checkRepair) return;
    try {
      const items = await window.sampLauncher.checkRepair();
      renderRepairFileList(items);
    } catch (err) {
      if (!silent) showToast("Gagal memeriksa komponen: " + err.message, "error");
    }
  }

  async function handleRepair() {
    if (!window.sampLauncher || !window.sampLauncher.repairLauncher) return;
    if (repairBtn) {
      repairBtn.disabled = true;
      repairBtn.textContent = "Memperbaiki...";
    }
    if (repairStatusText) {
      repairStatusText.textContent = "Sedang memulihkan komponen...";
    }
    try {
      const result = await window.sampLauncher.repairLauncher();
      if (result && result.success) {
        if (result.nothingMissing) {
          showToast("Semua komponen launcher sudah lengkap.", "success");
        } else {
          showToast(result.message || "Repair selesai.", "success");
        }
      } else {
        showToast((result && result.message) || "Repair gagal.", "error");
      }
    } catch (err) {
      showToast("Terjadi kesalahan saat repair: " + err.message, "error");
    } finally {
      await checkRepairStatus(true);
    }
  }

  if (repairBtn) {
    repairBtn.addEventListener("click", handleRepair);
  }

  if (window.sampLauncher && typeof window.sampLauncher.onRepairProgress === "function") {
    window.sampLauncher.onRepairProgress(function (data) {
      if (!data) return;

      if (repairModalProgressFill && typeof data.percent === "number") {
        repairModalProgressFill.style.width = data.percent + "%";
      }
      if (repairModalPercentText && typeof data.percent === "number") {
        repairModalPercentText.textContent = data.percent + "%";
      }
      if (repairModalStatusText) {
        repairModalStatusText.textContent = "Mengunduh komponen launcher...";
      }
    });
  }

  let pendingRepairCallback = null;

  function renderRepairModalFileList(items) {
    if (!repairModalFileList) return;
    repairModalFileList.innerHTML = "";
  }

  function openRepairModal(missingItems, onRepairedCallback) {
    pendingRepairCallback = typeof onRepairedCallback === "function" ? onRepairedCallback : null;
    renderRepairModalFileList(missingItems);

    if (repairModalProgressWrap) repairModalProgressWrap.style.display = "none";
    if (repairModalProgressFill) repairModalProgressFill.style.width = "0%";
    if (repairModalStatusText) repairModalStatusText.textContent = "Mengunduh...";
    if (repairModalPercentText) repairModalPercentText.textContent = "0%";

    if (repairModalCancelBtn) repairModalCancelBtn.disabled = false;
    if (repairModalConfirmBtn) {
      repairModalConfirmBtn.disabled = false;
      repairModalConfirmBtn.textContent = "Install & Repair";
    }

    if (repairModalOverlay) repairModalOverlay.classList.add("active");
  }

  function closeRepairModal() {
    if (repairModalOverlay) repairModalOverlay.classList.remove("active");
    pendingRepairCallback = null;
  }

  async function handleConfirmRepairModal() {
    if (!window.sampLauncher || !window.sampLauncher.repairLauncher) return;

    if (repairModalCancelBtn) repairModalCancelBtn.disabled = true;
    if (repairModalConfirmBtn) {
      repairModalConfirmBtn.disabled = true;
      repairModalConfirmBtn.textContent = "Mengunduh...";
    }
    if (repairModalProgressWrap) repairModalProgressWrap.style.display = "flex";
    if (repairModalProgressFill) repairModalProgressFill.style.width = "0%";

    try {
      const result = await window.sampLauncher.repairLauncher();
      if (result && result.success) {
        showToast("Komponen launcher berhasil diinstall & diperbaiki!", "success");
        const cb = pendingRepairCallback;
        closeRepairModal();
        if (cb) {
          cb();
        }
      } else {
        showToast((result && result.message) || "Repair gagal.", "error");
        if (repairModalCancelBtn) repairModalCancelBtn.disabled = false;
        if (repairModalConfirmBtn) {
          repairModalConfirmBtn.disabled = false;
          repairModalConfirmBtn.textContent = "Coba Lagi";
        }
      }
    } catch (err) {
      showToast("Terjadi kesalahan saat repair: " + err.message, "error");
      if (repairModalCancelBtn) repairModalCancelBtn.disabled = false;
      if (repairModalConfirmBtn) {
        repairModalConfirmBtn.disabled = false;
        repairModalConfirmBtn.textContent = "Coba Lagi";
      }
    } finally {
      checkRepairStatus(true);
    }
  }

  if (repairModalCancelBtn) {
    repairModalCancelBtn.addEventListener("click", closeRepairModal);
  }

  if (repairModalConfirmBtn) {
    repairModalConfirmBtn.addEventListener("click", handleConfirmRepairModal);
  }

  let currentLanguage = "id";

  const I18N = {
    id: {
      topSubtitle: "Klik salah satu server untuk connect",
      tabFavorite: "Favorite",
      tabRecommended: "Rekomendasi",
      tabMods: "Mods",
      tabChatlog: "Chatlog",
      tabsHint: "Klik 1x untuk lihat detail · Klik 2x untuk connect",
      thName: "Nama Server",
      thVersion: "Version",
      thGamemode: "Gamemode",
      thPlayers: "Players",
      thPing: "Ping",
      thLock: "Lock",
      emptyState: "Belum ada server ditambahkan.\nKlik ikon \"+\" di pojok kanan atas untuk menambahkan server.",
      settingsTitle: "Pengaturan Launcher",
      settingsSubtitle: "Kelola folder game, bahasa, dan pemeliharaan launcher",
      settingsTabGeneral: "Umum",
      settingsTabLanguage: "Bahasa",
      settingsTabSecurity: "Keamanan",
      settingsTabMaintenance: "Pemeliharaan",
      securityTitle: "Pemindai Keamanan GTA SA",
      securityIdle: "Periksa keylogger & webhook mencurigakan di folder GTA SA",
      securityScanBtn: "Scan Sekarang",
      securityScanning: "Memindai...",
      securityClean: "Aman — tidak ditemukan keylogger atau webhook mencurigakan.",
      securityFound: "Ditemukan {count} file mencurigakan ({scanned} diperiksa).",
      securityOpenLoc: "Lokasi",
      securityQuarantine: "Karantina",
      securityDelete: "Hapus",
      securityQuarantined: "File dipindahkan ke karantina",
      securityDeleted: "File mencurigakan berhasil dihapus",
      securityConfirmDelete: "Hapus permanen file ini?",
      securityNoDir: "Atur folder GTA SA terlebih dahulu",
      settingsDirLabel: "Folder GTA San Andreas",
      settingsDirPlaceholder: "Pilih folder yang berisi gta_sa.exe",
      settingsLangLabel: "Pilih Bahasa",
      repairTitle: "Integritas Komponen",
      repairReady: "Semua komponen launcher siap",
      repairBtn: "Periksa & Perbaiki",
      settingsCancel: "Batal",
      settingsSave: "Simpan",
      settingsSaving: "Menyimpan...",
      settingsSaved: "Directory GTA SA berhasil disimpan",
      settingsDirMissing: "Directory GTA SA belum dipilih",
      langChanged: "Bahasa diubah ke Bahasa Indonesia",
      themeToLight: "Ganti ke Mode Terang",
      themeToDark: "Ganti ke Mode Gelap",
      addServerTitle: "Tambah Server",
      addServerSubtitle: "Masukkan IP dan Port server SA-MP",
      addServerCancel: "Cancel",
      addServerConfirm: "Add",
      connectTitle: "Connect Server",
      connectCancel: "Cancel",
      connectBtn: "Connect",
      passwordTitle: "Password Server",
      passwordCancel: "Cancel",
      passwordConnect: "Connect",
      updateTitle: "Update Tersedia",
      updateLater: "Nanti",
      updateDownload: "Download"
    },
    en: {
      topSubtitle: "Click a server to connect",
      tabFavorite: "Favorites",
      tabRecommended: "Recommended",
      tabMods: "Mods",
      tabChatlog: "Chatlog",
      tabsHint: "Single-click for details · Double-click to connect",
      thName: "Server Name",
      thVersion: "Version",
      thGamemode: "Gamemode",
      thPlayers: "Players",
      thPing: "Ping",
      thLock: "Lock",
      emptyState: "No servers added yet.\nClick the \"+\" icon in the top-right corner to add a server.",
      settingsTitle: "Launcher Settings",
      settingsSubtitle: "Manage game folder, language, and launcher maintenance",
      settingsTabGeneral: "General",
      settingsTabLanguage: "Language",
      settingsTabSecurity: "Security",
      settingsTabMaintenance: "Maintenance",
      securityTitle: "GTA SA Security Scanner",
      securityIdle: "Check for keyloggers & suspicious webhooks in your GTA SA folder",
      securityScanBtn: "Scan Now",
      securityScanning: "Scanning...",
      securityClean: "Clean — no keyloggers or suspicious webhooks found.",
      securityFound: "Found {count} suspicious file(s) ({scanned} scanned).",
      securityOpenLoc: "Show Folder",
      securityQuarantine: "Quarantine",
      securityDelete: "Delete",
      securityQuarantined: "File moved to quarantine",
      securityDeleted: "Suspicious file deleted",
      securityConfirmDelete: "Permanently delete this file?",
      securityNoDir: "Please set your GTA SA folder first",
      settingsDirLabel: "GTA San Andreas Folder",
      settingsDirPlaceholder: "Select the folder containing gta_sa.exe",
      settingsLangLabel: "Choose Language",
      repairTitle: "Component Integrity",
      repairReady: "All launcher components are ready",
      repairBtn: "Check & Repair",
      settingsCancel: "Cancel",
      settingsSave: "Save",
      settingsSaving: "Saving...",
      settingsSaved: "GTA SA directory saved",
      settingsDirMissing: "GTA SA directory is not selected",
      langChanged: "Language changed to English",
      themeToLight: "Switch to Light Mode",
      themeToDark: "Switch to Dark Mode",
      addServerTitle: "Add Server",
      addServerSubtitle: "Enter the SA-MP server IP and Port",
      addServerCancel: "Cancel",
      addServerConfirm: "Add",
      connectTitle: "Connect Server",
      connectCancel: "Cancel",
      connectBtn: "Connect",
      passwordTitle: "Server Password",
      passwordCancel: "Cancel",
      passwordConnect: "Connect",
      updateTitle: "Update Available",
      updateLater: "Later",
      updateDownload: "Download"
    }
  };

  function t(key) {
    const dict = I18N[currentLanguage] || I18N.id;
    return dict[key] || I18N.id[key] || key;
  }

  function switchSettingsTab(tabName) {
    settingsTabBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-settings-tab") === tabName);
    });
    settingsTabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.getAttribute("data-settings-panel") === tabName);
    });
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function applyLanguage(lang) {
    currentLanguage = lang === "en" ? "en" : "id";
    document.documentElement.lang = currentLanguage;

    const topSubtitle = document.querySelector(".top-left-info__subtitle");
    if (topSubtitle) topSubtitle.textContent = t("topSubtitle");

    const tabMap = {
      favorite: "tabFavorite",
      recommended: "tabRecommended",
      mods: "tabMods",
      chatlog: "tabChatlog"
    };
    document.querySelectorAll(".servers-tab-btn").forEach((btn) => {
      const key = tabMap[btn.getAttribute("data-tab")];
      if (key) btn.textContent = t(key);
    });
    setText("servers-tabs-hint", t("tabsHint"));

    const thMap = {
      name: "thName",
      version: "thVersion",
      gamemode: "thGamemode",
      players: "thPlayers",
      ping: "thPing",
      locked: "thLock"
    };
    sortableHeaders.forEach((th) => {
      const key = thMap[th.getAttribute("data-sort-key")];
      const arrow = th.querySelector(".sort-arrow");
      if (key && arrow) {
        th.firstChild.textContent = t(key);
      }
    });

    setText("settings-modal-title", t("settingsTitle"));
    setText("settings-modal-subtitle", t("settingsSubtitle"));
    setText("settings-tab-general", t("settingsTabGeneral"));
    setText("settings-tab-language", t("settingsTabLanguage"));
    setText("settings-tab-security", t("settingsTabSecurity"));
    setText("settings-tab-maintenance", t("settingsTabMaintenance"));
    setText("security-title-text", t("securityTitle"));
    if (securityScanBtn && !securityScanBtn.disabled) {
      securityScanBtn.textContent = t("securityScanBtn");
    }
    if (securityStatusText && !lastSecurityFindings) {
      securityStatusText.textContent = t("securityIdle");
    }
    setText("settings-dir-label", t("settingsDirLabel"));
    directoryInput.placeholder = t("settingsDirPlaceholder");
    setText("settings-lang-label", t("settingsLangLabel"));
    setText("repair-title-text", t("repairTitle"));
    repairBtn.textContent = t("repairBtn");
    settingsCancelBtn.textContent = t("settingsCancel");
    if (!settingsSaveBtn.disabled) settingsSaveBtn.textContent = t("settingsSave");

    langOptionBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === currentLanguage);
    });

    if (themeToggleBtn) {
      themeToggleBtn.title = document.body.classList.contains("theme-light") ? t("themeToDark") : t("themeToLight");
    }

    const addModalTitle = document.querySelector("#add-server-modal-overlay .modal-title");
    const addModalSub = document.querySelector("#add-server-modal-overlay .modal-subtitle");
    if (addModalTitle) addModalTitle.textContent = t("addServerTitle");
    if (addModalSub) addModalSub.textContent = t("addServerSubtitle");
    addServerCancelBtn.textContent = t("addServerCancel");
    addServerConfirmBtn.textContent = t("addServerConfirm");

    const connModalTitle = document.querySelector("#modal-overlay .modal-title");
    if (connModalTitle) connModalTitle.textContent = t("connectTitle");
    cancelBtn.textContent = t("connectCancel");
    connectBtn.textContent = t("connectBtn");

    const pwdModalTitle = document.querySelector("#password-modal-overlay .modal-title");
    if (pwdModalTitle) pwdModalTitle.textContent = t("passwordTitle");
    passwordCancelBtn.textContent = t("passwordCancel");
    passwordConnectBtn.textContent = t("passwordConnect");

    const updModalTitle = document.querySelector("#update-modal-overlay .modal-title");
    if (updModalTitle) updModalTitle.textContent = t("updateTitle");
    setText("update-modal-later-btn", t("updateLater"));
    setText("update-modal-download-btn", t("updateDownload"));
  }

  async function selectLanguage(lang) {
    const normalized = lang === "en" ? "en" : "id";
    applyLanguage(normalized);
    showToast(t("langChanged"), "success");
    try {
      await window.sampLauncher.saveLanguage(normalized);
    } catch (err) {
    }
  }

  async function openSettingsModal() {
    clearSettingsError();
    switchSettingsTab("general");
    settingsModalOverlay.classList.add("active");
    checkRepairStatus(true);

    try {
      const settings = await window.sampLauncher.getSettings();
      directoryInput.value = settings && settings.gtaSaDirectory ? settings.gtaSaDirectory : "";
      applyLanguage(settings && settings.language === "en" ? "en" : "id");
    } catch (err) {
      showSettingsError("Gagal memuat pengaturan: " + err.message);
    }
  }

  function closeSettingsModal() {
    settingsModalOverlay.classList.remove("active");
    clearSettingsError();
  }

  async function handleBrowseDirectory() {
    try {
      const result = await window.sampLauncher.selectDirectory();
      if (!result.canceled && result.directory) {
        directoryInput.value = result.directory;
        clearSettingsError();
      }
    } catch (err) {
      showSettingsError("Gagal membuka dialog folder: " + err.message);
    }
  }

  async function handleSaveSettings() {
    const gtaSaDirectory = directoryInput.value.trim();

    if (!gtaSaDirectory) {
      showSettingsError(t("settingsDirMissing"));
      switchSettingsTab("general");
      return;
    }

    clearSettingsError();
    settingsSaveBtn.disabled = true;
    settingsSaveBtn.textContent = t("settingsSaving");

    try {
      const result = await window.sampLauncher.saveSettings(gtaSaDirectory);

      if (result && result.success) {
        showToast(result.message || t("settingsSaved"), "success");
        closeSettingsModal();
      } else {
        showSettingsError(result && result.message ? result.message : "Gagal menyimpan pengaturan");
      }
    } catch (err) {
      showSettingsError("Terjadi kesalahan: " + err.message);
    } finally {
      settingsSaveBtn.disabled = false;
      settingsSaveBtn.textContent = t("settingsSave");
    }
  }

  const MOON_ICON_PATH =
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
  const SUN_ICON_PATH =
    '<circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.55 1.55M18.25 18.25l1.55 1.55M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.55-1.55M18.25 5.75l1.55-1.55" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';

  const LOCK_ICON_LOCKED_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M8 11V7.5a4 4 0 0 1 8 0V11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="12" cy="15.3" r="1.4" fill="currentColor"/>' +
    "</svg>";

  const LOCK_ICON_UNLOCKED_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M8 11V7.5a4 4 0 0 1 7.6-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="12" cy="15.3" r="1.4" fill="currentColor"/>' +
    "</svg>";

  const LOCK_ICON_UNKNOWN_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M8 11V7.5a4 4 0 0 1 8 0V11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1.5 2.5"/>' +
    '<circle cx="12" cy="15.3" r="1.2" fill="currentColor"/>' +
    "</svg>";

  function applyTheme(theme) {
    if (theme === "light") {
      document.body.classList.add("theme-light");
      themeToggleIcon.innerHTML = SUN_ICON_PATH;
      themeToggleBtn.title = t("themeToDark");
    } else {
      document.body.classList.remove("theme-light");
      themeToggleIcon.innerHTML = MOON_ICON_PATH;
      themeToggleBtn.title = t("themeToLight");
    }
    renderArtwork();
    drawSidebarPingChart();
  }

  async function toggleTheme() {
    const nextTheme = document.body.classList.contains("theme-light") ? "dark" : "light";
    applyTheme(nextTheme);
    try {
      await window.sampLauncher.saveTheme(nextTheme);
    } catch (err) {
    }
  }

  async function initTheme() {
    try {
      const settings = await window.sampLauncher.getSettings();
      applyLanguage(settings && settings.language === "en" ? "en" : "id");
      applyTheme(settings && settings.theme === "light" ? "light" : "dark");
    } catch (err) {
      applyLanguage("id");
      applyTheme("dark");
    }
  }

  function showToast(message, type) {
    if (toastTimeout) {
      clearTimeout(toastTimeout);
    }
    toast.textContent = message;
    toast.className = "toast show " + (type || "");
    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 3200);
  }

  async function performLaunch(playerName, serverPassword, sampVersion, triggerBtn, triggerDefaultText, onFinishClose) {
    const status = selectedServer.status || {};

    triggerBtn.disabled = true;
    triggerBtn.textContent = "Menghubungkan...";

    try {
      const result = await window.sampLauncher.launchSamp(
        selectedServer.host,
        selectedServer.port,
        playerName,
        {
          serverName: status.name,
          onlinePlayers: status.onlineCount,
          maxPlayers: status.maxCount
        },
        serverPassword,
        sampVersion
      );

      if (result && result.success) {
        showToast(result.message || "SA-MP sedang dijalankan...", "success");
        onFinishClose();
        return true;
      }

      if (result && result.needsRepair) {
        onFinishClose();
        openRepairModal(result.missingComponents, function () {
          performLaunch(playerName, serverPassword, sampVersion, triggerBtn, triggerDefaultText, onFinishClose);
        });
        return false;
      }

      return { message: result && result.message ? result.message : "Gagal menjalankan SA-MP" };
    } catch (err) {
      return { message: "Terjadi kesalahan: " + err.message };
    } finally {
      triggerBtn.disabled = false;
      triggerBtn.textContent = triggerDefaultText;
    }
  }

  async function handleConnect() {
    if (!selectedServer) {
      showError("Pilih server dari daftar terlebih dahulu");
      return;
    }

    const playerName = usernameInput.value.trim();

    if (!playerName) {
      showError("Username tidak boleh kosong");
      return;
    }

    if (!NICKNAME_PATTERN.test(playerName)) {
      showError("Username hanya boleh huruf, angka, underscore, dan [ ], 3-20 karakter");
      return;
    }

    clearError();

    const status = selectedServer.status || {};
    const sampVersion = sampVersionSelect.value;

    if (status.locked === true) {
      pendingPlayerName = playerName;
      pendingSampVersion = sampVersion;
      closeModal();
      openPasswordModalFor(selectedServer.host, selectedServer.port);
      return;
    }

    const outcome = await performLaunch(playerName, "", sampVersion, connectBtn, "Connect", closeModal);
    if (outcome !== true && outcome) {
      showError(outcome.message);
    }
  }

  async function handlePasswordConnect() {
    if (!selectedServer) {
      showPasswordError("Pilih server dari daftar terlebih dahulu");
      return;
    }

    const serverPassword = serverPasswordInput.value;

    if (!serverPassword) {
      showPasswordError("Password server tidak boleh kosong");
      return;
    }

    clearPasswordError();

    const outcome = await performLaunch(pendingPlayerName, serverPassword, pendingSampVersion, passwordConnectBtn, "Connect", closePasswordModal);
    if (outcome !== true && outcome) {
      showPasswordError(outcome.message);
    }
  }

  function openPasswordModalFor(host, port) {
    passwordModalServerIpEl.textContent = host + ":" + port;
    serverPasswordInput.value = "";
    clearPasswordError();
    passwordModalOverlay.classList.add("active");
    setTimeout(() => serverPasswordInput.focus(), 150);
  }

  function closePasswordModal() {
    passwordModalOverlay.classList.remove("active");
    clearPasswordError();
    pendingPlayerName = "";
  }

  function showPasswordError(message) {
    passwordErrorMessage.textContent = message;
    passwordErrorMessage.classList.add("show");
    serverPasswordInput.classList.add("input-error");
  }

  function clearPasswordError() {
    passwordErrorMessage.textContent = "";
    passwordErrorMessage.classList.remove("show");
    serverPasswordInput.classList.remove("input-error");
  }

  cancelBtn.addEventListener("click", closeModal);
  connectBtn.addEventListener("click", handleConnect);

  passwordCancelBtn.addEventListener("click", closePasswordModal);
  passwordConnectBtn.addEventListener("click", handlePasswordConnect);

  serverPasswordInput.addEventListener("input", () => {
    if (serverPasswordInput.value) {
      clearPasswordError();
    }
  });

  serverPasswordInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handlePasswordConnect();
    }
  });

  passwordModalOverlay.addEventListener("click", (event) => {
    if (event.target === passwordModalOverlay) {
      closePasswordModal();
    }
  });

  settingsBtn.addEventListener("click", openSettingsModal);
  settingsCancelBtn.addEventListener("click", closeSettingsModal);
  browseBtn.addEventListener("click", handleBrowseDirectory);
  settingsSaveBtn.addEventListener("click", handleSaveSettings);

  addServerBtn.addEventListener("click", openAddServerModal);
  addServerCancelBtn.addEventListener("click", closeAddServerModal);
  addServerConfirmBtn.addEventListener("click", handleAddServer);

  addServerIpInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddServer();
    }
  });



  addServerModalOverlay.addEventListener("click", (event) => {
    if (event.target === addServerModalOverlay) {
      closeAddServerModal();
    }
  });

  function openUpdateModal(data) {
    pendingUpdateReleaseUrl = data && data.releaseUrl ? data.releaseUrl : "";
    updateModalLatestVersion.textContent = data && data.latestVersion ? data.latestVersion : "-";
    updateModalCurrentVersion.textContent = data && data.currentVersion ? data.currentVersion : "-";
    updateModalNotes.textContent = data && data.releaseNotes ? data.releaseNotes : "";
    updateModalOverlay.classList.add("active");
  }

  function closeUpdateModal() {
    updateModalOverlay.classList.remove("active");
  }

  updateModalLaterBtn.addEventListener("click", closeUpdateModal);

  updateModalDownloadBtn.addEventListener("click", async () => {
    if (!pendingUpdateReleaseUrl) {
      closeUpdateModal();
      return;
    }
    updateModalDownloadBtn.disabled = true;
    try {
      const result = await window.sampLauncher.openExternalUrl(pendingUpdateReleaseUrl);
      if (!result || !result.success) {
        showToast(result && result.message ? result.message : "Gagal membuka link download", "error");
      }
    } catch (err) {
      showToast("Gagal membuka link download: " + err.message, "error");
    } finally {
      updateModalDownloadBtn.disabled = false;
      closeUpdateModal();
    }
  });

  updateModalOverlay.addEventListener("click", (event) => {
    if (event.target === updateModalOverlay) {
      closeUpdateModal();
    }
  });

  if (window.sampLauncher.onUpdateAvailable) {
    window.sampLauncher.onUpdateAvailable(openUpdateModal);
  }

  discordServerBtn.addEventListener("click", async () => {
    try {
      const result = await window.sampLauncher.openDiscordServer();
      if (!result || !result.success) {
        showToast(result && result.message ? result.message : "Gagal membuka Discord", "error");
      }
    } catch (err) {
      showToast("Gagal membuka Discord: " + err.message, "error");
    }
  });

  settingsModalOverlay.addEventListener("click", (event) => {
    if (event.target === settingsModalOverlay) {
      closeSettingsModal();
    }
  });

  usernameInput.addEventListener("input", () => {
    if (usernameInput.value.trim()) {
      clearError();
    }
  });

  usernameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleConnect();
    }
  });

  modalOverlay.addEventListener("click", (event) => {
    if (event.target === modalOverlay) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    if (modalOverlay.classList.contains("active")) {
      closeModal();
    }
    if (passwordModalOverlay.classList.contains("active")) {
      closePasswordModal();
    }
    if (settingsModalOverlay.classList.contains("active")) {
      closeSettingsModal();
    }
    if (addServerModalOverlay.classList.contains("active")) {
      closeAddServerModal();
    }
    if (updateModalOverlay.classList.contains("active")) {
      closeUpdateModal();
    }
  });

  let isSecurityScanning = false;
  let lastSecurityFindings = null;
  let lastSecurityScannedCount = 0;

  function updateSecurityStatusSummary() {
    if (!securityStatusText || !lastSecurityFindings) return;
    if (lastSecurityFindings.length === 0) {
      securityStatusText.textContent = t("securityClean");
      securityStatusText.classList.remove("warning");
    } else {
      securityStatusText.textContent = t("securityFound")
        .replace("{count}", String(lastSecurityFindings.length))
        .replace("{scanned}", String(lastSecurityScannedCount));
      securityStatusText.classList.add("warning");
    }
  }

  function renderSecurityFindings(findings) {
    if (!securityResultsList) return;
    securityResultsList.innerHTML = "";
    securityResultsList.style.display = "flex";

    if (!findings || findings.length === 0) {
      const cleanEl = document.createElement("div");
      cleanEl.className = "security-clean-state";
      cleanEl.textContent = t("securityClean");
      securityResultsList.appendChild(cleanEl);
      return;
    }

    findings.forEach((item) => {
      const card = document.createElement("div");
      card.className = "security-finding-item";

      const header = document.createElement("div");
      header.className = "security-finding-header";

      const nameEl = document.createElement("span");
      nameEl.className = "security-finding-name";
      nameEl.textContent = item.fileName;
      nameEl.title = item.relativePath;

      const badge = document.createElement("span");
      const sev = item.severity === "high" ? "high" : "medium";
      badge.className = "security-badge security-badge--" + sev;
      badge.textContent = sev;

      header.appendChild(nameEl);
      header.appendChild(badge);

      const pathEl = document.createElement("div");
      pathEl.className = "security-finding-path";
      pathEl.textContent = item.relativePath;

      const reasonsEl = document.createElement("div");
      reasonsEl.className = "security-finding-reasons";
      reasonsEl.textContent = Array.isArray(item.reasons) ? item.reasons.join(" · ") : "";

      const actions = document.createElement("div");
      actions.className = "security-finding-actions";

      const locBtn = document.createElement("button");
      locBtn.type = "button";
      locBtn.className = "security-action-btn";
      locBtn.textContent = t("securityOpenLoc");
      locBtn.addEventListener("click", async () => {
        await window.sampLauncher.openFileLocation(item.filePath);
      });

      const qBtn = document.createElement("button");
      qBtn.type = "button";
      qBtn.className = "security-action-btn";
      qBtn.textContent = t("securityQuarantine");
      qBtn.addEventListener("click", async () => {
        qBtn.disabled = true;
        const res = await window.sampLauncher.quarantineSecurityFile(item.filePath);
        if (res && res.success) {
          lastSecurityFindings = lastSecurityFindings.filter((f) => f.filePath !== item.filePath);
          updateSecurityStatusSummary();
          renderSecurityFindings(lastSecurityFindings);
          showToast(t("securityQuarantined"), "success");
        } else {
          qBtn.disabled = false;
          showToast((res && res.message) || "Failed", "error");
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "security-action-btn security-action-btn--danger";
      delBtn.textContent = t("securityDelete");
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(t("securityConfirmDelete") + "\n\n" + item.relativePath)) return;
        delBtn.disabled = true;
        const res = await window.sampLauncher.deleteSecurityFile(item.filePath);
        if (res && res.success) {
          lastSecurityFindings = lastSecurityFindings.filter((f) => f.filePath !== item.filePath);
          updateSecurityStatusSummary();
          renderSecurityFindings(lastSecurityFindings);
          showToast(t("securityDeleted"), "success");
        } else {
          delBtn.disabled = false;
          showToast((res && res.message) || "Failed", "error");
        }
      });

      actions.appendChild(locBtn);
      actions.appendChild(qBtn);
      actions.appendChild(delBtn);

      card.appendChild(header);
      card.appendChild(pathEl);
      card.appendChild(reasonsEl);
      card.appendChild(actions);
      securityResultsList.appendChild(card);
    });
  }

  async function runSecurityScan() {
    if (isSecurityScanning) return;
    isSecurityScanning = true;
    securityScanBtn.disabled = true;
    securityScanBtn.textContent = t("securityScanning");
    securityStatusText.textContent = t("securityScanning");
    securityStatusText.classList.remove("warning");
    securityProgressWrap.style.display = "block";
    securityProgressFill.style.width = "0%";
    securityProgressPercent.textContent = "0%";
    securityProgressFile.textContent = "...";
    securityResultsList.style.display = "none";

    try {
      const result = await window.sampLauncher.scanSecurity();
      if (!result || !result.success) {
        lastSecurityFindings = null;
        securityStatusText.textContent = (result && result.message) || t("securityNoDir");
        securityStatusText.classList.add("warning");
        showToast((result && result.message) || t("securityNoDir"), "error");
        return;
      }
      lastSecurityFindings = Array.isArray(result.findings) ? result.findings : [];
      lastSecurityScannedCount = typeof result.scannedFiles === "number" ? result.scannedFiles : 0;
      updateSecurityStatusSummary();
      renderSecurityFindings(lastSecurityFindings);
    } catch (err) {
      securityStatusText.textContent = err.message;
      securityStatusText.classList.add("warning");
    } finally {
      isSecurityScanning = false;
      securityScanBtn.disabled = false;
      securityScanBtn.textContent = t("securityScanBtn");
      securityProgressWrap.style.display = "none";
    }
  }

  if (securityScanBtn) {
    securityScanBtn.addEventListener("click", runSecurityScan);
  }
  if (window.sampLauncher && typeof window.sampLauncher.onSecurityScanProgress === "function") {
    window.sampLauncher.onSecurityScanProgress((data) => {
      if (!isSecurityScanning || !data) return;
      const pct = typeof data.percent === "number" ? data.percent : 0;
      securityProgressFill.style.width = pct + "%";
      securityProgressPercent.textContent = pct + "%";
      if (data.file) securityProgressFile.textContent = data.file;
    });
  }

  themeToggleBtn.addEventListener("click", toggleTheme);
  settingsTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      switchSettingsTab(btn.getAttribute("data-settings-tab"));
    });
  });
  langOptionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectLanguage(btn.getAttribute("data-lang"));
    });
  });

  function updateSortArrows() {
    sortableHeaders.forEach((th) => {
      const key = th.getAttribute("data-sort-key");
      const arrow = th.querySelector(".sort-arrow");
      if (key === currentSortKey) {
        th.classList.add("sort-active");
        arrow.textContent = currentSortDirection === "asc" ? "▲" : "▼";
      } else {
        th.classList.remove("sort-active");
        arrow.textContent = "";
      }
    });
  }

  let isCleoDownloading = false;

  function setCleoProgress(percent, label) {
    const clampedPercent = Math.max(0, Math.min(100, typeof percent === "number" ? percent : 0));
    cleoProgressWrapper.classList.add("active");
    cleoProgressFill.style.width = clampedPercent + "%";
    cleoProgressLabel.textContent = label || clampedPercent + "%";
  }

  function hideCleoProgress() {
    cleoProgressWrapper.classList.remove("active");
    cleoProgressFill.style.width = "0%";
    cleoProgressLabel.textContent = "0%";
  }

  async function refreshCleoStatus() {
    if (isCleoDownloading) {
      return;
    }
    try {
      const result = await window.sampLauncher.checkCleoInstalled();

      if (!result || !result.gtaSaDirectory) {
        cleoDownloadBtn.disabled = true;
        cleoDownloadBtn.textContent = "Atur Directory GTA SA Dulu";
        cleoDownloadBtn.classList.remove("mod-card__btn--installed");
        return;
      }

      if (result.installed) {
        cleoDownloadBtn.disabled = true;
        cleoDownloadBtn.textContent = "✓ Terinstall";
        cleoDownloadBtn.classList.add("mod-card__btn--installed");
      } else {
        cleoDownloadBtn.disabled = false;
        cleoDownloadBtn.textContent = "Download";
        cleoDownloadBtn.classList.remove("mod-card__btn--installed");
      }
    } catch (err) {
      cleoDownloadBtn.disabled = false;
      cleoDownloadBtn.textContent = "Download";
      cleoDownloadBtn.classList.remove("mod-card__btn--installed");
    }
  }

  async function handleDownloadCleo() {
    if (isCleoDownloading) {
      return;
    }

    isCleoDownloading = true;
    cleoDownloadBtn.disabled = true;
    cleoDownloadBtn.textContent = "Menyiapkan...";
    setCleoProgress(0, "Memulai download...");

    try {
      const result = await window.sampLauncher.downloadCleo();

      if (result && result.success) {
        if (result.alreadyInstalled) {
          showToast("CLEO 4 sudah terinstall di directory GTA SA kamu", "success");
        } else {
          showToast("CLEO 4 berhasil didownload dan diinstall", "success");
        }
      } else {
        showToast((result && result.message) || "Gagal mendownload CLEO 4", "error");
      }
    } catch (err) {
      showToast("Terjadi kesalahan: " + err.message, "error");
    } finally {
      isCleoDownloading = false;
      hideCleoProgress();
      await refreshCleoStatus();
    }
  }

  if (window.sampLauncher && typeof window.sampLauncher.onCleoDownloadProgress === "function") {
    window.sampLauncher.onCleoDownloadProgress((data) => {
      if (!data) {
        return;
      }

      if (data.stage === "downloading") {
        const percent = typeof data.percent === "number" ? data.percent : 0;
        const label = data.totalBytes ? percent + "%" : "Mengunduh...";
        setCleoProgress(percent, label);
      } else if (data.stage === "extracting") {
        setCleoProgress(100, "Mengekstrak file...");
      } else if (data.stage === "done") {
        setCleoProgress(100, "Selesai!");
      } else if (data.stage === "error") {
        setCleoProgress(0, "Gagal");
      }
    });
  }

  if (cleoDownloadBtn) {
    cleoDownloadBtn.addEventListener("click", handleDownloadCleo);
  }

  function createModDownloader(modId, btn, progressWrapper, progressFill, progressLabel, labelName) {
    let isDownloading = false;

    function setProgress(percent, label) {
      const clampedPercent = Math.max(0, Math.min(100, typeof percent === "number" ? percent : 0));
      progressWrapper.classList.add("active");
      progressFill.style.width = clampedPercent + "%";
      progressLabel.textContent = label || clampedPercent + "%";
    }

    function hideProgress() {
      progressWrapper.classList.remove("active");
      progressFill.style.width = "0%";
      progressLabel.textContent = "0%";
    }

    async function refresh() {
      if (isDownloading) {
        return;
      }
      try {
        const result = await window.sampLauncher.checkModInstalled(modId);

        if (!result || !result.gtaSaDirectory) {
          btn.disabled = true;
          btn.textContent = "Atur Directory GTA SA Dulu";
          btn.classList.remove("mod-card__btn--installed");
          return;
        }

        if (result.installed) {
          btn.disabled = true;
          btn.textContent = "✓ Terinstall";
          btn.classList.add("mod-card__btn--installed");
        } else {
          btn.disabled = false;
          btn.textContent = "Download";
          btn.classList.remove("mod-card__btn--installed");
        }
      } catch (err) {
        btn.disabled = false;
        btn.textContent = "Download";
        btn.classList.remove("mod-card__btn--installed");
      }
    }

    async function handleDownload() {
      if (isDownloading) {
        return;
      }

      isDownloading = true;
      btn.disabled = true;
      btn.textContent = "Menyiapkan...";
      setProgress(0, "Memulai download...");

      try {
        const result = await window.sampLauncher.downloadMod(modId);

        if (result && result.success) {
          if (result.alreadyInstalled) {
            showToast(labelName + " sudah terinstall di directory GTA SA kamu", "success");
          } else {
            showToast(labelName + " berhasil didownload dan diinstall", "success");
          }
        } else {
          showToast((result && result.message) || "Gagal mendownload " + labelName, "error");
        }
      } catch (err) {
        showToast("Terjadi kesalahan: " + err.message, "error");
      } finally {
        isDownloading = false;
        hideProgress();
        await refresh();
      }
    }

    if (window.sampLauncher && typeof window.sampLauncher.onModDownloadProgress === "function") {
      window.sampLauncher.onModDownloadProgress((data) => {
        if (!data || data.modId !== modId) {
          return;
        }

        if (data.stage === "downloading") {
          const percent = typeof data.percent === "number" ? data.percent : 0;
          const label = data.totalBytes ? percent + "%" : "Mengunduh...";
          setProgress(percent, label);
        } else if (data.stage === "extracting") {
          setProgress(100, "Mengekstrak file...");
        } else if (data.stage === "done") {
          setProgress(100, "Selesai!");
        } else if (data.stage === "error") {
          setProgress(0, "Gagal");
        }
      });
    }

    if (btn) {
      btn.addEventListener("click", handleDownload);
    }

    return { refresh: refresh };
  }

  const codsmpDownloader = createModDownloader(
    "codsmp",
    codsmpDownloadBtn,
    codsmpProgressWrapper,
    codsmpProgressFill,
    codsmpProgressLabel,
    "COD SMP"
  );

  const modloaderDownloader = createModDownloader(
    "modloader",
    modloaderDownloadBtn,
    modloaderProgressWrapper,
    modloaderProgressFill,
    modloaderProgressLabel,
    "ModLoader"
  );

  sortableHeaders.forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.getAttribute("data-sort-key");

      if (currentSortKey === key) {
        currentSortDirection = currentSortDirection === "asc" ? "desc" : "asc";
      } else {
        currentSortKey = key;
        currentSortDirection = key === "players" || key === "ping" ? "desc" : "asc";
      }

      updateSortArrows();
      renderServersTable();
    });
  });

  function updateChatlogStatusInfo() {
    if (!chatlogTextarea || !chatlogStatusInfo) return;
    const len = chatlogTextarea.value.length;
    const lines = chatlogTextarea.value ? chatlogTextarea.value.split("\n").length : 0;
    chatlogStatusInfo.textContent = len.toLocaleString("id-ID") + " karakter · " + lines.toLocaleString("id-ID") + " baris";
  }

  async function loadChatlog(isManualRefresh) {
    if (!chatlogTextarea) return;
    chatlogTextarea.placeholder = "Memuat chatlog...";
    try {
      const result = await window.sampLauncher.getChatlog();
      if (result && result.filePath) {
        chatlogPathLabel.textContent = result.filePath;
      }
      if (result && result.success) {
        chatlogTextarea.value = result.content || "";
        updateChatlogStatusInfo();
        setTimeout(() => {
          chatlogTextarea.scrollTop = chatlogTextarea.scrollHeight;
        }, 50);
        if (isManualRefresh) {
          showToast("Chatlog berhasil diperbarui", "success");
        }
      } else {
        chatlogTextarea.value = result && result.content ? result.content : "";
        updateChatlogStatusInfo();
        if (result && result.message) {
          showToast(result.message, "error");
        }
      }
    } catch (err) {
      showToast("Gagal memuat chatlog: " + err.message, "error");
    }
  }

  async function handleSaveChatlog() {
    if (!chatlogTextarea) return;
    chatlogSaveBtn.disabled = true;
    chatlogSaveBtn.textContent = "Menyimpan...";
    try {
      const result = await window.sampLauncher.saveChatlog(chatlogTextarea.value);
      if (result && result.success) {
        showToast(result.message || "Chatlog berhasil disimpan", "success");
        if (result.filePath) {
          chatlogPathLabel.textContent = result.filePath;
        }
      } else {
        showToast(result && result.message ? result.message : "Gagal menyimpan chatlog", "error");
      }
    } catch (err) {
      showToast("Gagal menyimpan chatlog: " + err.message, "error");
    } finally {
      chatlogSaveBtn.disabled = false;
      chatlogSaveBtn.innerHTML =
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="17 21 17 13 7 13 7 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<polyline points="7 3 7 8 15 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg><span>Save</span>';
    }
  }

  async function handleCopyChatlog() {
    if (!chatlogTextarea) return;
    try {
      const textToCopy = chatlogTextarea.value;
      await navigator.clipboard.writeText(textToCopy);
      showToast("Isi chatlog berhasil disalin ke clipboard", "success");
    } catch (err) {
      chatlogTextarea.select();
      document.execCommand("copy");
      showToast("Isi chatlog berhasil disalin ke clipboard", "success");
    }
  }

  async function handleOpenChatlogFolder() {
    try {
      const result = await window.sampLauncher.openChatlogFolder();
      if (!result || !result.success) {
        showToast((result && result.message) || "Gagal membuka folder chatlog", "error");
      }
    } catch (err) {
      showToast("Gagal membuka folder chatlog: " + err.message, "error");
    }
  }

  if (chatlogRefreshBtn) chatlogRefreshBtn.addEventListener("click", () => loadChatlog(true));
  if (chatlogSaveBtn) chatlogSaveBtn.addEventListener("click", handleSaveChatlog);
  if (chatlogCopyBtn) chatlogCopyBtn.addEventListener("click", handleCopyChatlog);
  if (chatlogFolderBtn) chatlogFolderBtn.addEventListener("click", handleOpenChatlogFolder);
  if (chatlogTextarea) chatlogTextarea.addEventListener("input", updateChatlogStatusInfo);

  function applyTabVisibility() {
    const isModsTab = currentTab === "mods";
    const isChatlogTab = currentTab === "chatlog";
    const isServerTab = !isModsTab && !isChatlogTab;

    modsPanel.classList.toggle("active", isModsTab);
    if (chatlogPanel) {
      chatlogPanel.classList.toggle("active", isChatlogTab);
    }
    serversTableWrapper.style.display = isServerTab ? "" : "none";
    if (serversTabsHint) {
      serversTabsHint.style.display = isServerTab ? "" : "none";
    }

    if (isModsTab || isChatlogTab) {
      closeServerSidebar();
    }

    if (isModsTab) {
      refreshCleoStatus();
      codsmpDownloader.refresh();
      modloaderDownloader.refresh();
    } else if (isChatlogTab) {
      loadChatlog(false);
    }
  }

  serversTabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.getAttribute("data-tab");
      if (tab === currentTab) {
        return;
      }
      currentTab = tab;
      serversTabButtons.forEach((otherBtn) => {
        otherBtn.classList.toggle("active", otherBtn === btn);
      });
      applyTabVisibility();
      if (currentTab !== "mods" && currentTab !== "chatlog") {
        renderServersTable();
      }
    });
  });

  function autoOpenFirstServerSidebar() {
    const list = getActiveServerList();
    if (list && list.length > 0) {
      const first = list[0];
      openServerSidebar(first.host, first.port);
    }
  }

  async function runStartupSequence() {
    const loadingScreen = document.getElementById("app-loading-screen");
    const barFill = document.getElementById("loading-bar-fill");
    const statusText = document.getElementById("loading-status-text");
    const percentText = document.getElementById("loading-status-percent");

    function setProgress(pct, message) {
      if (barFill) barFill.style.width = pct + "%";
      if (statusText && message) statusText.textContent = message;
      if (percentText) percentText.textContent = pct + "%";
    }

    setProgress(15, "Membaca pengaturan...");
    await initTheme();
    await new Promise((r) => setTimeout(r, 120));

    setProgress(30, "Memvalidasi resource...");
    try {
      const repairItems = await window.sampLauncher.checkRepair();
      const missingItems = Array.isArray(repairItems) ? repairItems.filter((item) => item.missing) : [];
      if (missingItems.length > 0) {
        let isStartupRepairing = true;
        window.sampLauncher.onRepairProgress((data) => {
          if (!isStartupRepairing || !data) return;
          if (data.stage === "downloading") {
            const p = typeof data.percent === "number" ? data.percent : 0;
            setProgress(30 + Math.round(p * 0.3), "Mengunduh " + data.label + " (" + p + "%)...");
          } else if (data.stage === "done") {
            setProgress(60, data.label + " selesai diunduh.");
          }
        });
        const repairRes = await window.sampLauncher.repairLauncher();
        isStartupRepairing = false;
        if (!repairRes || !repairRes.success) {
          setProgress(60, "Sebagian resource gagal diunduh, melanjutkan...");
          await new Promise((r) => setTimeout(r, 300));
        }
      } else {
        setProgress(60, "Resource tervalidasi!");
      }
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 150));

    setProgress(70, "Menyinkronkan daftar server...");
    await loadServers();
    await new Promise((r) => setTimeout(r, 150));

    setProgress(85, "Mengecek konektivitas & ping...");
    try {
      await refreshAllServerStatuses();
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 180));

    setProgress(95, "Menyiapkan tampilan...");
    await new Promise((r) => setTimeout(r, 120));

    setProgress(100, "Siap!");
    await new Promise((r) => setTimeout(r, 180));

    try {
      await window.sampLauncher.finishSplash();
    } catch (e) {}

    if (loadingScreen) {
      loadingScreen.classList.add("fade-out");
      setTimeout(() => {
        loadingScreen.style.display = "none";
      }, 480);
    }

    autoOpenFirstServerSidebar();
  }

  runStartupSequence();
  setInterval(refreshAllServerStatuses, STATUS_REFRESH_INTERVAL_MS);
})();