import {find} from '@putout/processor-toml';

export const validate = (text) => {
    const [place] = find(text);
    
    if (!place)
        return;
    
    const {message, position} = place;
    const {line, column} = position;
    
    throw Error(`Not valid pyproject.toml (${line}:${column + 1}): ${message}`);
};
