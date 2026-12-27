import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { buildCard, ensureBridgeFiles, parseReply } from '../src/index.js';

test('parseReply extracts output and exitCode', () => {
	assert.deepEqual(parseReply('uid=0(root)\n__RC__0\n'), {
		output: 'uid=0(root)\n',
		exitCode: 0,
	});
	assert.deepEqual(parseReply('err\n__RC__127'), {
		output: 'err\n',
		exitCode: 127,
	});
	assert.throws(() => parseReply('AUTH_FAIL\n'), /root 桥没有回执/);
});

test('ensureBridgeFiles creates token and port when missing', () => {
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-root-bridge-'));
	try {
		const first = ensureBridgeFiles(tmp);
		assert.equal(first.port, 47913);
		assert.equal(first.token.length, 48);
		const second = ensureBridgeFiles(tmp);
		assert.equal(second.token, first.token);
	} finally {
		fs.rmSync(tmp, { recursive: true, force: true });
	}
});

test('buildCard produces bounded dsh-go/view metadata', () => {
	const meta = buildCard({ command: 'id' }, { output: 'uid=0(root)\n', exitCode: 0 });
	assert.ok(meta['dsh-go/view']);
	assert.equal(meta['dsh-go/view'].type, 'stack');
	const big = 'line\n'.repeat(500);
	const bigMeta = buildCard({ command: 'cat big' }, { output: big, exitCode: 0 });
	assert.ok(Buffer.byteLength(JSON.stringify(bigMeta), 'utf8') <= 8192);
});
