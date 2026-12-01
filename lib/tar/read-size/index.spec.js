import {test} from 'supertape';
import {mockTarFile} from '../fixture/mock.js';
import readSize from './index.js';

test('redzip: tar: read-size: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const result = await readSize(outerPath, '/dir');
    
    restoreFs();
    
    t.equal(result, '14b');
    t.end();
});

test('redzip: tar: read-size: raw', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const result = await readSize(outerPath, '/hello.txt', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 11);
    t.end();
});

test('redzip: tar: read-size: root', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const result = await readSize(outerPath, '/', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 25);
    t.end();
});
