import {test} from 'supertape';
import * as rar from './index.js';

test('redzip: rar: exports', (t) => {
    const result = Object
        .keys(rar)
        .sort();
    
    const expected = [
        'list',
        'read',
        'readSize',
        'readStat',
        'remove',
        'write',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});
