import {parseConfig} from '../parse-config/index.js';
import {resolvePath} from '../resolve-path/index.js';
import {withClient} from '../with-client/index.js';
import {loadEntry} from './index.js';

export const openEntry = async (outerPath, innerPath, syscall, overrides) => {
    const config = await parseConfig(outerPath, overrides);
    
    // an invalid path fails before a connection is made
    resolvePath(innerPath, config.limit, syscall);
    
    const load = async (query) => await loadEntry(query, config, innerPath, syscall);
    
    return await withClient(config, {
        readOnly: true,
    }, load, overrides);
};
