import {test} from 'supertape';
import {createMockDrive} from '../fixture/mock.js';
import {walk} from './index.js';

const context = {
    syscall: 'scandir',
    path: '/',
};

test('redzip: gdrive: walk: nested tree, folder before its children', async (t) => {
    const {client} = createMockDrive({
        files: {
            '/a.txt': 'a',
            '/dir': null,
            '/dir/b.txt': 'b',
            '/dir/sub': null,
            '/dir/sub/c.txt': 'c',
        },
    });
    
    const entries = await walk(client, 'root', '/', context);
    const result = [];
    
    for (const {path} of entries) {
        result.push(path);
    }
    
    const expected = [
        '/a.txt',
        '/dir',
        '/dir/b.txt',
        '/dir/sub',
        '/dir/sub/c.txt',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: walk: base path is the prefix', async (t) => {
    const {client} = createMockDrive({
        files: {
            '/a.txt': 'a',
        },
    });
    
    const [entry] = await walk(client, 'root', '/base', context);
    
    t.equal(entry.path, '/base/a.txt');
    t.end();
});

test('redzip: gdrive: walk: empty folder', async (t) => {
    const {client} = createMockDrive();
    const result = await walk(client, 'root', '/', context);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});
