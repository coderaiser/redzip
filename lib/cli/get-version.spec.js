import {test} from 'supertape';
import {getVersion} from './get-version.js';

test('redzip: cli get-version: reads version from package.json', async (t) => {
    const version = await getVersion();
    
    t.match(version, /^\d+\.\d+\.\d+$/);
    t.end();
});
