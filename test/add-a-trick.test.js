// Follows "Add your own trick" in the README to the letter, in a copy of the project. It has to end green.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const { FOLLOWING_THE_README: isInsideTheCopy, NODE_TEST_CONTEXT: _, ...environment } = process.env;

// The last step runs all tests, this one too. It must not start over in the copy.
test('Add your own trick: the steps in the README end green', { skip: Boolean(isInsideTheCopy) }, () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const [, steps] = readme.match(/## Add your own trick\n([\s\S]*?)\n## /);
  const [, original, copy] = steps.match(/Copy \[`(.+?)`\].*?to\s+`(.+?)`/s);
  const [, id] = steps.match(/set\s+`(id: '.+?')`/);
  const commands = [...steps.matchAll(/^\d\. Run `(.+?)`/gm)].map((match) => match[1]);
  assert.equal(commands.length, 2);

  const project = mkdtempSync(join(tmpdir(), 'coins-readme-'));
  try {
    cpSync(ROOT, project, { recursive: true, filter: (path) => !path.endsWith('.git') });
    copyFileSync(join(project, original), join(project, copy));
    const source = readFileSync(join(project, copy), 'utf8');
    writeFileSync(join(project, copy), source.replace(/id: '.+?'/, id));

    for (const command of commands) {
      const env = { ...environment, FOLLOWING_THE_README: 'yes' };
      const options = { cwd: project, shell: true, encoding: 'utf8', env };
      const { status, stdout, stderr } = spawnSync(command, options);
      assert.equal(status, 0, `${command}\n${stdout.slice(-2000)}${stderr}`);
    }
    assert.ok(readFileSync(join(project, 'index.html'), 'utf8').includes(id), 'the trick is on the page');
  } finally {
    rmSync(project, { recursive: true });
  }
});
