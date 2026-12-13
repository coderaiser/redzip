import {test} from 'supertape';
import {commands} from './help.js';

test('redzip: cli help: contains connect', (t) => {
    const cmdStr = String(commands);
    
    t.match(cmdStr, 'connect');
    t.end();
});
