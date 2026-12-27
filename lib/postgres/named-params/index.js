import {toFsError} from '../to-fs-error/index.js';

const transformName = (params) => (name) => params[name];

// quoted text, comments and casts are matched first, so they stay as they are
const TOKEN = /\b[eE]'(?:\\.|''|[^'\\])*'|'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[\s\S]*?\*\/|\$([A-Za-z_]\w*)?\$[\s\S]*?\$\1\$|::|:([A-Za-z_]\w*)/g;

export const namedParams = (sql, params) => {
    const names = [];
    
    const text = sql.replace(TOKEN, (token, tag, name) => {
        if (!name)
            return token;
        
        if (!Object.hasOwn(params, name))
            throw toFsError('EINVAL', {
                syscall: 'query',
                path: '',
                detail: `unknown parameter: ${name}`,
            });
        
        if (!names.includes(name))
            names.push(name);
        
        return `$${names.indexOf(name) + 1}`;
    });
    
    return {
        text,
        names,
        values: names.map(transformName(params)),
    };
};
