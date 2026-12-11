import {sep as _sep} from 'node:path';
import {backends, localBackend} from './backends.js';

const byIndex = (a, b) => a.index - b.index;

export default (path, overrides = {}) => {
    const {sep = _sep} = overrides;
    const candidates = [];
    
    for (const {extension, module} of backends) {
        const index = path.indexOf(`${extension}${sep}`);
        
        if (index !== -1)
            candidates.push({
                module,
                extension,
                index,
            });
    }
    
    candidates.sort(byIndex);
    
    for (const {module, extension} of candidates) {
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
    const replaced = path.replace(marker, `*${sep}`);
    let [outer, inner = ''] = replaced.split('*');
    
    inner = inner.replace(/\\/g, '/');
    
    return [
        `${outer}${extension}`,
        inner || '',
    ];
}
