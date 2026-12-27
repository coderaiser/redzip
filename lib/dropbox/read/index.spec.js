import {test, stub} from 'supertape';
import {pullout} from 'pullout';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import read from './index.js';

const getName = ({name}) => name;

const {stringify} = JSON;

const fixturePath = new URL('../fixture/work.dropbox', import.meta.url).pathname;

test('redzip: dropbox: read: file stream has type and contentLength', async (t) => {
    const {
        readDir,
        createReadStream,
    } = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const stream = await read(fixturePath, '/a.txt', {}, {
        readDir,
        createReadStream,
    });
    
    const expected = {
        type: 'file',
        contentLength: 5,
    };
    
    const result = {
        type: stream.type,
        contentLength: stream.contentLength,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: read: file stream content', async (t) => {
    const {
        readDir,
        createReadStream,
    } = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const stream = await read(fixturePath, '/a.txt', {}, {
        readDir,
        createReadStream,
    });
    
    const result = await pullout(stream);
    const expected = 'hello';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: dropbox: read: file calls createReadStream with the dropbox path', async (t) => {
    const {
        readDir,
        createReadStream,
    } = createMockDropbox({
        files: {
            '/a.txt': 'hello',
        },
    });
    
    const createReadStreamSpy = stub(createReadStream);
    
    await read(fixturePath, '/a.txt', {}, {
        readDir,
        createReadStream: createReadStreamSpy,
    });
    
    t.calledWith(createReadStreamSpy, ['fake-token', '/a.txt']);
    t.end();
});

test('redzip: dropbox: read: directory returns an array of entries', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hi',
        },
    });
    
    const entries = await read(fixturePath, '/Photos', {
        type: 'raw',
    }, {
        readDir,
    });
    
    const result = Array.from(entries, getName);
    const expected = ['a.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: read: root directory', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/a.txt': 'hi',
        },
    });
    
    const entries = await read(fixturePath, '/', {}, {
        readDir,
    });
    
    t.equal(entries.length, 1);
    t.end();
});

test('redzip: dropbox: read: not found', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(read, fixturePath, '/nope', {}, {
        readDir,
    });
    
    t.match(error.message, `open '/nope'`);
    t.end();
});

test('redzip: dropbox: read: bad token file is EINVAL', async (t) => {
    const readDir = stub();
    const readFile = stub().resolves(stringify({}));
    
    const [error] = await tryToCatch(read, fixturePath, '/a.txt', {}, {
        readDir,
        readFile,
    });
    
    t.equal(error.code, 'EINVAL');
    t.end();
});

test('redzip: dropbox: read: bad token file makes no dropbox call', async (t) => {
    const readDir = stub();
    const readFile = stub().resolves(stringify({}));
    
    await tryToCatch(read, fixturePath, '/a.txt', {}, {
        readDir,
        readFile,
    });
    
    t.notCalled(readDir);
    t.end();
});
