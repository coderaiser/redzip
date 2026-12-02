import {Buffer} from 'node:buffer';
import {writeFile, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createWriteStream} from 'node:fs';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import tar from 'tar-stream';
import {pipe} from 'pipe-io';
import {mockDir} from '#mock-file';
import {
    mockTarFile,
    mockTarGzFile,
    mockTarBzip2File,
} from './fixture/mock.js';
import {
    listEntries,
    readEntryContent,
} from './entries.js';

const toNameType = ({name, type}) => [name, type];

test('redzip: tar: entries: listEntries', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const entries = await listEntries(outerPath);
    
    restoreFs();
    
    const expected = [
        ['hello.txt', 'file'],
        ['dir', 'directory'],
        ['dir/nested.txt', 'file'],
        ['empty.txt', 'file'],
    ];
    
    const result = entries.map(toNameType);
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: entries: listEntries: gzip', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const entries = await listEntries(outerPath, {
        gzip: true,
    });
    
    restoreFs();
    
    t.equal(entries.length, 4);
    t.end();
});

test('redzip: tar: entries: listEntries: implicit directories', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'a.tar');
    const pack = tar.pack();
    
    pack.entry({
        name: 'a/b/c.txt',
    }, 'c');
    pack.finalize();
    
    await pipe([pack, createWriteStream(outerPath)]);
    const entries = await listEntries(outerPath);
    
    restoreFs();
    
    const expected = [
        ['a/b/c.txt', 'file'],
        ['a/b', 'directory'],
        ['a', 'directory'],
    ];
    
    const result = entries.map(toNameType);
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: entries: listEntries: other error', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'missing.tar');
    
    await writeFile(join(dir, 'x'), '');
    
    const {tryToCatch} = await import('try-to-catch');
    const [error] = await tryToCatch(listEntries, outerPath);
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: tar: entries: readEntryContent', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const content = await readEntryContent(outerPath, 'hello.txt');
    
    restoreFs();
    const result = Buffer
        .from(content)
        .toString();
    
    const expected = 'hello world';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: tar: entries: readEntryContent: missing', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const content = await readEntryContent(outerPath, 'missing.txt');
    
    restoreFs();
    
    t.notOk(content);
    t.end();
});

test('redzip: tar: entries: listEntries: bzip2', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const entries = await listEntries(outerPath, {
        bzip2: true,
    });
    
    restoreFs();
    
    const expected = [
        ['hello.txt', 'file'],
        ['dir', 'directory'],
        ['dir/nested.txt', 'file'],
        ['empty.txt', 'file'],
    ];
    
    const result = entries.map(toNameType);
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: entries: readEntryContent: bzip2', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const content = await readEntryContent(outerPath, 'hello.txt', {
        bzip2: true,
    });
    
    restoreFs();
    const result = content.toString();
    const expected = 'hello world';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: tar: entries: listEntries: bzip2: not bzip2', async (t) => {
    const {dir, restoreFs} = await mockDir();
    const outerPath = join(dir, 'a.tar.bz2');
    
    await writeFile(outerPath, 'not bzip2 at all');
    const [error] = await tryToCatch(listEntries, outerPath, {
        bzip2: true,
    });
    
    restoreFs();
    
    t.match(error.message, 'is not a valid bzip2 file');
    t.end();
});

test('redzip: tar: entries: listEntries: bzip2: truncated', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const content = await readFile(outerPath);
    
    await writeFile(outerPath, content.subarray(0, 20));
    const [error] = await tryToCatch(listEntries, outerPath, {
        bzip2: true,
    });
    
    restoreFs();
    
    t.match(error.message, 'is not a valid bzip2 file');
    t.end();
});
