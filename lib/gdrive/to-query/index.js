const isUndefined = (a) => typeof a === 'undefined';
const escape = (a) => a
    .replaceAll('\\', '\\\\')
    .replaceAll(`'`, `\\'`);

export const toQuery = ({parentId, name}) => {
    const parent = `'${parentId}' in parents and trashed = false`;
    
    if (isUndefined(name))
        return parent;
    
    return `${parent} and name = '${escape(name)}'`;
};
