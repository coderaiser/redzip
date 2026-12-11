import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import {listFolder} from './index.js';

test('redzip: dropbox: list-folder: calls readDir with trailing slash stripped', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hi',
        },
    });
    
    const readDirSpy = stub(readDir);
    
    await listFolder('fake-token', '/Photos/', {
        type: 'raw',
    }, {
        readDir: readDirSpy,
    });
    const args = ['fake-token', '/Photos', {
        type: 'raw',
    }];
    
    t.calledWith(readDirSpy, args);
    t.end();
});

test('redzip: dropbox: list-folder: returns the files array', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hi',
        },
    });
    
    const files = await listFolder('fake-token', '/Photos', {}, {
        readDir,
    });
    
    const names = [];
    
    for (const {name} of files) {
        names.push(name);
    }
    
    const result = names;
    const expected = ['a.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: list-folder: empty folder', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const result = await listFolder('fake-token', '/Photos', {}, {
        readDir,
    });
    
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: list-folder: not found becomes ENOENT with syscall', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(listFolder, 'fake-token', '/nope', {
        syscall: 'scandir',
    }, {
        readDir,
    });
    
    t.equal(error.code, 'ENOENT');
    t.end();
});

test('redzip: dropbox: list-folder: syscall is in the ENOENT message', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(listFolder, 'fake-token', '/nope', {
        syscall: 'scandir',
    }, {
        readDir,
    });
    
    t.match(error.message, 'scandir');
    t.end();
});

test('redzip: dropbox: list-folder: other error propagates with original message', async (t) => {
    const {readDir} = createMockDropbox({
        token: 'real-token',
    });
    
    const [error] = await tryToCatch(listFolder, 'wrong-token', '/', {}, {
        readDir,
    });
    
    t.equal(error.message, 'invalid_access_token/');
    t.end();
});
