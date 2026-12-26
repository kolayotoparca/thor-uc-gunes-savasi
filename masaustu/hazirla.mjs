// oyunun dosyalarını paketin içine girecek oyun/ klasörüne kopyalar
import fs from 'fs'; const K = new URL('../', import.meta.url), O = new URL('./oyun/', import.meta.url);
fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O);
for (const f of ['index.html', 'style.css', 'js', 'data', 'fonts', 'vendor']) fs.cpSync(new URL(f, K), new URL(f, O), { recursive: true });
fs.rmSync(new URL('data/assets.bin', O), { force: true }); console.log('oyun/ hazır');
