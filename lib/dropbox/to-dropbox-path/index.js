export const toDropboxPath = (path) => {
    if (path.length > 1 && path.endsWith('/'))
        return path.slice(0, -1);
    
    return path;
};
