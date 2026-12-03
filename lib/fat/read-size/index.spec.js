import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockFatFile} from '../test/mock.js';
import readSize from './index.js';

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

test('redzip: fat: readSize: a single file', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const result = await readSize(outerPath, '/readme.md', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 13);
    t.end();
});

test('redzip: fat: readSize: missing inner path', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const [error] = await tryToCatch(readSize, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.ok(error);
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
