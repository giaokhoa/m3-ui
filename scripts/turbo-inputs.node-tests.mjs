import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const turbo = join(repoRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'turbo.cmd' : 'turbo');

async function write(root, file, content) {
  const target = join(root, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
}

async function createWorkspace(t) {
  const root = await mkdtemp(join(tmpdir(), 'm3-ui-turbo-inputs-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = [
    'package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', 'turbo.json', '.gitignore', 'tsconfig.base.json',
    'packages/tokens/package.json', 'packages/tokens/turbo.json',
    'packages/ui/package.json', 'packages/ui/turbo.json',
    'apps/docs/package.json', 'apps/docs/turbo.json',
    'apps/storybook/package.json', 'apps/storybook/turbo.json',
  ];
  for (const file of files) {
    await mkdir(dirname(join(root, file)), { recursive: true });
    try {
      await copyFile(join(repoRoot, file), join(root, file));
    } catch (error) {
      // UI has no local task configuration before the regression is fixed.
      if (file !== 'packages/ui/turbo.json' || error.code !== 'ENOENT') throw error;
    }
  }
  const inputs = {
    'packages/tokens/tokens/core/fixture.json': '{"value":1}',
    'packages/ui/src/components/Button/Button.tsx': 'export const Button = 1;\n',
    'apps/storybook/stories/Button.stories.tsx': 'export const Default = {};\n',
    'apps/storybook/visual/button.visual.spec.ts': 'export const evidence = true;\n',
    'apps/storybook/.storybook/preview.tsx': 'export default {};\n',
    'apps/docs/content/docs/components/time-picker.mdx': '# Time picker\n',
    '.github/workflows/ci.yml': 'name: CI\n',
  };
  for (const [file, content] of Object.entries(inputs)) await write(root, file, content);
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  execFileSync('git', ['add', '--all'], { cwd: root });
  return root;
}

function taskGraph(root) {
  const output = execFileSync(turbo, ['run', 'test', '--dry=json'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, TURBO_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Map(JSON.parse(output).tasks.map((task) => [task.taskId, task]));
}

test('UI source changes invalidate token contracts without rebuilding immutable tokens', async (t) => {
  const root = await createWorkspace(t);
  const before = taskGraph(root);
  await write(root, 'packages/ui/src/components/Button/Button.tsx', 'export const Button = 2;\n');
  const after = taskGraph(root);
  assert.notEqual(after.get('@m3-ui/tokens#test').hash, before.get('@m3-ui/tokens#test').hash);
  assert.equal(after.get('@m3-ui/tokens#build').hash, before.get('@m3-ui/tokens#build').hash);
});

test('Storybook evidence changes invalidate every cross-package contract consumer', async (t) => {
  const root = await createWorkspace(t);
  const before = taskGraph(root);
  await write(root, 'apps/storybook/visual/button.visual.spec.ts', 'export const evidence = false;\n');
  const after = taskGraph(root);
  for (const task of ['@m3-ui/tokens#test', '@m3-ui/ui#test', '@m3-ui/docs#test']) {
    assert.notEqual(after.get(task).hash, before.get(task).hash, task + ' must observe Storybook evidence');
  }
});

test('workflow, documentation evidence and forbidden-layer additions invalidate token contracts', async (t) => {
  const root = await createWorkspace(t);
  let before = taskGraph(root).get('@m3-ui/tokens#test').hash;
  for (const [file, content] of [
    ['.github/workflows/ci.yml', 'name: Changed CI\n'],
    ['apps/docs/content/docs/components/time-picker.mdx', '# Changed time picker\n'],
    ['scripts/compose-sync/index.mjs', 'export const legacy = true;\n'],
  ]) {
    await write(root, file, content);
    const after = taskGraph(root).get('@m3-ui/tokens#test').hash;
    assert.notEqual(after, before, file + ' must participate in the contract hash');
    before = after;
  }
});

test('generated Storybook artifacts do not become cross-package test inputs', async (t) => {
  const root = await createWorkspace(t);
  const before = taskGraph(root);
  await write(root, 'apps/storybook/dist/assets/generated.js', 'export const generated = true;\n');
  await write(root, 'apps/storybook/test-results/report.txt', 'transient browser output\n');
  const after = taskGraph(root);
  for (const task of ['@m3-ui/tokens#test', '@m3-ui/ui#test', '@m3-ui/docs#test']) {
    assert.equal(after.get(task).hash, before.get(task).hash, task + ' must ignore generated artifacts');
  }
});


test('shared TypeScript configuration invalidates builds and API contract consumers', async (t) => {
  const root = await createWorkspace(t);
  const before = taskGraph(root);
  await write(root, 'tsconfig.base.json', '{"compilerOptions":{"strict":false}}\n');
  const after = taskGraph(root);
  for (const task of ['@m3-ui/ui#build', '@m3-ui/ui#test', '@m3-ui/docs#generate', '@m3-ui/docs#test']) {
    assert.ok(before.has(task), `${task} is present in the real graph`);
    assert.notEqual(after.get(task).hash, before.get(task).hash, `${task} must observe the root tsconfig`);
  }
});
