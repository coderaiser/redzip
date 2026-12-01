import {sep as _sep} from 'node:path';
import {backends, localBackend} from './backends.js';

export default (path, overrides = {}) => {
    const {sep = _sep} = overrides;
    
    for (const {extension, module} of backends) {
        const [outerPath, innerPath] = split(path, extension, {
            sep,
        });
        
        if (innerPath)
            return [
                module,
                outerPath,
                innerPath,
            ];
    }
    
    return [
        localBackend,
        path,
        '',
    ];
};

function split(path, extension, {sep}) {
    const marker = `${extension}${sep}`;
    
    if (!path.includes(marker))
        return [path, ''];
    
    const replaced = path.replace(marker, `*${sep}`);
    let [outer, inner = ''] = replaced.split('*');
    
    inner = inner.replace(/\\/g, '/');
    
    return [
        `${outer}${extension}`,
        inner || '',
    ];
}
