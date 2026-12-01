import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {readdir, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockTarFile, mockTarGzFile} from '../fixture/mock.js';
import read from '../read/index.js';
import readStat from '../read-stat/index.js';
import {listEntries} from '../entries.js';
import write from './index.js';

const toText = (content) => Buffer
    .from(content)
    .toString();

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
    
    t.equal(entries.filter(({name}) => name === 'hello.txt').length, 1);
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
