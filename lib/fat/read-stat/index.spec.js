import {writeFile} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {FatFsAttrib} from 'fatfs-wasm';
import {mockFatFile} from '../fixture/mock.js';
import {loadDisk, saveDisk} from '../disk-io.js';
import write from '../write/index.js';
import readStat from './index.js';

test('redzip: fat: readStat: file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const {date, ...result} = await readStat(outerPath, '/readme.md');
    
    restoreFs();
    
    const expected = {
        type: 'file',
        name: 'readme.md',
        size: 13,
        mode: 0o644,
        owner: 0,
        isDate: true,
    };
    
    t.deepEqual({
        ...result,
        isDate: date instanceof Date,
    }, expected);
    t.end();
});

test('redzip: fat: readStat: root', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const {type, mode} = await readStat(outerPath, '/');
    
    restoreFs();
    
    const result = [type, mode];
    const expected = ['dir', 0o755];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: fat: readStat: dir', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const {type, mode} = await readStat(outerPath, '/empty-folder');
    
    restoreFs();
    
    const result = [type, mode];
    const expected = ['dir', 0o755];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: fat: readStat: read-only file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/readonly.txt', Readable.from('ro'));
    
    const {disk, data} = await loadDisk(outerPath);
    
    disk.chmod('/readonly.txt', FatFsAttrib.RDO, FatFsAttrib.RDO);
    await saveDisk(outerPath, data);
    
    const {mode} = await readStat(outerPath, '/readonly.txt');
    
    restoreFs();
    
    t.equal(mode, 0o444);
    t.end();
});

test('redzip: fat: readStat: no file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(readStat, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.match(error.message, 'ENOENT: no such file or directory');
    t.end();
});

test('redzip: fat: readStat: other error', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(readStat, outerPath, '/a:b');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: fat: readStat: long name', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const name = '/nested/words-with-a-long-filename-that-exceeds-eight-dot-three.txt';
    
    await write(outerPath, name, Readable.from('x'));
    const {type} = await readStat(outerPath, name);
    
    restoreFs();
    
    t.equal(type, 'file');
    t.end();
});

test('redzip: fat: readStat: load: not fat image', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await writeFile(outerPath, Buffer.alloc(100_000));
    
    const [error] = await tryToCatch(readStat, outerPath, '/');
    
    restoreFs();
    
    t.match(error.message, 'does not hold a FAT filesystem');
    t.end();
});
