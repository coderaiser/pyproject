import {test} from 'supertape';
import {tryCatch} from 'try-catch';
import {get} from './get.js';

const text = `[project]
name = "splin"
dependencies = ["libcst>=1.9"]

[project.urls]
Repository = "https://github.com/coderaiser/splin"

[tool.poe.tasks."fix:lint"]
sequence = ["a", "b"]
`;

test('pyproject: get: string', (t) => {
    const result = get(text, ['project', 'name']);
    
    t.equal(result, 'splin');
    t.end();
});

test('pyproject: get: array', (t) => {
    const result = get(text, ['project', 'dependencies']);
    const expected = ['libcst>=1.9'];
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: get: table', (t) => {
    const result = get(text, ['project', 'urls']);
    const expected = {
        Repository: 'https://github.com/coderaiser/splin',
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: get: key with colon', (t) => {
    const result = get(text, [
        'tool',
        'poe',
        'tasks',
        'fix:lint',
    ]);
    
    const expected = {
        sequence: ['a', 'b'],
    };
    
    t.deepEqual(result, expected);
    t.end();
});

test('pyproject: get: not found', (t) => {
    const result = get(text, ['project', 'version']);
    
    t.notOk(result);
    t.end();
});

test('pyproject: get: not valid', (t) => {
    const [error] = tryCatch(get, '[project', ['project', 'name']);
    
    t.equal(error.message, 'Not valid pyproject.toml (1:9): Expected table closing "]", found end of file');
    t.end();
});
