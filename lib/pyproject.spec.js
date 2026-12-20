import {test} from 'supertape';
import {montag} from 'montag';
import {tryCatch} from 'try-catch';
import {
    getName,
    getVersion,
    getRepository,
    getRequiresPython,
    getTool,
    getScripts,
    getDependencies,
    setVersion,
    addDependency,
    updateDependency,
    removeDependency,
} from './pyproject.js';

const formatDate = (item) => `    "${item}",\n`;

const list = (items) => items
    .map(formatDate)
    .join('');

const build = (overrides = {}) => {
    const {
        version = '0.5.4',
        dependencies = ['libcst>=1.9'],
        dev = ['ruff>=0.6'],
    } = overrides;
    
    return `[project]
name = "splin"
version = "${version}"
dependencies = [
${list(dependencies)}]

[project.urls]
Repository = "https://github.com/coderaiser/splin"

[dependency-groups]
dev = [
${list(dev)}]

[tool.wisdom]
release = true

[tool.poe.tasks]
test = "pytest"
lint = {cmd = "ruff check ."}
check = ["lint", "test"]
release = ["check", {ref = "lint --fix"}]
`;
};

const text = build();

const dynamic = montag`
    [project]
    name = "splin"
    dynamic = ["version"]
` + '\n';

test('pyproject: getName', (t) => {
    const result = getName(text);
    const expected = 'splin';
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: getVersion', (t) => {
    const result = getVersion(text);
    const expected = '0.5.4';
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: getVersion: dynamic', (t) => {
    const result = getVersion(dynamic);
    
    t.notOk(result);
    t.end();
});

test('pyproject: getRepository', (t) => {
    const result = getRepository(text);
    const expected = 'https://github.com/coderaiser/splin';
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: getRepository: no urls', (t) => {
    const result = getRepository(dynamic);
    
    t.notOk(result);
    t.end();
});

