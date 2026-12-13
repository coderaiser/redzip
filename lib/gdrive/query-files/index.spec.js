import {test, stub} from 'supertape';
import {tryToCatch} from 'try-to-catch';
import {createMockDrive} from '../fixture/mock.js';
import {queryFiles} from './index.js';

const extractId = ({name}) => name;
const extractPageToken = ({params}) => params.pageToken;

const context = {
    syscall: 'scandir',
    path: '/',
};

const q = `'root' in parents and trashed = false`;

test('redzip: gdrive: query-files: one page', async (t) => {
    const {client} = createMockDrive({
        files: {
            '/a.txt': 'a',
        },
    });
    
    const files = await queryFiles(client, q, context);
    const result = [];
    
    for (const {name} of files) {
        result.push(name);
    }
    
    const expected = ['a.txt'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: query-files: three pages', async (t) => {
    const {client, calls} = createMockDrive({
        files: {
            '/1': 'a',
            '/2': 'a',
            '/3': 'a',
            '/4': 'a',
            '/5': 'a',
        },
    });
    
    const files = await queryFiles(client, q, context);
    
    const result = {
        names: files.map(extractId),
        pages: calls.map(extractPageToken),
    };
    
    const expected = {
        names: [
            '1',
            '2',
            '3',
            '4',
            '5',
        ],
        pages: ['0', '2', '4'],
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: query-files: send q, fields, and pageSize', async (t) => {
    const list = stub().resolves({
        data: {
            files: [],
        },
    });
    
    const drive = {
        files: {
            list,
        },
    };
    
    await queryFiles(drive, q, context);
    
    const expected = [{
        q,
        fields: 'nextPageToken, files(id, name, mimeType, size, modifiedTime)',
        pageSize: 1000,
        pageToken: undefined,
    }];
    
    t.calledWith(list, expected);
    t.end();
});

test('redzip: gdrive: query-files: call list as a method of files', async (t) => {
    let owner = null;
    
    const drive = {
        files: {
            list() {
                owner = this;
                return {
                    data: {
                        files: [],
                    },
                };
            },
        },
    };
    
    await queryFiles(drive, q, context);
    
    t.equal(owner, drive.files);
    t.end();
});

test('redzip: gdrive: query-files: error is mapped', async (t) => {
    const drive = {
        files: {
            list: stub().rejects(Object.assign(Error('unauthorized'), {
                status: 401,
            })),
        },
    };
    
    const [error] = await tryToCatch(queryFiles, drive, q, context);
    
    t.equal(error.code, 'EACCES');
    t.end();
});
