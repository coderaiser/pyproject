import putout from 'putout';
import {branch} from '@putout/processor-toml';
import {rules} from '@putout/plugin-pyproject';
import {validate} from './validate.js';

const NAME = 'get-value';

export const get = (text, path) => {
    validate(text);
    
    const [, rule] = rules[NAME];
    const [{source}] = branch(text);
    
    const {places} = putout(source, {
        fix: false,
        plugins: [
            [NAME, rule],
        ],
        rules: {
            [NAME]: ['on', {
                path,
            }],
        },
    });
    
    const [place] = places;
    
    if (!place)
        return undefined;
    
    return JSON.parse(place.message);
};
