import {test} from 'supertape';
import {mockTarFile, mockTarGzFile} from './fixture/mock.js';
import {tar, tarGz} from './index.js';

test('redzip: tar: readStat', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {type, size} = await tar.readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = [type, size];
    const expected = ['file', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: tarGz: readStat', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const {type, size} = await tarGz.readStat(outerPath, '/hello.txt');
    
    restoreFs();
    
    const result = [type, size];
    const expected = ['file', 11];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: tar: distinct modules', (t) => {
    t.notEqual(tar, tarGz);
    t.end();
});

test('redzip: tar: all operations', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    
    await tarGz.write(outerPath, '/a.txt', null);
    await tarGz.remove(outerPath, '/a.txt');
    
    const paths = await tarGz.list(outerPath, '/');
    const size = await tarGz.readSize(outerPath, '/', {
        type: 'raw',
    });
    
    const names = await tarGz.read(outerPath, '/', {
        type: 'raw',
    });
    
    restoreFs();
    
    const result = [paths.length, size, names.length];
    const expected = [4, 25, 3];
    
    t.deepEqual(result, expected);
    t.end();
});
