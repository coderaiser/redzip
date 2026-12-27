import path from 'node:path';
import {test} from 'supertape';
import redfs from './redfs.js';
import * as zip from './zip/index.js';
import * as fat from './fat/index.js';
import * as ext2 from './ext2/index.js';
import * as img from './img/index.js';
import {
    tar,
    tarGz,
    tarBzip2,
} from './tar/index.js';
import * as rar from './rar/index.js';
import * as local from './local/index.js';
import * as dropbox from './dropbox/index.js';
import * as gdrive from './gdrive/index.js';
import * as postgres from './postgres/index.js';

test('redzip: redfs', (t) => {
    const {sep} = path.win32;
    const [, outerPath] = redfs('c:\\windows', {
        sep,
    });
    
    const expected = 'c:\\windows';
    
    t.equal(outerPath, expected);
    t.end();
});

test('redzip: redfs: outer', (t) => {
    const {sep} = path.win32;
    const [, outerPath] = redfs('c:\\windows\\hello.zip\\readme.txt', {
        sep,
    });
    
    const expected = 'c:\\windows\\hello.zip';
    
    t.equal(outerPath, expected);
    t.end();
});

test('redzip: redfs: inner', (t) => {
    const {sep} = path.win32;
    const [, , innerPath] = redfs('c:\\windows\\hello.zip\\readme.txt', {
        sep,
    });
    
    const expected = '/readme.txt';
    
    t.equal(innerPath, expected);
    t.end();
});

test('redzip: redfs: fat', (t) => {
    const [backend, outerPath, innerPath] = redfs('/tmp/a.fat/readme.md', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [fat, '/tmp/a.fat', '/readme.md'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: ext2', (t) => {
    const [backend, outerPath, innerPath] = redfs('/tmp/a.ext2/readme.md', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [ext2, '/tmp/a.ext2', '/readme.md'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: img', (t) => {
    const [backend, outerPath, innerPath] = redfs('/tmp/a.img/readme.md', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [img, '/tmp/a.img', '/readme.md'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: tar', (t) => {
    const result = redfs('/tmp/a.tar/hello.txt', {
        sep: '/',
    });
    
    const expected = [tar, '/tmp/a.tar', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: tar.gz', (t) => {
    const result = redfs('/tmp/a.tar.gz/hello.txt', {
        sep: '/',
    });
    
    const expected = [tarGz, '/tmp/a.tar.gz', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: tar.bz2', (t) => {
    const result = redfs('/tmp/a.tar.bz2/hello.txt', {
        sep: '/',
    });
    
    const expected = [tarBzip2, '/tmp/a.tar.bz2', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: rar', (t) => {
    const result = redfs('/tmp/a.rar/hello.txt', {
        sep: '/',
    });
    
    const expected = [rar, '/tmp/a.rar', '/hello.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: no inner path after marker', (t) => {
    const [backend, outerPath, innerPath] = redfs('a.fat', {
        sep: '',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [local, 'a.fat', ''];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: dropbox', (t) => {
    const [backend, outerPath, innerPath] = redfs('/home/user/work.dropbox/Photos/img.jpg', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [dropbox, '/home/user/work.dropbox', '/Photos/img.jpg'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: dropbox mount root', (t) => {
    const [backend, outerPath, innerPath] = redfs('/home/user/work.dropbox/', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [dropbox, '/home/user/work.dropbox', '/'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: gdrive', (t) => {
    const [backend, outerPath, innerPath] = redfs('/home/user/work.gdrive/Docs/a.txt', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [gdrive, '/home/user/work.gdrive', '/Docs/a.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: gdrive mount root', (t) => {
    const [backend, outerPath, innerPath] = redfs('/home/user/work.gdrive/', {
        sep: '/',
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [gdrive, '/home/user/work.gdrive', '/'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: windows dropbox with sep', (t) => {
    const [backend, outerPath, innerPath] = redfs('c:\\u\\work.dropbox\\Photos\\img.jpg', {
        sep: path.win32.sep,
    });
    
    const result = [backend, outerPath, innerPath];
    const expected = [dropbox, 'c:\\u\\work.dropbox', '/Photos/img.jpg'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: dropbox marker before zip marker wins', (t) => {
    const result = redfs('/1.dropbox/2.zip/x.txt', {
        sep: '/',
    });
    
    const expected = [dropbox, '/1.dropbox', '/2.zip/x.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: zip marker before dropbox marker wins', (t) => {
    const result = redfs('/1.zip/2.dropbox/x.txt', {
        sep: '/',
    });
    
    const expected = [zip, '/1.zip', '/2.dropbox/x.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: redfs: postgres', (t) => {
    const result = redfs('/home/user/work.postgres/users/1.json', {
        sep: '/',
    });
    
    const expected = [postgres, '/home/user/work.postgres', '/users/1.json'];
    
    t.deepEqual(result, expected);
    t.end();
});
