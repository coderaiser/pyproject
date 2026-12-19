import {runProcessors} from '@putout/engine-processor';
import {initProcessFile} from '@putout/cli-process-file';
import * as processorToml from '@putout/processor-toml';
import {rules} from '@putout/plugin-pyproject';

export const run = async (rawSource, name, options) => {
    const [, rule] = rules[name];
    
    const {processedSource} = await runProcessors({
        fix: true,
        name: 'pyproject.toml',
        processFile: initProcessFile({
            fix: true,
        }),
        options: {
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
        },
        rawSource,
        processorRunners: [processorToml],
    });
    
    return processedSource;
};
