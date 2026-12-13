import {test} from 'supertape';
import {commands} from './index.js';

test('redzip: cli commands: connect is a function', (t) => {
    const result = typeof commands.connect;
    const expected = 'function';
    
    t.equal(result, expected);
    t.end();
});

test('redzip: cli commands: keys', (t) => {
    const result = Object.keys(commands);
    const expected = [
        'read',
        'write',
        'remove',
        'connect',
    ];
    
    t.deepEqual(result, expected);
    t.end();
});
