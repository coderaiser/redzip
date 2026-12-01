import {createWriteStream} from 'node:fs';
import {createGzip} from 'node:zlib';
import tar from 'tar-stream';
import pipe from 'pipe-io';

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
