import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {mockTarFile, mockTarGzFile} from '../fixture/mock.js';
import {list} from '../list/index.js';
import readStat from '../read-stat/index.js';
import remove from './index.js';

test('redzip: tar: remove: file', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await remove(outerPath, '/hello.txt');
    const [error] = await tryToCatch(readStat, outerPath, '/hello.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: tar: remove: missing', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const [error] = await tryToCatch(remove, outerPath, '/missing.txt');
    
    restoreFs();
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: tar: remove: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    
    await remove(outerPath, '/dir');
    const paths = await list(outerPath, '/');
    
    restoreFs();
    
    t.equal(paths.length, 2);
    t.end();
});

test('redzip: tar: remove: gzip', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const options = {
        gzip: true,
    };
    
    await remove(outerPath, '/hello.txt', {}, options);
    const paths = await list(outerPath, '/', options);
    
    restoreFs();
    
    t.equal(paths.length, 3);
    t.end();
});
