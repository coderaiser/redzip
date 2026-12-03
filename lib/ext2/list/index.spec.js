import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {mockExt2File} from '../test/mock.js';
import write from '../write/index.js';
import {list} from './index.js';

test('redzip: ext2: list: root', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const result = await list(outerPath, '/');
    
    restoreFs();
    
    const expected = [
        join(outerPath, 'lost+found'),
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: ext2: list: no inner path defaults to root', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const result = await list(outerPath);
    const expected = [
        join(outerPath, 'lost+found'),
    ];
    
    restoreFs();
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: ext2: list: a non-ext2 file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'plain.bin');
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    const [error] = await tryToCatch(list, outerPath, '/');
    
    restoreFs();
    
    t.equal(error.code, 'EXT2_NOT_ARCHIVE');
    t.end();
});

test('redzip: ext2: list: recurses into a directory', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('a'));
    await write(outerPath, '/dir/b.txt', Readable.from('b'));
    const result = await list(outerPath, '/');
    
    restoreFs();
    
    t.deepEqual(result.sort(), [
        join(outerPath, 'a.txt'),
        join(outerPath, 'dir'),
        join(outerPath, 'dir/b.txt'),
        join(outerPath, 'lost+found'),
    ].sort());
    t.end();
});

test('redzip: ext2: list: missing path', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const [error] = await tryToCatch(list, outerPath, '/missing');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: ext2: list: a single file is not treated as a directory', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('a'));
    const result = await list(outerPath, '/a.txt');
    
    restoreFs();
    
    const expected = [
        join(outerPath, 'a.txt'),
    ];
    
    t.deepEqual(result, expected);
    t.end();
});
