// Ganti loading screen GTA SA (models/txd/LOADSCS.txd) dengan gambar SA:MP World.
// Piksel tiap tekstur DXT1 diganti di tempat. File asli di-backup dan bisa dipulihkan.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const hash = (buf) => crypto.createHash("sha1").update(buf).digest("hex");
const rgb565 = (r, g, b) => ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);

function encodeDxt1(rgb, w, h) {
  const out = Buffer.alloc(Math.ceil(w / 4) * Math.ceil(h / 4) * 8);
  let o = 0;
  for (let by = 0; by < h; by += 4) {
    for (let bx = 0; bx < w; bx += 4, o += 8) {
      const px = [];
      for (let i = 0; i < 16; i++) {
        const s = (Math.min(h - 1, by + (i >> 2)) * w + Math.min(w - 1, bx + (i & 3))) * 3;
        px.push([rgb[s], rgb[s + 1], rgb[s + 2]]);
      }
      const lum = (p) => p[0] * 2 + p[1] * 5 + p[2];
      const sorted = px.slice().sort((a, b) => lum(a) - lum(b));
      let c0 = rgb565(...sorted[15]), c1 = rgb565(...sorted[0]);
      if (c0 < c1) [c0, c1] = [c1, c0];
      const un = (c) => [(c >> 11) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31];
      const a = un(c0), b = un(c1);
      const pal = [a, b, a.map((v, i) => (2 * v + b[i]) / 3), a.map((v, i) => (v + 2 * b[i]) / 3)];
      let bits = 0;
      if (c0 !== c1) {
        px.forEach((p, i) => {
          const d = pal.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
          bits |= d.indexOf(Math.min(...d)) << (i * 2);
        });
      }
      out.writeUInt16LE(c0, o); out.writeUInt16LE(c1, o + 2); out.writeUInt32LE(bits >>> 0, o + 4);
    }
  }
  return out;
}

// Ganti piksel di tempat: header, ukuran, mipmap, dan format tiap tekstur tetap sama dengan file asli
// (log user: semua tekstur DXT1 D3D9, 1 level), sehingga file hasil tidak berbeda struktur dari aslinya.
function rebuildTxd(source, render) {
  if (source.length < 12 || source.readUInt32LE(0) !== 0x16) throw new Error("Bukan file TXD");
  const buf = Buffer.from(source);
  const end = Math.min(buf.length, 12 + buf.readUInt32LE(4));
  const memo = new Map();
  const cached = (w, h) => { const k = w + "x" + h; if (!memo.has(k)) memo.set(k, render(w, h)); return memo.get(k); };
  const signatures = new Map();
  let replaced = 0;
  for (let pos = 12; pos + 12 <= end; pos += 12 + buf.readUInt32LE(pos + 4)) {
    if (buf.readUInt32LE(pos) !== 0x15) continue;
    const s = pos + 24;
    const platform = buf.readUInt32LE(s);
    const width = buf.readUInt16LE(s + 80), height = buf.readUInt16LE(s + 82);
    const mips = buf[s + 85], fourcc = buf.toString("latin1", s + 76, s + 80);
    const sig = "platform " + platform + " " + fourcc.replace(/[^\x20-\x7e]/g, "?") + " raster=0x" + buf.readUInt32LE(s + 72).toString(16)
      + " " + width + "x" + height + " mip=" + mips + " flags=" + buf[s + 87];
    signatures.set(sig, (signatures.get(sig) || 0) + 1);
    if (platform !== 9 || fourcc !== "DXT1") continue; // hanya format yang terbukti ada di file user
    let p = s + 88, w = width, h = height;
    for (let m = 0; m < mips; m++) {
      const size = buf.readUInt32LE(p), need = Math.ceil(w / 4) * Math.ceil(h / 4) * 8;
      if (size !== need || p + 4 + size > buf.length) break;
      encodeDxt1(cached(w, h), w, h).copy(buf, p + 4);
      if (m === 0) replaced++;
      p += 4 + size; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
    }
  }
  if (!replaced) throw new Error("Tidak ada tekstur DXT1 yang bisa diganti di LOADSCS.txd");
  return { buffer: buf, replaced, info: [...signatures].map(([k, n]) => n + "x " + k).join("; ") };
}

function findTxd(gtaDir) {
  const dir = path.join(gtaDir, "models", "txd");
  const name = fs.readdirSync(dir).find((f) => f.toLowerCase() === "loadscs.txd");
  if (!name) throw new Error("LOADSCS.txd tidak ditemukan");
  return path.join(dir, name);
}

// enabled=false mengembalikan file asli. version harus berubah bila gambar/rasio layar berubah.
function applySplash(gtaDir, enabled, render, version) {
  const file = findTxd(gtaDir);
  const backup = file + ".saworld-backup";
  const marker = file + ".saworld-hash";
  const current = fs.readFileSync(file);
  const [outHash, outVersion] = fs.existsSync(marker) ? fs.readFileSync(marker, "utf8").split(" ") : [];
  const isOurs = outHash === hash(current);

  if (!enabled) {
    if (fs.existsSync(backup)) {
      const orig = fs.readFileSync(backup);
      if (hash(orig) !== hash(current)) fs.writeFileSync(file, orig);
    }
    fs.rmSync(marker, { force: true });
    return "restored";
  }
  if (isOurs && outVersion === String(version)) return "unchanged";
  if (!isOurs && !fs.existsSync(backup)) fs.writeFileSync(backup, current); // file asli / mod milik user
  const result = rebuildTxd(fs.readFileSync(backup), render);
  fs.writeFileSync(marker, hash(result.buffer) + " " + version);
  fs.writeFileSync(file, result.buffer);
  return "applied (" + result.replaced + " tekstur diganti; asli: " + result.info + ")";
}

module.exports = { applySplash, rebuildTxd };
