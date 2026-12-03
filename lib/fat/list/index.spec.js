import {writeFile} from 'node:fs/promises';
import {Buffer} from 'node:buffer';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockFatFile} from '../test/mock.js';
import {list} from './index.js';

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

test('redzip: fat: list: a single file is not treated as a directory', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await list(outerPath, '/readme.md');
    
    restoreFs();
    
    const expected = [`${outerPath}/readme.md`];
    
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

test('redzip: fat: list: missing inner path', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    const [error] = await tryToCatch(list, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});

test('redzip: fat: list: load: missing image', async (t) => {
    const [error] = await tryToCatch(list, '/not-exist/a.fat', '/');
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: fat: list: load: broken image', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    
    await writeFile(outerPath, Buffer.alloc(10));
    
    const [error] = await tryToCatch(list, outerPath, '/');
    
    restoreFs();
    
    t.ok(error);
    t.end();
});
