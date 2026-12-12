import {test} from 'supertape';
import {createMockDropbox} from '../fixture/mock.js';
import {walk} from './index.js';

const checkPath = ({path}) => path;

test('redzip: dropbox: walk: nested structure, depth-first', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hi',
            '/Photos/Sub': null,
            '/Photos/Sub/b.txt': 'yo',
        },
    });
    
    const result = await walk('fake-token', '/Photos', {
        readDir,
    });
    
    const paths = result
        .map(checkPath)
        .sort();
    
    const expected = [
        '/Photos/Sub',
        '/Photos/Sub/b.txt',
        '/Photos/a.txt',
    ];
    
    t.deepEqual(paths, expected);
    t.end();
});

test('redzip: dropbox: walk: empty folder', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
        },
    });
    
    const result = await walk('fake-token', '/Photos', {
        readDir,
    });
    
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: dropbox: walk: file-only folder, no recursion', async (t) => {
    const {readDir} = createMockDropbox({
        files: {
            '/Photos': null,
            '/Photos/a.txt': 'hi',
        },
    });
    
    const result = await walk('fake-token', '/Photos', {
        readDir,
    });
    
    const paths = [];
    
    for (const {path} of result) {
        paths.push(path);
    }
    
    const expected = ['/Photos/a.txt'];
    
    t.deepEqual(paths, expected);
    t.end();
});
