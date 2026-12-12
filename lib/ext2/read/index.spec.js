import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockDir} from '#mock-file';
import {mockExt2File} from '../test/mock.js';
import write from '../write/index.js';
import read from './index.js';

const extractNameAlt = ({name}) => name;

const toText = (content) => Buffer
    .from(content)
    .toString();

test('redzip: ext2: read: a file', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/a.txt', Readable.from('hello'));
    const result = await read(outerPath, '/a.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hello');
    t.end();
});

test('redzip: ext2: read: a directory', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/b.txt', Readable.from('b'));
    const result = await read(outerPath, '/dir');
    
    restoreFs();
    
    const expected = [{
        name: 'b.txt',
        size: 1,
        date: result[0].date,
        type: 'file',
        owner: result[0].owner,
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: ext2: read: no inner path defaults to root', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const result = await read(outerPath);
    
    restoreFs();
    
    const expected = [{
        name: 'lost+found',
        size: result[0].size,
        date: result[0].date,
        type: 'dir',
        owner: result[0].owner,
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: ext2: read: sorted in descending order', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/a.txt', Readable.from('a'));
    await write(outerPath, '/dir/b.txt', Readable.from('b'));
    const result = await read(outerPath, '/dir', {
        order: 'desc',
    });
    
    restoreFs();
    
    const expected = [
        'b.txt',
        'a.txt',
    ];
    
    t.deepEqual(result.map(extractNameAlt), expected);
    t.end();
});

test('redzip: ext2: read: sorts ascending by size', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/c.txt', Readable.from('ccc'));
    await write(outerPath, '/dir/a.txt', Readable.from('a'));
    await write(outerPath, '/dir/b.txt', Readable.from('bb'));
    const result = await read(outerPath, '/dir', {
        sort: 'size',
    });
    
    restoreFs();
    
    const expected = [
        'a.txt',
        'b.txt',
        'c.txt',
    ];
    
    t.deepEqual(result.map(extractNameAlt), expected);
    t.end();
});

test('redzip: ext2: read: sorts stably when values tie', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    await write(outerPath, '/dir/a.txt', Readable.from('aa'));
    await write(outerPath, '/dir/b.txt', Readable.from('bb'));
    const result = await read(outerPath, '/dir', {
        sort: 'size',
    });
    
    restoreFs();
    
    const expected = [
        'a.txt',
        'b.txt',
    ];
    
    t.deepEqual(result.map(({name}) => name), expected);
    t.end();
});

test('redzip: ext2: read: a non-ext2 file', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'plain.bin');
    
    await writeFile(outerPath, Buffer.alloc(131_072));
    const [error] = await tryToCatch(read, outerPath, '/');
    
    restoreFs();
    
    t.equal(error.code, 'EXT2_NOT_ARCHIVE');
    t.end();
});

test('redzip: ext2: read: missing path', async (t) => {
    const {outerPath, restoreFs} = await mockExt2File();
    
    const [error] = await tryToCatch(read, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