test('pyproject: getTool', (t) => {
    const result = getTool(text, 'wisdom');
    const expected = {
        release: true,
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getTool: no tool', (t) => {
    const result = getTool(dynamic, 'wisdom');
    const expected = {};
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getScripts', (t) => {
    const result = getScripts(text);
    const expected = {
        test: 'pytest',
        lint: 'ruff check .',
        check: 'lint && test',
        release: 'check && lint --fix',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getScripts: no tasks', (t) => {
    const result = getScripts(dynamic);
    const expected = {};
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getDependencies', (t) => {
    const result = getDependencies(text);
    const expected = [{
        name: 'libcst',
        requirement: 'libcst>=1.9',
    }, {
        name: 'ruff',
        requirement: 'ruff>=0.6',
        group: 'dev',
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getDependencies: no dependencies', (t) => {
    const result = getDependencies(dynamic);
    const expected = [];
    
    t.deepEqual(result, expected);
    t.end();
});

const notValid = '[project';
const message = `Not valid pyproject.toml (1:9): Expected table closing "]", found end of file`;

test('pyproject: read: not valid toml', (t) => {
    const [error] = tryCatch(getName, notValid);
    
    t.equal(error.message, message);
    t.end();
});

test('pyproject: setVersion', (t) => {
    const result = setVersion(text, '0.5.5');
    
    t.equal(result, build({
        version: '0.5.5',
    }));
    t.end();
});

test('pyproject: setVersion: v prefix', (t) => {
    const result = setVersion(text, 'v0.5.5');
    
    t.equal(result, build({
        version: '0.5.5',
    }));
    t.end();
});

test('pyproject: setVersion: minor', (t) => {
    const result = setVersion(text, 'minor');
    
    t.equal(result, build({
        version: '0.6.0',
    }));
    t.end();
});

test('pyproject: setVersion: major', (t) => {
    const result = setVersion(text, 'major');
    
    t.equal(result, build({
        version: '1.0.0',
    }));
    t.end();
});

test('pyproject: setVersion: patch', (t) => {
    const result = setVersion(text, 'patch');
    
    t.equal(result, build({
        version: '0.5.5',
    }));
    t.end();
});

test('pyproject: setVersion: not valid version', (t) => {
    const [error] = tryCatch(setVersion, text, 'hello');
    
    t.equal(error.message, `Not valid version: 'hello'`);
    t.end();
});

test('pyproject: setVersion: dynamic', (t) => {
    const [error] = tryCatch(setVersion, dynamic, '1.0.0');
    
    t.equal(error.message, `'project.version' not found`);
    t.end();
});

test('pyproject: setVersion: same', (t) => {
    const result = setVersion(text, '0.5.4');
    
    t.equal(result, text);
    t.end();
});

test('pyproject: setVersion: not valid toml', (t) => {
    const [error] = tryCatch(setVersion, notValid, '1.0.0');
    
    t.equal(error.message, message);
    t.end();
});

test('pyproject: addDependency', (t) => {
    const result = addDependency(text, {
        name: 'requests',
        version: '2.0',
    });
    
    const expected = build({
        dependencies: ['libcst>=1.9', 'requests>=2.0'],
    });
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: addDependency: dev', (t) => {
    const result = addDependency(text, {
        name: 'pytest',
        version: '8',
        dev: true,
    });
    
    const expected = build({
        dev: ['ruff>=0.6', 'pytest>=8'],
    });
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: addDependency: exists', (t) => {
    const result = addDependency(text, {
        name: 'libcst',
        version: '2',
    });
    
    t.equal(result, text);
    t.end();
});

test('pyproject: updateDependency', (t) => {
    const result = updateDependency(text, {
        name: 'libcst',
        version: '1.10',
    });
    
    t.equal(result, build({
        dependencies: ['libcst>=1.10'],
    }));
    t.end();
});

test('pyproject: updateDependency: exact', (t) => {
    const result = updateDependency(text, {
        name: 'ruff',
        version: '0.7',
        exact: true,
    });
    
    t.equal(result, build({
        dev: ['ruff==0.7'],
    }));
    t.end();
});

test('pyproject: updateDependency: absent', (t) => {
    const result = updateDependency(text, {
        name: 'requests',
        version: '2',
    });
    
    t.equal(result, text);
    t.end();
});

test('pyproject: removeDependency', (t) => {
    const result = removeDependency(text, 'ruff');
    
    t.equal(result, build({
        dev: [],
    }));
    t.end();
});

test('pyproject: removeDependency: absent', (t) => {
    const result = removeDependency(text, 'requests');
    
    t.equal(result, text);
    t.end();
});

test('pyproject: setVersion: minor: current is not valid', (t) => {
    const text = montag`
        [project]
        version = "1.0"
    ` + '\n';
    
    const [error] = tryCatch(setVersion, text, 'minor');
    
    t.equal(error.message, `Not valid version: '1.0'`);
    t.end();
});

test('pyproject: getName: no project', (t) => {
    const text = montag`
        [tool.ruff]
        line-length = 100
    ` + '\n';
    
    const result = getName(text);
    
    t.notOk(result);
    t.end();
});

test('pyproject: getScripts: sequence, shell, script', (t) => {
    const text = montag`
        [tool.poe.tasks.all]
        sequence = ["lint", "test"]
        
        [tool.poe.tasks.fix]
        shell = "ruff check --fix . && ruff format ."
        
        [tool.poe.tasks.build]
        script = "scripts.build:main"
    ` + '\n';
    
    const result = getScripts(text);
    
    const expected = {
        all: 'lint && test',
        fix: 'ruff check --fix . && ruff format .',
        build: 'scripts.build:main',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getDependencies: include-group', (t) => {
    const text = montag`
        [dependency-groups]
        test = ["pytest>=8"]
        dev = [{include-group = "test"}, "ruff>=0.6"]
    ` + '\n';
    
    const result = getDependencies(text);
    
    const expected = [{
        name: 'pytest',
        requirement: 'pytest>=8',
        group: 'test',
    }, {
        name: 'ruff',
        requirement: 'ruff>=0.6',
        group: 'dev',
    }];
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: addDependency: not valid toml', (t) => {
    const [error] = tryCatch(addDependency, notValid, {
        name: 'requests',
    });
    
    t.equal(error.message, message);
    t.end();
});

test('pyproject: updateDependency: not valid toml', (t) => {
    const [error] = tryCatch(updateDependency, notValid, {
        name: 'requests',
        version: '2',
    });
    
    t.equal(error.message, message);
    t.end();
});

test('pyproject: removeDependency: not valid toml', (t) => {
    const [error] = tryCatch(removeDependency, notValid, 'requests');
    
    t.equal(error.message, message);
    t.end();
});

test('pyproject: getRequiresPython', (t) => {
    const text = montag`
        [project]
        requires-python = ">=3.11"
    ` + '\n';
    
    const result = getRequiresPython(text);
    const expected = '>=3.11';
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: getRequiresPython: absent', (t) => {
    const result = getRequiresPython(dynamic);
    
    t.notOk(result);
    t.end();
});

test('pyproject: getScripts: run: sequence', (t) => {
    const text = montag`
        [tool.poe.tasks]
        lint = "ruff check ."
        test = "pytest"
        
        [tool.poe.tasks.check]
        sequence = ["lint", "test"]
    ` + '\n';
    
    const result = getScripts(text, {
        run: (name) => `redrun ${name}`,
    });
    
    const expected = {
        lint: 'ruff check .',
        test: 'pytest',
        check: 'redrun lint && redrun test',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: getScripts: run: array', (t) => {
    const text = montag`
        [tool.poe.tasks]
        lint = "ruff check ."
        check = ["lint", "lint"]
    ` + '\n';
    
    const result = getScripts(text, {
        run: (name) => `redrun ${name}`,
    });
    
    t.equal(result.check, 'redrun lint && redrun lint');
    t.end();
});

test('pyproject: getScripts: run: ref with args', (t) => {
    const text = montag`
        [tool.poe.tasks]
        release = "python release.py"
        
        [tool.poe.tasks.patch]
        sequence = [{ref = "release patch"}]
    ` + '\n';
    
    const result = getScripts(text, {
        run: (name, args) => `redrun ${name} -- ${args}`,
    });
    
    t.equal(result.patch, 'redrun release -- patch');
    t.end();
});

test('pyproject: getScripts: run: ref without args', (t) => {
    const text = montag`
        [tool.poe.tasks]
        release = "python release.py"
        
        [tool.poe.tasks.patch]
        sequence = [{ref = "release"}]
    ` + '\n';
    
    const result = getScripts(text, {
        run: (name, args) => `redrun ${name}${args}`,
    });
    
    t.equal(result.patch, 'redrun release');
    t.end();
});

test('pyproject: getScripts: run: cmd is not changed', (t) => {
    const text = montag`
        [tool.poe.tasks.test]
        cmd = "pytest"
    ` + '\n';
    
    const result = getScripts(text, {
        run: (name) => `redrun ${name}`,
    });
    
    t.equal(result.test, 'pytest');
    t.end();
});

test('pyproject: getScripts: run: sequence with cmd', (t) => {
    const text = montag`
        [tool.poe.tasks.all]
        sequence = [{cmd = "ruff check ."}, "test"]
    ` + '\n';
    
    const result = getScripts(text, {
        run: (name) => `redrun ${name}`,
    });
    
    t.equal(result.all, 'ruff check . && redrun test');
    t.end();
});
