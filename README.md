# Pyproject [![License][LicenseIMGURL]][LicenseURL] [![NPM version][NPMIMGURL]][NPMURL] [![Build Status][BuildStatusIMGURL]][BuildStatusURL] [![Coverage Status][CoverageIMGURL]][CoverageURL]

[NPMIMGURL]: https://img.shields.io/npm/v/pyproject.svg?style=flat
[BuildStatusURL]: https://github.com/coderaiser/pyproject/actions?query=workflow%3A%22Node+CI%22 "Build Status"
[BuildStatusIMGURL]: https://github.com/coderaiser/pyproject/workflows/Node%20CI/badge.svg
[LicenseIMGURL]: https://img.shields.io/badge/license-MIT-317BF9.svg?style=flat
[NPMURL]: https://npmjs.org/package/pyproject "npm"
[LicenseURL]: https://tldrlegal.com/license/mit-license "MIT License"
[CoverageURL]: https://coveralls.io/github/coderaiser/pyproject?branch=master
[CoverageIMGURL]: https://coveralls.io/repos/coderaiser/pyproject/badge.svg?branch=master&service=github

Read and change `pyproject.toml` with minimal diff: only the changed lines differ, comments and formatting stay.

Based on 🐊[**Putout**](https://github.com/coderaiser/putout): [`@putout/processor-toml`](https://github.com/coderaiser/putout/tree/master/packages/processor-toml) and [`@putout/plugin-pyproject`](https://github.com/coderaiser/putout/tree/master/packages/plugin-pyproject).

## Install

```
npm i pyproject
```

## API

Every function takes the **text** of `pyproject.toml`.

Everything is sync. Readers return a value. Writers return the **new text**: it is up to you where to save it.

A text that is not valid TOML throws: `Not valid pyproject.toml (1:9): Expected table closing "]", found end of file`.

### Read

```js
import {
    getName,
    getVersion,
    getRepository,
    getRequiresPython,
    getTool,
    getScripts,
    getDependencies,
} from 'pyproject';

getName(text);
// returns
'splin';

getVersion(text);
// returns
'0.5.4';
getRepository(text);
// returns
'https://github.com/coderaiser/splin';

getTool(text, 'wisdom');

// returns
({
    release: true,
});

getScripts(text);

// returns
({
    test: 'pytest',
    check: 'lint && test',
});

// task names inside `sequence`, `ref` and arrays go through `run`
getScripts(text, {
    run: (name, args) => `redrun ${name}`,
});

// returns
({
    test: 'pytest',
    check: 'redrun lint && redrun test',
});

getDependencies(text);
// returns
[{
    name: 'libcst',
    requirement: 'libcst>=1.9',
}, {
    name: 'ruff',
    requirement: 'ruff>=0.6',
    group: 'dev',
}];

getRequiresPython(text);
// returns
'>=3.11';
```

### Write

`setVersion` accepts a version, or `major`, `minor`, `patch`.

```js
import {
    setVersion,
    addDependency,
    updateDependency,
    removeDependency,
} from 'pyproject';

const withVersion = setVersion(text, '1.0.0');
const withMinor = setVersion(text, 'minor');

const withRequests = addDependency(text, {
    name: 'requests',
    version: '2.0',
    exact: false, // `==` instead of `>=`
    dev: false, // `dependency-groups.dev`
    group: '', // `dependency-groups.<group>`
});

const updated = updateDependency(text, {
    name: 'libcst',
    version: '1.10',
});

const removed = removeDependency(text, 'libcst');
```

| Function                                            | Who uses it        | Does when nothing to do                    |
|-----------------------------------------------------|--------------------|--------------------------------------------|
| `setVersion`                                        | version-io, wisdom | throws when `project.version` is not found |
| `addDependency`                                     | nupdate `--add`    | same text when dependency exists           |
| `updateDependency`                                  | nupdate            | same text when dependency is absent        |
| `removeDependency`                                  | nupdate `--remove` | same text when dependency is absent        |
| `getScripts`                                        | redrun             | `{}`                                       |
| `getName`, `getVersion`, `getRepository`, `getTool` | wisdom             | `undefined` or `{}`                        |
| `getRequiresPython`                                 | version-io `-e`    | `undefined`                                |

## License

MIT
