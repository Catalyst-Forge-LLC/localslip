/**
 * LocalSlip plugin for LocalHelm.
 * LocalHelm hosts the LocalSlip Ports tab; this file calls the sibling board and plan/apply.
 */
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const win = process.platform === 'win32';
const ACTIONS = new Set([
	'start',
	'stop',
	'park',
	'unpark',
	'recipe',
	'recipe-all',
	'quiet',
	'family-start',
	'family-stop',
	'claim',
]);

/** A detached recipe that inherited the pipe would hold it open after the bridge exits. */
const PIPE_GRACE_MS = 2000;

/** Async so LocalHelm's server keeps answering other requests while the bridge runs. */
function bridge(args = []) {
	return new Promise((resolve, reject) => {
		const child = spawn(
			win ? 'pnpm.cmd' : 'pnpm',
			['exec', 'tsx', 'scripts/localhelm-bridge.ts', ...args],
			{ cwd: root, windowsHide: true, shell: win },
		);
		let stdout = '';
		let stderr = '';
		let settled = false;
		let grace;
		child.stdout.setEncoding('utf8');
		child.stderr.setEncoding('utf8');
		child.stdout.on('data', (chunk) => {
			stdout += chunk;
		});
		child.stderr.on('data', (chunk) => {
			stderr += chunk;
		});
		const finish = (status) => {
			if (settled) return;
			settled = true;
			clearTimeout(grace);
			const text = stdout.trim();
			const errText = stderr.trim();
			if (!text) {
				reject(new Error(errText || `localslip bridge failed (exit ${status})`));
				return;
			}
			try {
				resolve(JSON.parse(text));
			} catch {
				reject(new Error(errText || `localslip bridge returned non-JSON:\n${text.slice(0, 400)}`));
			}
		};
		child.on('error', (err) => {
			if (settled) return;
			settled = true;
			clearTimeout(grace);
			reject(err);
		});
		child.on('exit', (status) => {
			grace = setTimeout(() => finish(status), PIPE_GRACE_MS);
		});
		child.on('close', (status) => finish(status));
	});
}

const plugin = {
	id: 'localslip',
	label: 'LocalSlip Ports',
	async board() {
		const boards = await bridge();
		if (!Array.isArray(boards)) throw new Error('localslip bridge did not return boards');
		return boards;
	},
	async plan(action, ids) {
		if (!ACTIONS.has(action)) {
			throw new Error(`localslip plugin does not plan ${action}`);
		}
		const args = ['plan', '--action', action];
		if (ids.length) args.push('--names', ids.join(','));
		return bridge(args);
	},
	async apply(action, ids) {
		if (!ACTIONS.has(action)) {
			throw new Error(`localslip plugin does not apply ${action}`);
		}
		const args = ['apply', '--action', action];
		if (ids.length) args.push('--names', ids.join(','));
		return bridge(args);
	},
};

export default plugin;
