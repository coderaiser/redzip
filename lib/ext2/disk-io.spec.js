import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {withFs} from './disk-io.js';
import {mockExt2File} from './test/mock.js';

test('redzip: ext2: disk-io: withFs reads the real filesystem', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const names = await withFs(outerPath, (fs) => fs.promises.readdir('/'));
    const expected = ['lost+found'];
    
    restoreFs();
    
    t.deepEqual(names, expected);
    t.end();
});

test('redzip: ext2: disk-io: withFs rejects a non-ext2 file with EXT2_NOT_ARCHIVE', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'plain.bin');
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    
    const [error] = await tryToCatch(withFs, outerPath, (fs) => fs.promises.readdir('/'));
    
    restoreFs();
    
    t.equal(error.code, 'EXT2_NOT_ARCHIVE');
    t.end();
});

test('redzip: ext2: disk-io: withFs rejects a missing outer path with the real ENOENT', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'missing.ext2');
    
    const [error] = await tryToCatch(withFs, outerPath, (fs) => fs.promises.readdir('/'));
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: ext2: disk-io: withFs can write and the change persists in a later call', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await withFs(outerPath, (fs) => fs.promises.writeFile('/a.txt', 'hi'));
    const content = await withFs(outerPath, (fs) => fs.promises.readFile('/a.txt', 'utf8'));
    
    restoreFs();
    
    t.equal(content, 'hi');
    t.end();
});
