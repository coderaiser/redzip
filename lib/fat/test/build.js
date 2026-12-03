import {writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {TextEncoder} from 'node:util';
import {Buffer} from 'node:buffer';
import {FatFsDisk} from 'fatfs-wasm';

const SIZE = 100_000;

const data = new Uint8Array(SIZE);
const disk = await FatFsDisk.create(data);

disk.mkfs();
disk.mount();

disk.writeFile('/readme.md', new TextEncoder().encode('fixture file\n'));
disk.mkdir('/empty-folder');
disk.mkdir('/nested');
disk.writeFile('/nested/words.txt', new TextEncoder().encode('hello\nworld\n'));

const gz = gzipSync(Buffer.from(data));

await writeFile(new URL('../fixture/fixture.fat.gz', import.meta.url), gz);
