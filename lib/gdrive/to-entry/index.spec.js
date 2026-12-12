import {test} from 'supertape';
import {toEntry} from './index.js';

const modifiedTime = '2026-01-01T00:00:00.000Z';

test('redzip: gdrive: to-entry: folder', (t) => {
    const result = toEntry({
        id: 'f1',
        name: 'dir',
        mimeType: 'application/vnd.google-apps.folder',
        modifiedTime,
    });
    
    const expected = {
        id: 'f1',
        name: 'dir',
        size: 0,
        date: new Date(modifiedTime),
        mode: 0o755,
        owner: 'root',
        type: 'directory',
        native: false,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-entry: file', (t) => {
    const result = toEntry({
        id: 'f2',
        name: 'a.txt',
        mimeType: 'text/plain',
        size: '5',
        modifiedTime,
    });
    
    const expected = {
        id: 'f2',
        name: 'a.txt',
        size: 5,
        date: new Date(modifiedTime),
        mode: 0o644,
        owner: 'root',
        type: 'file',
        native: false,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('redzip: gdrive: to-entry: native file', (t) => {
    const {
        size,
        native,
        type,
    } = toEntry({
        id: 'f3',
        name: 'doc',
        mimeType: 'application/vnd.google-apps.document',
        modifiedTime,
    });
    
    const result = {
        size,
        native,
        type,
    };
    
    const expected = {
        size: 0,
        native: true,
        type: 'file',
    };
    
    t.deepEqual(result, expected);
    t.end();
});
