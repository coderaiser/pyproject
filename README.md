# Pyproject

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
    getTool,
    getScripts,
    getDependencies,
} from 'pyproject';

getName(text);

// 'splin'
getVersion(text);

// '0.5.4', `undefined` when version is dynamic
getRepository(text);

// 'https://github.com/coderaiser/splin' (`project.urls.Repository`)
getTool(text, 'wisdom');

// {release: true} (`tool.wisdom`), `{}` when absent
getScripts(text);

// {test: 'pytest', check: 'lint && test'} (`tool.poe.tasks`)
getDependencies(text);
// [{name: 'libcst', requirement: 'libcst>=1.9'},
//  {name: 'ruff', requirement: 'ruff>=0.6', group: 'dev'}]
```

### Write

```js
import {
    setVersion,
    addDependency,
    updateDependency,
    removeDependency,
} from 'pyproject';

setVersion(text, '1.0.0');
setVersion(text, 'minor');

// major | minor | patch
addDependency(text, {
    name: 'requests',
    version: '2.0',
    exact: false, // `==` instead of `>=`
    dev: false, // `dependency-groups.dev`
    group: '', // `dependency-groups.<group>`
});

updateDependency(text, {
    name: 'libcst',
    version: '1.10',
});

removeDependency(text, 'libcst');
```

| Function                                            | Who uses it        | Does when nothing to do                    |
|-----------------------------------------------------|--------------------|--------------------------------------------|
| `setVersion`                                        | version-io, wisdom | throws when `project.version` is not found |
| `addDependency`                                     | nupdate `--add`    | same text when dependency exists           |
| `updateDependency`                                  | nupdate            | same text when dependency is absent        |
| `removeDependency`                                  | nupdate `--remove` | same text when dependency is absent        |
| `getScripts`                                        | redrun             | `{}`                                       |
| `getName`, `getVersion`, `getRepository`, `getTool` | wisdom             | `undefined` or `{}`                        |

## License

MIT
