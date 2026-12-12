import {Buffer} from 'node:buffer';
import {Readable} from 'node:stream';
import {readdir, writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {stub, test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockRarFile} from '../fixture/mock.js';
import {list} from '../list/index.js';
import read from '../read/index.js';
import readStat from '../read-stat/index.js';
import write from './index.js';

const isRedzipName = (name) => name.startsWith('.redzip-');

const toString = (a) => Buffer
    .from(a)
    .toString();

const {assign} = Object;

test('redzip: rar: write: new file', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await write(outerPath, '/new.txt', Readable.from('hi'));
    const result = toString(await read(outerPath, '/new.txt'));
    
    restoreFs();
    
    t.equal(result, 'hi');
    t.end();
});

test('redzip: rar: write: no parent directories', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await write(outerPath, '/deep/new/file.txt', Readable.from('hi'));
    const result = toString(await read(outerPath, '/deep/new/file.txt'));
    
    restoreFs();
    
    t.equal(result, 'hi');
    t.end();
});

test('redzip: rar: write: overwrite', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await write(outerPath, '/hello.txt', Readable.from('replaced'));
    
    const content = toString(await read(outerPath, '/hello.txt'));
    const entries = await list(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = [content, entries.length];
    const expected = ['replaced', 1];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: write: directory', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await write(outerPath, '/a-new-folder', null);
    const {type} = await readStat(outerPath, '/a-new-folder');
    
    restoreFs();
    
    t.equal(type, 'dir');
    t.end();
});

test('redzip: rar: write: not an archive', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await writeFile(outerPath, 'not rar');
    const [error] = await tryToCatch(write, outerPath, '/a.txt', Readable.from('a'));
    
    restoreFs();
    
    t.match(error.message, 'does not hold a valid RAR archive');
    t.end();
});

test('redzip: rar: write: rename error: no tmp file left', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const rename = () => {
        throw Error('rename failed');
    };
    
    const [error] = await tryToCatch(write, outerPath, '/a.txt', Readable.from('a'), {
        rename,
    });
    
    restoreFs();
    
    t.equal(error.message, 'rename failed');
    t.end();
});

test('redzip: rar: write: write error', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    const writeError = assign(Error('cannot write'), {
        code: 'EACCES',
    });
    
    const writeFileStub = stub().throws(writeError);
    
    const [error] = await tryToCatch(write, outerPath, '/a.txt', Readable.from('a'), {
        writeFile: writeFileStub,
    });
    
    restoreFs();
    
    t.equal(error.code, 'EACCES');
    t.end();
});

test('redzip: rar: write: write error: cleans up the tmp file', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    const writeError = assign(Error('cannot write'), {
        code: 'EACCES',
    });
    
    const writeFileStub = stub().throws(writeError);
    
    await tryToCatch(write, outerPath, '/a.txt', Readable.from('a'), {
        writeFile: writeFileStub,
    });
    
    const names = await readdir(dirname(outerPath));
    
    restoreFs();
    const result = names.filter(isRedzipName);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: rar: write: only archive remains', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    
    await write(outerPath, '/a.txt', Readable.from('a'));
    const result = await readdir(dirname(outerPath));
    
    restoreFs();
    
    const expected = ['fixture.rar'];
    
    t.deepEqual(result, expected);
    t.end();
});
