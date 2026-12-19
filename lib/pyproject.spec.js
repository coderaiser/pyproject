import {test} from 'supertape';
import {montag} from 'montag';
import {tryToCatch} from 'try-to-catch';
import {
    getName,
    getVersion,
    getRepository,
    getTool,
    getScripts,
    getDependencies,
    setVersion,
    addDependency,
    updateDependency,
    removeDependency,
} from './pyproject.js';

const text = montag`
    [project]
    name = "splin"
    version = "0.5.4"
    dependencies = [
        "libcst>=1.9",
    ]
    
    [project.urls]
    Repository = "https://github.com/coderaiser/splin"
    
    [dependency-groups]
    dev = [
        "ruff>=0.6",
    ]
    
    [tool.wisdom]
    release = true
    
    [tool.poe.tasks]
    test = "pytest"
    lint = {cmd = "ruff check ."}
    check = ["lint", "test"]
    release = ["check", {ref = "lint --fix"}]
` + '\n';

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

test('pyproject: read: not valid toml', async (t) => {
    const [error] = await tryToCatch(() => getName('[project'));
    
    t.ok(error);
    t.end();
});

test('pyproject: setVersion', async (t) => {
    const result = await setVersion(text, '0.5.5');
    
    t.equal(result, text.replace('0.5.4', '0.5.5'));
    t.end();
});

test('pyproject: setVersion: v prefix', async (t) => {
    const result = await setVersion(text, 'v0.5.5');
    
    t.equal(result, text.replace('0.5.4', '0.5.5'));
    t.end();
});

test('pyproject: setVersion: minor', async (t) => {
    const result = await setVersion(text, 'minor');
    
    t.equal(result, text.replace('0.5.4', '0.6.0'));
    t.end();
});

test('pyproject: setVersion: major', async (t) => {
    const result = await setVersion(text, 'major');
    
    t.equal(result, text.replace('0.5.4', '1.0.0'));
    t.end();
});

test('pyproject: setVersion: patch', async (t) => {
    const result = await setVersion(text, 'patch');
    
    t.equal(result, text.replace('0.5.4', '0.5.5'));
    t.end();
});

test('pyproject: setVersion: not valid version', async (t) => {
    const [error] = await tryToCatch(setVersion, text, 'hello');
    
    t.equal(error.message, `Not valid version: 'hello'`);
    t.end();
});

test('pyproject: setVersion: dynamic', async (t) => {
    const [error] = await tryToCatch(setVersion, dynamic, '1.0.0');
    
    t.equal(error.message, `'project.version' not found`);
    t.end();
});

test('pyproject: setVersion: same', async (t) => {
    const result = await setVersion(text, '0.5.4');
    
    t.equal(result, text);
    t.end();
});

test('pyproject: setVersion: not valid toml', async (t) => {
    const [error] = await tryToCatch(setVersion, '[project', '1.0.0');
    
    t.ok(error);
    t.end();
});

test('pyproject: addDependency', async (t) => {
    const result = await addDependency(text, {
        name: 'requests',
        version: '2.0',
    });
    
    const expected = text.replace('    "libcst>=1.9",\n', '    "libcst>=1.9",\n    "requests>=2.0",\n');
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: addDependency: dev', async (t) => {
    const result = await addDependency(text, {
        name: 'pytest',
        version: '8',
        dev: true,
    });
    
    const expected = text.replace('    "ruff>=0.6",\n', '    "ruff>=0.6",\n    "pytest>=8",\n');
    
    t.equal(result, expected);
    t.end();
});

test('pyproject: addDependency: exists', async (t) => {
    const result = await addDependency(text, {
        name: 'libcst',
        version: '2',
    });
    
    t.equal(result, text);
    t.end();
});

test('pyproject: updateDependency', async (t) => {
    const result = await updateDependency(text, {
        name: 'libcst',
        version: '1.10',
    });
    
    t.equal(result, text.replace('libcst>=1.9', 'libcst>=1.10'));
    t.end();
});

test('pyproject: updateDependency: exact', async (t) => {
    const result = await updateDependency(text, {
        name: 'ruff',
        version: '0.7',
        exact: true,
    });
    
    t.equal(result, text.replace('ruff>=0.6', 'ruff==0.7'));
    t.end();
});

test('pyproject: updateDependency: absent', async (t) => {
    const result = await updateDependency(text, {
        name: 'requests',
        version: '2',
    });
    
    t.equal(result, text);
    t.end();
});

test('pyproject: removeDependency', async (t) => {
    const result = await removeDependency(text, 'ruff');
    
    t.equal(result, text.replace('    "ruff>=0.6",\n', ''));
    t.end();
});

test('pyproject: removeDependency: absent', async (t) => {
    const result = await removeDependency(text, 'requests');
    
    t.equal(result, text);
    t.end();
});

test('pyproject: setVersion: minor: current is not valid', async (t) => {
    const text = montag`
        [project]
        version = "1.0"
    ` + '\n';
    
    const [error] = await tryToCatch(setVersion, text, 'minor');
    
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
