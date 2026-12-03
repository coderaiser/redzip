import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockExt2File} from '../test/mock.js';
import read from '../read/index.js';
import readStat from '../read-stat/index.js';
import write from './index.js';

const toText = (content) => Buffer
    .from(content)
    .toString();

test('redzip: ext2: write: a new file round-trips', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/new.txt', Readable.from('hello'));
    const result = await read(outerPath, '/new.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hello');
    t.end();
});

test('redzip: ext2: write: creates a missing directory chain', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/deep/new/path/file.txt', Readable.from('hi'));
    const result = await read(outerPath, '/deep/new/path/file.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hi');
    t.end();
});

test('redzip: ext2: write: a null stream creates a directory', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a-new-folder', null);
    const result = await readStat(outerPath, '/a-new-folder');
    
    restoreFs();
    
    t.equal(result.type, 'dir');
    t.end();
});

test('redzip: ext2: write: creating the same directory twice does not throw', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a-new-folder', null);
    const [error] = await tryToCatch(write, outerPath, '/a-new-folder', null);
    
    restoreFs();
    
    t.notOk(error);
    t.end();
});

test('redzip: ext2: write: creating a directory where a file exists throws ENOTDIR', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('x'));
    const [error] = await tryToCatch(write, outerPath, '/a.txt', null);
    
    restoreFs();
    
    t.equal(error.code, 'ENOTDIR');
    t.end();
});

test('redzip: ext2: write: mkdir fails once the filesystem runs out of inodes', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const [fillError] = await tryToCatch(async () => {
        for (let i = 0; i < 50; i++)
            await write(outerPath, `/d${i}`, null);
    });
    
    const [error] = await tryToCatch(write, outerPath, '/one-more', null);
    
    restoreFs();
    
    t.ok(fillError || error);
    t.end();
});

test('redzip: ext2: write: mkdir through a file deep in the path throws', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('x'));
    const [error] = await tryToCatch(write, outerPath, '/a.txt/b/c', null);
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: ext2: write: writing through a file throws ENOTDIR', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('x'));
    const [error] = await tryToCatch(write, outerPath, '/a.txt/b.txt', Readable.from('y'));
    
    restoreFs();
    
    t.equal(error.code, 'ENOTDIR');
    t.end();
});
