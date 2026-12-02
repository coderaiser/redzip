import {Readable} from 'node:stream';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockFatFile} from '../fixture/mock.js';
import read from '../read/index.js';
import readStat from '../read-stat/index.js';
import write from './index.js';

const toText = (content) => Buffer
    .from(content)
    .toString();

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

test('redzip: fat: write: limit', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(write, outerPath, '/new.txt', Readable.from('hello world'), {
        limit: 5,
    });
    
    restoreFs();
    
    t.equal(error.code, 'EFBIG');
    t.end();
});
