import {stat} from 'node:fs/promises';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import * as redzip from './redzip.js';
import {mockFatFile} from './fat/fixture/mock.js';
import {
    mockTarFile,
    mockTarGzFile,
    mockTarBzip2File,
} from './tar/fixture/mock.js';
import {mockRarFile} from './rar/fixture/mock.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

test('redzip: read: directory', async (t) => {
    const {path} = await redzip.read('/bin', {
        root: '/',
    });
    
    const expected = '/bin/';
    
    t.equal(path, expected);
    t.end();
});

test('redzip: remove', async (t) => {
    const [error] = await tryToCatch(redzip.remove, 'xxx');
    
    t.match(error.message, `ENOENT: no such file or directory`);
    t.end();
});

test('redzip: list', async (t) => {
    const [error] = await tryToCatch(redzip.list, '/not-exist/root');
    
    t.ok(error, error.message);
    t.end();
});

test('redzip: readStat', async (t) => {
    const fixture = join(__dirname, 'fixture', 'read-stat');
    const result = await redzip.readStat(fixture);
    const {mode} = await stat(fixture);
    
    delete result.isDirectory;
    delete result.date;
    delete result.owner;
    
    const expected = {
        mode,
        name: 'read-stat',
        size: 6,
        type: 'file',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: readStat: fat', async (t) => {
    const {outerPath, restoreFs} = await mockFatFile();
    const {size} = await redzip.readStat(`${outerPath}/readme.md`);
    
    restoreFs();
    
    t.equal(size, 13);
    t.end();
});

test('redzip: readStat: tar', async (t) => {
    const {outerPath, restoreFs} = await mockTarFile();
    const {size} = await redzip.readStat(`${outerPath}/hello.txt`);
    
    restoreFs();
    
    t.equal(size, 11);
    t.end();
});

test('redzip: readStat: rar', async (t) => {
    const {outerPath, restoreFs} = await mockRarFile();
    const {size} = await redzip.readStat(`${outerPath}/hello.txt`);
    
    restoreFs();
    
    t.equal(size, 11);
    t.end();
});

test('redzip: read: tar.gz: directory', async (t) => {
    const {outerPath, restoreFs} = await mockTarGzFile();
    const {files} = await redzip.read(`${outerPath}/dir/`);
    
    restoreFs();
    
    t.equal(files[0].name, 'nested.txt');
    t.end();
});

test('redzip: read: tar.bz2: file', async (t) => {
    const {outerPath, restoreFs} = await mockTarBzip2File();
    const {size} = await redzip.readStat(`${outerPath}/hello.txt`);
    
    restoreFs();
    
    t.equal(size, 11);
    t.end();
});
