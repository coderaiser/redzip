import {Readable} from 'node:stream';
import {writeFile} from 'node:fs/promises';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {FatFsAttrib} from 'fatfs-wasm';
import {mockFatFile} from './fixture/mock.js';
import {loadDisk, saveDisk} from './disk-io.js';
import {
    list,
    read,
    readSize,
    readStat,
    remove,
    write,
} from './index.js';

const toText = (content) => Buffer
    .from(content)
    .toString();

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

test('redzip: fat: load: not fat image', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await writeFile(outerPath, Buffer.alloc(100_000));
    
    const [error] = await tryToCatch(readStat, outerPath, '/');
    
    restoreFs();
    
    t.match(error.message, 'does not hold a FAT filesystem');
    t.end();
});

test('redzip: fat: load: missing image', async (t) => {
    const [error] = await tryToCatch(list, '/not-exist/a.fat', '/');
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: fat: load: broken image', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await writeFile(outerPath, Buffer.alloc(10));
    
    const [error] = await tryToCatch(list, outerPath, '/');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: fat: list: root', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await list(outerPath);
    
    restoreFs();
    
    const expected = [
        `${outerPath}/empty-folder`,
        `${outerPath}/nested`,
        `${outerPath}/nested/words.txt`,
        `${outerPath}/readme.md`,
    ];
    
    t.deepEqual(result.toSorted(), expected);
    t.end();
});

test('redzip: fat: list: nested', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await list(outerPath, '/nested');
    
    restoreFs();
    
    const expected = [`${outerPath}/nested/words.txt`];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: fat: list: empty', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await list(outerPath, '/empty-folder');
    
    restoreFs();
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: fat: read: file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await read(outerPath, '/readme.md');
    
    restoreFs();
    
    const expected = ['file', 13, 'fixture file\n'];
    
    t.deepEqual([result.type, result.contentLength, toText(result)], expected);
    t.end();
});

test('redzip: fat: read: directory', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [{name, type}] = await read(outerPath, '/nested');
    
    restoreFs();
    
    const result = [name, type];
    const expected = [
        'words.txt',
        'file',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: fat: read: directory: sort desc', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await read(outerPath, '/', {
        sort: 'name',
        order: 'desc',
    });
    
    restoreFs();
    
    t.equal(result[0].name, 'readme.md');
    t.end();
});

test('redzip: fat: read: directory: sort asc', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await read(outerPath, '/');
    
    restoreFs();
    
    const expected = [
        'empty-folder',
        'nested',
        'readme.md',
    ];
    
    t.deepEqual(result.map(({name}) => name), expected);
    t.end();
});

test('redzip: fat: read: directory: sort tie', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await read(outerPath, '/', {
        sort: 'size',
    });
    
    restoreFs();
    
    const expected = [
        'empty-folder',
        'nested',
    ];
    
    t.deepEqual(
        result
            .slice(0, 2)
            .map(({name}) => name),
        expected,
    );
    t.end();
});

test('redzip: fat: read: no file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(read, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: fat: read: other error', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(read, outerPath, '/a:b');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: fat: readSize', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await readSize(outerPath, '/nested');
    
    restoreFs();
    
    t.equal(result, '12b');
    t.end();
});

test('redzip: fat: readSize: no inner path', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await readSize(outerPath);
    
    restoreFs();
    
    t.equal(result, '25b');
    t.end();
});

test('redzip: fat: readSize: raw', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await readSize(outerPath, '/', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 25);
    t.end();
});

test('redzip: fat: write', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/new.txt', Readable.from('hello'));
    const result = await read(outerPath, '/new.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hello');
    t.end();
});

test('redzip: fat: write: create path', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/deep/new/path/file.txt', Readable.from('hi'));
    const result = await read(outerPath, '/deep/new/path/file.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hi');
    t.end();
});

test('redzip: fat: write: overwrite', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/nested/words.txt', Readable.from('replaced'));
    const result = await read(outerPath, '/nested/words.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'replaced');
    t.end();
});

test('redzip: fat: write: directory', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/a-new-folder', null);
    const {type} = await readStat(outerPath, '/a-new-folder');
    
    restoreFs();
    
    t.equal(type, 'dir');
    t.end();
});

test('redzip: fat: write: directory: exists', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/nested', null);
    const {type} = await readStat(outerPath, '/nested');
    
    restoreFs();
    
    t.equal(type, 'dir');
    t.end();
});

test('redzip: fat: write: directory: deep', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await write(outerPath, '/a/b/c', null);
    const {type} = await readStat(outerPath, '/a/b/c');
    
    restoreFs();
    
    t.equal(type, 'dir');
    t.end();
});

test('redzip: fat: write: directory: root', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(write, outerPath, '/', null);
    
    restoreFs();
    
    t.notOk(error);
    t.end();
});

test('redzip: fat: write: directory: error', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(write, outerPath, '/a:b', null);
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: fat: write: file: error', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(write, outerPath, '/a:b', Readable.from('x'));
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: fat: remove: file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await remove(outerPath, '/readme.md');
    const [error] = await tryToCatch(readStat, outerPath, '/readme.md');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: fat: remove: no file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(remove, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: fat: remove: directory', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await remove(outerPath, '/nested');
    const result = await list(outerPath, '/');
    
    restoreFs();
    
    t.notOk(result.includes(`${outerPath}/nested`));
    t.end();
});

test('redzip: fat: remove: other error', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(remove, outerPath, '/a:b');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});
