import semver from 'semver';
import {get} from './get.js';
import {run} from './run.js';

const transformToCommandInGetScripts = (run) => ([name, task]) => [name, toCommand(task, run)];
const transformToCommand = (run) => (item) => toCommand(item, run, true);
const isString = (a) => typeof a === 'string';

const NAME = /^[\dA-Za-z][\w.-]*/;
const MAJOR_MINOR_PATCH = /^(major|minor|patch)$/;

export const getName = (text) => get(text, ['project', 'name']);
export const getVersion = (text) => get(text, ['project', 'version']);
export const getRequiresPython = (text) => get(text, [
    'project',
    'requires-python',
]);
export const getRepository = (text) => get(text, [
    'project',
    'urls',
    'Repository',
]);

export const getTool = (text, name) => get(text, ['tool', name]) || {};

const defaultRun = (name, args) => args ? `${name} ${args}` : name;

const toReference = (string, run) => {
    const [name, ...args] = string.split(' ');
    
    return run(name, args.join(' '));
};

const toCommand = (task, run, isReference) => {
    if (isString(task) && isReference)
        return toReference(task, run);
    
    if (isString(task))
        return task;
    
    if (Array.isArray(task))
        return task
            .map(transformToCommand(run))
            .join(' && ');
    
    if (task.ref)
        return toReference(task.ref, run);
    
    if (task.sequence)
        return toCommand(task.sequence, run, true);
    
    return task.cmd || task.shell || task.script;
};

export const getScripts = (text, {run = defaultRun} = {}) => {
    const tasks = get(text, [
        'tool',
        'poe',
        'tasks',
    ]) || {};
    
    const entries = Object
        .entries(tasks)
        .map(transformToCommandInGetScripts(run));
    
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
    const dependencies = get(text, ['project', 'dependencies']) || [];
    const groups = get(text, ['dependency-groups']) || {};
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

export const setVersion = (text, version) => {
    const current = getVersion(text);
    
    if (!current)
        throw Error(`'project.version' not found`);
    
    return run(text, 'set-version', {
        version: parseVersion(version, current),
    });
};

export const addDependency = (text, options) => run(text, 'add-dependency', options);

export const updateDependency = (text, options) => run(text, 'update-dependency', options);

export const removeDependency = (text, name) => {
    return run(text, 'remove-dependency', {
        name,
    });
};
