import {parse} from '@decimalturn/toml-patch';
import semver from 'semver';
import {run} from './run.js';

const isString = (a) => typeof a === 'string';

const NAME = /^[\dA-Za-z][\w.-]*/;
const MAJOR_MINOR_PATCH = /^(major|minor|patch)$/;

const getProject = (text) => parse(text).project || {};

export const getName = (text) => getProject(text).name;
export const getVersion = (text) => getProject(text).version;
export const getRepository = (text) => getProject(text).urls?.Repository;

export const getTool = (text, name) => parse(text).tool?.[name] || {};

const toCommand = (task) => {
    if (isString(task))
        return task;
    
    if (Array.isArray(task))
        return task
            .map(toCommand)
            .join(' && ');
    
    if (task.ref)
        return task.ref;
    
    if (task.sequence)
        return toCommand(task.sequence);
    
    return task.cmd || task.shell || task.script;
};

export const getScripts = (text) => {
    const tasks = getTool(text, 'poe').tasks || {};
    const entries = Object
        .entries(tasks)
        .map(([name, task]) => [name, toCommand(task)]);
    
    return Object.fromEntries(entries);
};

const toDependency = (requirement, group) => ({
    name: NAME.exec(requirement)[0],
    requirement,
    ...group && {
        group,
    },
});

export const getDependencies = (text) => {
    const {
        project = {},
        'dependency-groups': groups = {},
    } = parse(text);
    
    const {dependencies = []} = project;
    const result = [];
    
    for (const requirement of dependencies) {
        result.push(toDependency(requirement));
    }
    
    for (const [group, list] of Object.entries(groups)) {
        const requirements = list.filter((item) => typeof item === 'string');
        
        result.push(...requirements.map((requirement) => toDependency(requirement, group)));
    }
    
    return result;
};

const parseVersion = (version, current) => {
    const isBump = MAJOR_MINOR_PATCH.test(version);
    const result = isBump ? semver.inc(current, version) : semver.parse(version)?.version;
    
    if (!result)
        throw Error(`Not valid version: '${isBump ? current : version}'`);
    
    return result;
};

export const setVersion = async (text, version) => {
    const current = getVersion(text);
    
    if (!current)
        throw Error(`'project.version' not found`);
    
    return await run(text, 'set-version', {
        version: parseVersion(version, current),
    });
};

export const addDependency = async (text, options) => {
    parse(text);
    
    return await run(text, 'add-dependency', options);
};

export const updateDependency = async (text, options) => {
    parse(text);
    
    return await run(text, 'update-dependency', options);
};

export const removeDependency = async (text, name) => {
    parse(text);
    
    return await run(text, 'remove-dependency', {
        name,
    });
};
