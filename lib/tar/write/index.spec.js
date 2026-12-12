import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {readdir, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {stub, test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {
    mockTarFile,
    mockTarGzFile,
    mockTarBzip2File,
} from '../fixture/mock.js';
import read from '../read/index.js';
import readStat from '../read-stat/index.js';
import {listEntries} from '../entries.js';
import remove from '../remove/index.js';
import write from './index.js';

const isRedzipNameStart = (name) => name.startsWith('.redzip-');
const matchName = (a) => a.name === 'hello.txt';
const isNameEqualToHelloTxt = ({name}) => name === 'hello.txt';

const toText = (content) => Buffer
    .from(content)
    .toString();

const {assign} = Object;

test('redzip: tar: write', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await write(outerPath, '/new.txt', Readable.from('hi'));
    const result = await read(outerPath, '/new.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hi');
    t.end();
});

test('redzip: tar: write: deep', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await write(outerPath, '/deep/new/file.txt', Readable.from('hi'));
    const result = await read(outerPath, '/deep/new/file.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'hi');
    t.end();
});

test('redzip: tar: write: overwrite', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await write(outerPath, '/hello.txt', Readable.from('replaced'));
    const result = await read(outerPath, '/hello.txt');
    
    restoreFs();
    
    t.equal(toText(result), 'replaced');
    t.end();
});

test('redzip: tar: write: overwrite: one entry', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await write(outerPath, '/hello.txt', Readable.from('replaced'));
    const entries = await listEntries(outerPath);
    
    restoreFs();
    
    t.equal(entries.filter(isNameEqualToHelloTxt).length, 1);
    t.end();
});

test('redzip: tar: write: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await write(outerPath, '/a-new-folder', null);
    const {type} = await readStat(outerPath, '/a-new-folder');
    
    restoreFs();
    
    t.equal(type, 'dir');
    t.end();
});

test('redzip: tar: write: gzip', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const options = {
        gzip: true,
    };
    
    await write(outerPath, '/new.txt', Readable.from('hi'), {}, options);
    const result = await read(outerPath, '/new.txt', {}, options);
    
    restoreFs();
    
    t.equal(toText(result), 'hi');
    t.end();
});

test('redzip: tar: write: no temp file left', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await write(outerPath, '/new.txt', Readable.from('hi'));
    
    const result = await readdir(dirname(outerPath));
    
    restoreFs();
    
    const expected = ['fixture.tar'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: write: not a tar', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await writeFile(outerPath, Buffer.alloc(100));
    const [error] = await tryToCatch(write, outerPath, '/new.txt', Readable.from('hi'));
    const files = await readdir(dirname(outerPath));
    
    restoreFs();
    
    const result = [
        error.message.includes('does not hold a valid tar'),
        files,
    ];
    
    const expected = [
        true,
        ['fixture.tar'],
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

const bzip2 = {
    bzip2: true,
};

test('redzip: tar: write: bzip2', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    
    await write(outerPath, '/new.txt', Readable.from('hi'), {}, bzip2);
    const result = await read(outerPath, '/new.txt', {}, bzip2);
    
    restoreFs();
    
    t.equal(toText(result), 'hi');
    t.end();
});

test('redzip: tar: write: bzip2: overwrite', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    
    await write(outerPath, '/hello.txt', Readable.from('replaced'), {}, bzip2);
    const entries = await listEntries(outerPath, bzip2);
    const result = await read(outerPath, '/hello.txt', {}, bzip2);
    
    restoreFs();
    
    const expected = [1, 'replaced'];
    
    t.deepEqual([entries.filter(matchName).length, toText(result)], expected);
    t.end();
});

test('redzip: tar: write: bzip2: limit', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const [error] = await tryToCatch(write, outerPath, '/new.txt', Readable.from('hi'), {
        limit: 100,
    }, bzip2);
    
    const files = await readdir(dirname(outerPath));
    
    restoreFs();
    
    const result = [error.code, files];
    const expected = ['EFBIG', ['fixture.tar.bz2']];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: write: bzip2: big archive', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const big = Buffer.alloc(3 * 1024 * 1024, 'a');
    
    await write(outerPath, '/big.txt', Readable.from(big), {}, bzip2);
    await write(outerPath, '/new.txt', Readable.from('hi'), {}, bzip2);
    const result = await read(outerPath, '/big.txt', {}, bzip2);
    
    restoreFs();
    
    t.equal(result.length, big.length);
    t.end();
});

test('redzip: tar: write: bzip2: not bzip2', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    
    await writeFile(outerPath, 'not bzip2 at all');
    const [error] = await tryToCatch(write, outerPath, '/new.txt', Readable.from('hi'), {}, bzip2);
    const files = await readdir(dirname(outerPath));
    
    restoreFs();
    
    const result = [
        error.message.includes('is not a valid bzip2 file'),
        files,
    ];
    
    const expected = [true, ['fixture.tar.bz2']];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: write: bzip2: write error', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const [error] = await tryToCatch(write, outerPath, '/new.txt', Readable.from('hi'), {
        rename: () => {
            throw Error('rename');
        },
    }, bzip2);
    
    restoreFs();
    
    t.equal(error.message, 'rename');
    t.end();
});

test('redzip: tar: remove: bzip2', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    
    await remove(outerPath, '/hello.txt', {}, bzip2);
    const [error] = await tryToCatch(readStat, outerPath, '/hello.txt', {}, bzip2);
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: tar: remove: bzip2: no such file', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const [error] = await tryToCatch(remove, outerPath, '/nope.txt', {}, bzip2);
    const files = await readdir(dirname(outerPath));
    
    restoreFs();
    
    const result = [error.code, files];
    const expected = ['ENOENT', ['fixture.tar.bz2']];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: write: bzip2: tmp file is not writable', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    
    const writeError = assign(Error('cannot write'), {
        code: 'EACCES',
    });
    
    const writeFileStub = stub().throws(writeError);
    
    const [error] = await tryToCatch(write, outerPath, '/new.txt', Readable.from('hi'), {
        writeFile: writeFileStub,
    }, bzip2);
    
    restoreFs();
    
    t.equal(error.code, 'EACCES');
    t.end();
});

test('redzip: tar: write: bzip2: write error: cleans up the tmp file', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const dir = dirname(outerPath);
    
    const writeError = assign(Error('cannot write'), {
        code: 'EACCES',
    });
    
    const writeFileStub = stub().throws(writeError);
    
    await tryToCatch(write, outerPath, '/new.txt', Readable.from('hi'), {
        writeFile: writeFileStub,
    }, bzip2);
    
    const names = await readdir(dir);
    
    restoreFs();
    const result = names.filter(isRedzipNameStart);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});
