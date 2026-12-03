import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {mockExt2File} from '../test/mock.js';
import write from '../write/index.js';
import readSize from './index.js';

test('redzip: ext2: readSize: no inner path defaults to root', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('hello'));
    const result = await readSize(outerPath, undefined, {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 5);
    t.end();
});

test('redzip: ext2: readSize: a non-ext2 file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'plain.bin');
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    const [error] = await tryToCatch(readSize, outerPath, '/');
    
    restoreFs();
    
    t.equal(error.code, 'EXT2_NOT_ARCHIVE');
    t.end();
});

test('redzip: ext2: readSize: sums nested directories', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/sub/a.txt', Readable.from('hello'));
    const result = await readSize(outerPath, '/dir', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 5);
    t.end();
});

test('redzip: ext2: readSize: a directory, raw', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/a.txt', Readable.from('hello'));
    await write(outerPath, '/dir/b.txt', Readable.from('world'));
    const result = await readSize(outerPath, '/dir', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 10);
    t.end();
});

test('redzip: ext2: readSize: a file, formatted', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('hello'));
    const result = await readSize(outerPath, '/a.txt');
    
    restoreFs();
    
    t.equal(result, '5b');
    t.end();
});
