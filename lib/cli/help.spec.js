import {test} from 'supertape';
import {commands, help} from './help.js';

test('redzip: cli help: contains connect', (t) => {
    const cmdStr = String(commands);
    
    t.match(cmdStr, 'connect');
    t.end();
});

test('redzip: cli help: starts with usage line', (t) => {
    t.match(help(), /^Usage: redzip/);
    t.end();
});

test('redzip: cli help: mentions --version', (t) => {
    t.match(help(), '--version');
    t.end();
});
