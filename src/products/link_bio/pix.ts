// Static PIX "copia e cola" (BR Code / EMV) payload builder with CRC16-CCITT.
const f = (id: string, v: string) => `${id}${String(v.length).padStart(2, "0")}${v}`;

function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const clean = (s: string, n: number) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().slice(0, n) || "XESMA";

export function pixPayload({ key, name, city, amountCents, txid }: { key: string; name: string; city: string; amountCents: number; txid: string }) {
  const account = f("00", "br.gov.bcb.pix") + f("01", key.trim());
  const body =
    f("00", "01") +
    f("26", account) +
    f("52", "0000") +
    f("53", "986") +
    f("54", (amountCents / 100).toFixed(2)) +
    f("58", "BR") +
    f("59", clean(name, 25)) +
    f("60", clean(city, 15)) +
    f("62", f("05", txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  return body + crc16(body);
}
