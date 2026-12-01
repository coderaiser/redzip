import {test} from 'supertape';
import {mockRarFile} from '../fixture/mock.js';
import readSize from './index.js';

test('redzip: rar: readSize: directory', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const result = await readSize(outerPath, '/nested');
    
    restoreFs();
    
    t.equal(result, '12b');
    t.end();
});

test('redzip: rar: readSize: raw', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const result = await readSize(outerPath, '/hello.txt', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 11);
    t.end();
});

test('redzip: rar: readSize: root', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const result = await readSize(outerPath, '', {
        type: 'raw',
    });
    
    restoreFs();
    
    t.equal(result, 23);
    t.end();
});
