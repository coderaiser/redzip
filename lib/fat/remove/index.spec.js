import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockFatFile} from '../fixture/mock.js';
import readStat from '../read-stat/index.js';
import {list} from '../list/index.js';
import remove from './index.js';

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
