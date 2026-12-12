import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import {listFolder} from './index.js';

const context = {
    syscall: 'scandir',
    path: '/',
};

const files = {
    '/b.txt': 'bb',
    '/a.txt': 'a',
    '/dir': null,
    '/c.txt': 'cccc',
};

test('redzip: gdrive: list-folder: default is sorted and formatted', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const result = await listFolder(client, 'root', {}, context);
    
    const expected = [{
        name: 'dir',
        size: '0b',
        date: '01.01.2026',
        time: '00:00:00',
        mode: 'rwx r-x r-x',
        owner: 'root',
        type: 'directory',
    }, {
        name: 'a.txt',
        size: '1b',
        date: '01.01.2026',
        time: '00:00:00',
        mode: 'rw- r-- r--',
        owner: 'root',
        type: 'file',
    }, {
        name: 'b.txt',
        size: '2b',
        date: '01.01.2026',
        time: '00:00:00',
        mode: 'rw- r-- r--',
        owner: 'root',
        type: 'file',
    }, {
        name: 'c.txt',
        size: '4b',
        date: '01.01.2026',
        time: '00:00:00',
        mode: 'rw- r-- r--',
        owner: 'root',
        type: 'file',
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list-folder: raw', async (t) => {
    const {client} = createMockDrive({
        files: {
            '/a.txt': 'a',
        },
    });
    
    const result = await listFolder(client, 'root', {
        type: 'raw',
    }, context);
    
    const expected = [{
        name: 'a.txt',
        size: 1,
        date: new Date('2026-01-01T00:00:00.000Z'),
        mode: 0o644,
        owner: 'root',
        type: 'file',
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list-folder: sort by size, descending', async (t) => {
    const {client} = createMockDrive({
        files,
    });
    
    const items = await listFolder(client, 'root', {
        type: 'raw',
        sort: 'size',
        order: 'desc',
    }, context);
    
    const result = [];
    
    for (const {name} of items) {
        result.push(name);
    }
    
    const expected = [
        'dir',
        'c.txt',
        'b.txt',
        'a.txt',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list-folder: empty folder', async (t) => {
    const {client} = createMockDrive();
    const result = await listFolder(client, 'root', {}, context);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list-folder: native file has size 0', async (t) => {
    const {client, add} = createMockDrive();
    
    add('root', {
        name: 'doc',
        mimeType: 'application/vnd.google-apps.document',
    });
    
    const [item] = await listFolder(client, 'root', {
        type: 'raw',
    }, context);
    
    const result = {
        name: item.name,
        size: item.size,
        type: item.type,
    };
    
    const expected = {
        name: 'doc',
        size: 0,
        type: 'file',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list-folder: items have no id and no native key', async (t) => {
    const {client} = createMockDrive({
        files: {
            '/a.txt': 'a',
        },
    });
    
    const [item] = await listFolder(client, 'root', {
        type: 'raw',
    }, context);
    
    const result = Object.keys(item);
    
    const expected = [
        'name',
        'size',
        'date',
        'mode',
        'owner',
        'type',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: list-folder: error is mapped', async (t) => {
    const client = {
        files: {
            list: stub().rejects(Object.assign(Error('not found'), {
                status: 404,
            })),
        },
    };
    
    const [error] = await tryToCatch(listFolder, client, 'root', {}, context);
    
    t.equal(error.code, 'ENOENT');
    t.end();
});
