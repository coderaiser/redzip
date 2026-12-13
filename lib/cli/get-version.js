export const getVersion = async () => {
    const {default: pkg} = await import('../../package.json', {
        with: {
            type: 'json',
        },
    });
    
    return pkg.version;
};
