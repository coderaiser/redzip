import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {mockExt2File} from '../test/mock.js';
import write from '../write/index.js';
import readStat from './index.js';

test('redzip: ext2: readStat: root', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const result = await readStat(outerPath, '/');
    
    restoreFs();
    
    t.equal(result.type, 'dir');
    t.end();
});

test('redzip: ext2: readStat: missing path', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const [error] = await tryToCatch(readStat, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: ext2: readStat: no inner path defaults to root', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const result = await readStat(outerPath);
    
    restoreFs();
    
    t.equal(result.type, 'dir');
    t.end();
});

test('redzip: ext2: readStat: a non-ext2 file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'plain.bin');
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    const [error] = await tryToCatch(readStat, outerPath, '/');
    
    restoreFs();
    
    t.equal(error.code, 'EXT2_NOT_ARCHIVE');
    t.end();
});

test('redzip: ext2: readStat: a written file', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/readme.md', Readable.from('hello'));
    const result = await readStat(outerPath, '/readme.md');
    
    restoreFs();
    
    t.equal(result.size, 5);
    t.end();
});
