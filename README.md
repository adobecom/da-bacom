# Adobe for Business
The Franklin based project for business.adobe.com. Based off of milo-college.

## Contributing
Please carefully review the [contributing doc](/CONTRIBUTING.md) *before* beginning development. Understanding the requirements will help facilitate a smooth contribution process.

## Developing
1. Install the [Helix CLI](https://github.com/adobe/helix-cli): `sudo npm install -g @adobe/helix-cli`
2. Run `aem up` this repo's folder. (opens your browser at `http://localhost:3000`)
3. Open this repo's folder in your favorite editor and start coding.

### Husky Pre-Commit
1. After pulling the main branch, make sure to run `npm install` to get the husky pre-commit package.
2. Husky will run the linter and the test suite before your commit, and will not accept the commit if the either tool has errors or test failures.
3. To bypass this, add the `--no-verify` flag after your commit message:
```sh
git commit -m "First" --no-verify
```

## Testing Milo Changes on Bacom Pages
1. Run 'aem up' in this folder to ensure the bacom site is running locally.
2. Make changes in milo, and then from the milo folder, run `npm run libs`.
3. Milo will run at:
```
http://localhost:6456
```
4. On your `localhost:3000/` or the `main-<project>-<owner>` versions of your site, add the URL params: `?milolibs=local`
5. You should see milo changes occuring on bacom pages.
6. When needing to test on a bacom page while making a PR for milo, add the URL params: `?milolibs=<name-of-milo-branch>`to your test URLs.

## Using Milo's C2 Base Styles
Add a `milo-c2-styles` row with the exact value `true` to the page's Metadata block to use the current Milo C2 base stylesheet before Bacom's site stylesheet. This skips the local `/styles/styles-c2.css` copy. The flag only changes CSS: it does not require or set `foundation: c2`, change block routing, or enable event-libs. With the flag absent or set to any other value, the existing styles and the `foundation`/`load-c2-styles` behavior stay unchanged.

## Loading Event Libraries Without an Event ID
To load `event-libs` on a page without an `event-id`, add a `with-event-libs` row with the exact value `true` to the page's Metadata block. This registers the library's C2 blocks on pages with `foundation: c2` and its classic blocks elsewhere. On opted-in pages, event-libs can take precedence over a same-named Bacom block. The opt-in does not run event-page decoration or delayed actions.

Without this opt-in, pages without an event ID do not load the library. Pages with an event ID keep their existing behavior. The `?eventlibs=` parameter selects a build on supported preview and local hosts; it does not opt a page in.

## Creating New Blocks
When creating new blocks, first vet any requirements/author-experience in milo-community. There may be a way to acheive your goals with what currently exists in milo.

## Testing
```sh
npm run test
```
or:
```sh
npm run test:watch
```
This will give you several options to debug tests. Note: coverage may not be accurate.

## Linting
To run the linter run:
```sh
npm run lint
```
To lint just js or css files, run
```sh
npm run lint:css
```
or:
```sh
npm run lint:js
```
If you need to lint just one file, you can run:
```sh
npx eslint file1.js
```

## Logging
When logging do not use `console` but instead use `window.lana.log`, these logs will then be visible in Splunk.
Use tags to help filter logs. Tags should provide context like module/block names and must **not** be used for severity.

Severity (use the `severity` option):
```
critical = outage-level or security impact
error = failures that block expected behavior
warning = misconfigurations or recoverable issues
info = general operational details (default when omitted)
debug = verbose troubleshooting details
```
Work with OPS to generate automatic tickets / CSOs, for example if an error causes the page or block not to render.

Example logging (include a block/module tag for source clarity):
```js
window.lana.log('message', { severity: 'warning', tags: 'block-name' });
```

More info: https://wiki.corp.adobe.com/display/WCMSOps/Best+Practices
