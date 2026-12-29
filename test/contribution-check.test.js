'use strict';

// Runs the Python tests of the pull request check (.github/scripts) as part of `npm test`.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');

test('the pull request check and the approve script pass their tests', () => {
	const run = spawnSync('python3', [join(__dirname, 'test_contribution_check.py')], {
		encoding: 'utf8',
		env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
	});
	assert.equal(run.status, 0, run.error ? String(run.error) : run.stderr);
	assert.match(run.stderr, /Ran [1-9][0-9]+ tests/);
});
