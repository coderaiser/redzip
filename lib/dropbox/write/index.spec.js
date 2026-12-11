import {Readable} from 'node:stream';
import {createGzip} from 'node:zlib';
import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import write from './index.js';

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: write: stream is stored', async (t) => {
    const {
        store,
        createWriteStream,
    } = createMockDropbox();
    
    await write(fixturePath, '/a.txt', Readable.from('hello'), {}, {
        createWriteStream,
    });
    const result = store.get('/a.txt').toString();
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: dropbox: write: no stream calls mkdir with the trailing slash stripped', async (t) => {
    const {
        mkdir,
        createWriteStream,
    } = createMockDropbox();
    
    const mkdirSpy = stub(mkdir);
    
    await write(fixturePath, '/Photos/', null, {}, {
        mkdir: mkdirSpy,
        createWriteStream,
    });
    
    t.calledWith(mkdirSpy, ['fake-token', '/Photos']);
    t.end();
});

test('redzip: dropbox: write: no stream never calls createWriteStream', async (t) => {
    const {
        mkdir,
        createWriteStream,
    } = createMockDropbox();
    
    const createWriteStreamSpy = stub(createWriteStream);
    
    await write(fixturePath, '/Photos/', null, {}, {
        mkdir,
        createWriteStream: createWriteStreamSpy,
    });
    
    t.notCalled(createWriteStreamSpy);
    t.end();
});

test('redzip: dropbox: write: unzip decompresses before storing', async (t) => {
    const {
        store,
        createWriteStream,
    } = createMockDropbox();
    
    const gzipped = Readable
        .from('hello')
        .pipe(createGzip());
    
    await write(fixturePath, '/a.txt', gzipped, {
        unzip: true,
    }, {
        createWriteStream,
    });
    const result = store.get('/a.txt').toString();
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: dropbox: write: upload error rejects', async (t) => {
    const {readDir} = createMockDropbox();
    const createWriteStream = () => {
        throw Error('invalid_access_token/');
    };
    
    const [error] = await tryToCatch(write, fixturePath, '/a.txt', Readable.from('hello'), {}, {
        createWriteStream,
        readDir,
    });
    
    t.equal(error.message, 'invalid_access_token/');
    t.end();
});
