import putout from 'putout';
import {branch, merge} from '@putout/processor-toml';
import {rules} from '@putout/plugin-pyproject';

export const run = (rawSource, name, options) => {
    const [, rule] = rules[name];
    const [{source}] = branch(rawSource);
    
    const {code} = putout(source, {
        fix: true,
        plugins: [
            [
                name, {
                    ...rule,
                },
            ],
        ],
        rules: {
            [name]: ['on', options],
        },
    });
    
    return merge(rawSource, [code]);
};
