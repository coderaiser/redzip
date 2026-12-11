import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDropbox} from '../fixture/mock.js';
import {findEntry} from './index.js';

test('redzip: dropbox: find-entry: root returns a synthetic entry', async (t) => {
    const entry = await findEntry('fake-token', '/', 'stat', {});
    
    const expected = {
        type: 'directory',
        name: '',
    };
    
    const result = {
        type: entry.type,
        name: entry.name,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: find-entry: root makes no readDir call', async (t) => {
    const {readDir} = createMockDropbox();
    const readDirSpy = stub(readDir);
    
    await findEntry('fake-token', '/', 'stat', {
        readDir: readDirSpy,
    });
    
    t.notCalled(readDirSpy);
    t.end();
});

test('redzip: dropbox: find-entry: found in parent', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/img.jpg': 'hi',
        },
    });
    
    const entry = await findEntry('fake-token', '/Photos/img.jpg', 'stat', {
        readDir,
    });
    
    const expected = {
        name: 'img.jpg',
        type: 'file',
    };
    
    const result = {
        name: entry.name,
        type: entry.type,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: find-entry: trailing slash finds the folder itself', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const entry = await findEntry('fake-token', '/Photos/', 'stat', {
        readDir,
    });
    
    const expected = {
        name: 'Photos',
        type: 'directory',
    };
    
    const result = {
        name: entry.name,
        type: entry.type,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: find-entry: missing entry is ENOENT', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const [error] = await tryToCatch(findEntry, 'fake-token', '/Photos/nope.txt', 'stat', {
        readDir,
    });
    
    const expected = {
        code: 'ENOENT',
        path: '/Photos/nope.txt',
    };
    
    const result = {
        code: error.code,
        path: error.path,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: find-entry: missing parent is ENOENT', async (t) => {
    const {readDir} = createMockDropbox();
    
    const [error] = await tryToCatch(findEntry, 'fake-token', '/nope/a.txt', 'stat', {
        readDir,
    });
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
