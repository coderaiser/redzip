import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockFatFile} from '../test/mock.js';
import read from './index.js';

const extractName = ({name}) => name;

const toText = (content) => Buffer
    .from(content)
    .toString();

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
    
    t.deepEqual(result.map(extractName), expected);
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
