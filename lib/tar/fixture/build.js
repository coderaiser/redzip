import {createWriteStream} from 'node:fs';
import {createGzip} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {Buffer} from 'node:buffer';
import tar from 'tar-stream';
import {pipe} from 'pipe-io';
import BZip2 from 'bzip2-wasm';

const buildPack = () => {
    const pack = tar.pack();
    
    pack.entry({
        name: 'hello.txt',
    }, 'hello world');
    pack.entry({
        name: 'dir',
        type: 'directory',
    });
    pack.entry({
        name: 'dir/nested.txt',
    }, 'nested content');
    pack.entry({
        name: 'empty.txt',
    }, '');
    pack.finalize();
    
    return pack;
};

await pipe([buildPack(), createWriteStream(new URL('./fixture.tar', import.meta.url))]);
await pipe([buildPack(), createGzip(), createWriteStream(new URL('./fixture.tar.gz', import.meta.url))]);

const bzip2 = new BZip2();

await bzip2.init();

const chunks = [];

for await (const chunk of buildPack())
    chunks.push(chunk);

const compressed = bzip2.compress(Buffer.concat(chunks));

writeFileSync(new URL('./fixture.tar.bz2', import.meta.url), compressed);
