// node target-sdk.cjs <AndroidManifest.xml in> <out> <sdk>
// Sets <uses-sdk android:targetSdkVersion> in a compiled (binary AXML) manifest, in place. Check with:
// aapt2 dump badging <apk> | grep targetSdk
const fs = require('fs');
const [inF, outF, sdk] = process.argv.slice(2);
const b = Buffer.from(fs.readFileSync(inF));
if (b.readUInt16LE(0) !== 0x0003) throw new Error('not a binary XML');
const TARGET = 0x01010270;
let p = 8, idx = -1, hits = 0;
while (p < b.length) {
  const type = b.readUInt16LE(p), size = b.readUInt32LE(p + 4);
  if (type === 0x0180) { // resource map: string index -> attribute id
    for (let i = 0; i < (size - 8) / 4; i++) if (b.readUInt32LE(p + 8 + i * 4) === TARGET) { idx = i; break; }
  } else if (type === 0x0102 && idx >= 0) { // start element
    const attrStart = b.readUInt16LE(p + 24), attrSize = b.readUInt16LE(p + 26), n = b.readUInt16LE(p + 28);
    for (let i = 0; i < n; i++) {
      const a = p + 16 + attrStart + i * attrSize;
      if (b.readUInt32LE(a + 4) === idx) {
        if (b.readUInt8(a + 15) !== 0x10) throw new Error('targetSdkVersion is not an int');
        console.log('targetSdkVersion', b.readUInt32LE(a + 16), '->', +sdk); b.writeUInt32LE(+sdk, a + 16); hits++;
      }
    }
  }
  p += size;
}
if (hits !== 1) throw new Error('targetSdkVersion found ' + hits + ' times');
fs.writeFileSync(outF, b);
