const {assign} = Object;

export const toFsError = (error, path) => {
    if (error.path)
        return error;
    
    return assign(error, {
        path,
    });
};
