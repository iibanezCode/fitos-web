import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect, test} from 'vitest';
import packageJson from '../package.json';
import {nodeMajorSatisfies} from './node-guard';

const required = packageJson.engines.node;
const pinned = readFileSync(resolve(process.cwd(), '.nvmrc'), 'utf8').trim();

test('the_web_suite_is_stable_on_the_required_node_version', () => {
 expect(required).toBe(`>=${pinned}`);
 expect(nodeMajorSatisfies(required, process.versions.node)).toBe(true);
});

test('the_guard_rejects_a_node_major_below_the_required_one', () => {
 expect(nodeMajorSatisfies(required, '22.23.5')).toBe(false);
 expect(nodeMajorSatisfies(required, '24.0.0')).toBe(true);
 expect(nodeMajorSatisfies(required, '25.1.0')).toBe(true);
});
