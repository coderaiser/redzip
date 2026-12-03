import {Readable} from 'node:stream';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {mockImgFile} from '../fat/test/mock.js';
import {mockExt2File} from '../ext2/test/mock.js';
import {
    readStat,
    list,
    read,
    readSize,
    write,
    remove,
} from './index.js';

test('redzip: img: readStat: a FAT image reads via fat', async (t) => {
    const {outerPath, restoreFs} = await mockImgFile();
    
    const stat = await readStat(outerPath, '/');
    
    restoreFs();
    
    t.equal(stat.type, 'dir');
    t.end();
});

test('redzip: img: readStat: an ext2 image falls back to ext2', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File('fixture.img');
    
    const stat = await readStat(outerPath, '/');
    
    restoreFs();
    
    t.equal(stat.type, 'dir');
    t.end();
});

test('redzip: img: list: an ext2 image falls back to ext2', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File('fixture.img');
    
    const result = await list(outerPath, '/');
    
    restoreFs();
    
    t.ok(result.length > 0);
    t.end();
});

test('redzip: img: read: an ext2 image falls back to ext2', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File('fixture.img');
    
    const result = await read(outerPath, '/');
    
    restoreFs();
    
    t.ok(Array.isArray(result));
    t.end();
});

test('redzip: img: readSize: an ext2 image falls back to ext2', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File('fixture.img');
    
    const result = await readSize(outerPath, '/', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(typeof result, 'number');
    t.end();
});

test('redzip: img: write: an ext2 image falls back to ext2', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File('fixture.img');
    
    await write(outerPath, '/a.txt', Readable.from('hi'));
    const result = await read(outerPath, '/a.txt');
    
    restoreFs();
    
    t.equal(result.toString(), 'hi');
    t.end();
});

test('redzip: img: remove: an ext2 image falls back to ext2', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File('fixture.img');
    
    await write(outerPath, '/a.txt', Readable.from('hi'));
    await remove(outerPath, '/a.txt');
    const [error] = await tryToCatch(read, outerPath, '/a.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: img: readStat: a real FAT error is not masked as not-ext2', async (t) => {
    const {outerPath, restoreFs} = await mockImgFile();
    
    const [error] = await tryToCatch(readStat, outerPath, '/missing');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: img: readStat: a file that is neither FAT nor ext2 throws', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'plain.img');
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    const [error] = await tryToCatch(readStat, outerPath, '/');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});
