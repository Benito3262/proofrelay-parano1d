import { bytesToHex, domainHash, sha256Bytes } from "./sha256";

const ADDRESS_PREFIX = "o1";

export function randomSecretHex(): string {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

export function deriveAddress(secretHex: string): string {
  const digest = domainHash("PRLYADDR", secretHex);
  return `${ADDRESS_PREFIX}${digest.slice(0, 40)}`;
}

export function deriveHandle(address: string): string {
  const digest = domainHash("PRLYHNDL", address);
  const glyphs = ["Nyx", "Vesper", "Kael", "Orion", "Lumen", "Riven", "Sable", "Quill"];
  const index = Number.parseInt(digest.slice(0, 2), 16) % glyphs.length;
  const tag = digest.slice(2, 6).toUpperCase();
  return `${glyphs[index]}-${tag}`;
}

export function fingerprintSecret(secretHex: string): string {
  return bytesToHex(sha256Bytes(new TextEncoder().encode(secretHex))).slice(0, 16);
}

export function isRelayAddress(value: string): boolean {
  return /^o1[0-9a-f]{40}$/.test(value);
}
