import putout from 'putout';
import {branch, merge} from '@putout/processor-toml';
import {rules} from '@putout/plugin-pyproject';
import {parse} from './parse.js';

export const run = (rawSource, name, options) => {
    parse(rawSource);
    
    const [, rule] = rules[name];
    const [{source}] = branch(rawSource);
    
    const {code} = putout(source, {
        plugins: [
            [name, rule],
        ],
        rules: {
            [name]: ['on', options],
        },
    });
    
    return merge(rawSource, [code]);
};
