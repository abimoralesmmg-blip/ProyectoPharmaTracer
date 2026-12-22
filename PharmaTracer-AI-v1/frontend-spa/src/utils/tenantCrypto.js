// src/utils/tenantCrypto.js

const APP_SECRET = 'PHARMATRACE_MULTI_TENANT_2026_V2';

// Genera constantes SHA-256 estándar (FIPS 180-4)
const { H_INIT, K_CONST } = (() => {
  const isPrime = (n) => {
    for (let d = 2; d * d <= n; d += 1) {
      if (n % d === 0) return false;
    }
    return n > 1;
  };
  const primes = [];
  for (let n = 2; primes.length < 64; n += 1) {
    if (isPrime(n)) primes.push(n);
  }
  const frac32 = (x) => Math.floor((x % 1) * 4294967296) >>> 0;
  return {
    H_INIT: primes.slice(0, 8).map((p) => frac32(Math.sqrt(p))),
    K_CONST: primes.map((p) => frac32(Math.cbrt(p))),
  };
})();

const rrot = (v, n) => (v >>> n) | (v << (32 - n));

function sha256Bytes(inputBytes) {
  const bitLen = inputBytes.length * 8;
  const padLen = ((56 - ((inputBytes.length + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(inputBytes.length + 1 + padLen + 8);
  padded.set(inputBytes);
  padded[inputBytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padded.length - 4, bitLen >>> 0, false);

  const H = new Uint32Array(H_INIT);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rrot(w[i - 15], 7) ^ rrot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rrot(w[i - 2], 17) ^ rrot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K_CONST[i] + w[i]) >>> 0;
      const S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) {
    outView.setUint32(i * 4, H[i], false);
  }
  return out;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function sha256Hex(texto) {
  return bytesToHex(sha256Bytes(encoder.encode(texto)));
}

// Convierte "Pfizer", " pfizer ", "PFIZER" en el mismo identificador "pfizer"
export function normalizarTenantId(empresa = '') {
  return (
    String(empresa)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'laboratorio'
  );
}

// Hash irreversible de contraseña con sal por empresa
export function hashPassword(password, tenantId) {
  return `sha256$${sha256Hex(`${APP_SECRET}::PWD::${tenantId}::${String(password)}`)}`;
}

function aplicarFlujoXor(bytes, keySeed, ivHex) {
  const out = new Uint8Array(bytes.length);
  let blockIndex = 0;
  for (let offset = 0; offset < bytes.length; offset += 32) {
    const keyBlock = sha256Bytes(encoder.encode(`${keySeed}::${ivHex}::${blockIndex}`));
    for (let i = 0; i < 32 && offset + i < bytes.length; i += 1) {
      out[offset + i] = bytes[offset + i] ^ keyBlock[i];
    }
    blockIndex += 1;
  }
  return out;
}

// Cifra cualquier objeto/lista con clave exclusiva de la farmacéutica (tenantId)
export function cifrarParaEmpresa(datos, tenantId) {
  const keySeed = `${APP_SECRET}::TENANT::${tenantId}`;
  const iv = new Uint8Array(8);
  crypto.getRandomValues(iv);
  const ivHex = bytesToHex(iv);

  const plainBytes = encoder.encode(JSON.stringify(datos));
  const cipherBytes = aplicarFlujoXor(plainBytes, keySeed, ivHex);
  const dataB64 = bytesToBase64(cipherBytes);
  const mac = sha256Hex(`${keySeed}::MAC::${ivHex}::${dataB64}`);

  return JSON.stringify({ v: 2, tenant: tenantId, iv: ivHex, data: dataB64, mac });
}

// Descifra y verifica integridad: si el tenantId no coincide, devuelve null
export function descifrarParaEmpresa(raw, tenantId) {
  if (!raw || !tenantId) return null;
  try {
    const env = JSON.parse(raw);
    if (env.v !== 2 || env.tenant !== tenantId || !env.iv || !env.data || !env.mac) {
      return null;
    }

    const keySeed = `${APP_SECRET}::TENANT::${tenantId}`;
    const expectedMac = sha256Hex(`${keySeed}::MAC::${env.iv}::${env.data}`);
    if (expectedMac !== env.mac) return null;

    const cipherBytes = base64ToBytes(env.data);
    const plainBytes = aplicarFlujoXor(cipherBytes, keySeed, env.iv);
    return JSON.parse(decoder.decode(plainBytes));
  } catch {
    return null;
  }
}