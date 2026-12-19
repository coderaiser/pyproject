import {parse as parseToml} from '@decimalturn/toml-patch';
import {tryCatch} from 'try-catch';

export const parse = (text) => {
    const [error, result] = tryCatch(parseToml, text);
    
    if (!error)
        return result;
    
    const {
        line,
        column,
        message,
    } = error;
    
    const reason = message
        .split('\n')
        .pop();
    
    throw Error(`Not valid pyproject.toml (${line}:${column + 1}): ${reason}`);
};
