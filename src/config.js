import { MAX_BPM, MIN_BPM } from './tempo.js'

export const DEFAULTS = { host: '127.0.0.1', port: 7348, refreshInterval: 10_000, bpm: 120 }

export function getConfigFields() {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of the lighting software',
			width: 8,
			default: DEFAULTS.host,
			minLength: 1,
		},
		{
			type: 'number',
			id: 'port',
			label: 'Port',
			width: 4,
			default: DEFAULTS.port,
			min: 1,
			max: 65535,
		},
		{
			type: 'secret-text',
			id: 'password',
			label: 'Password',
			description: 'From Live Settings > External control in the software',
			width: 6,
			default: '',
		},
		{
			type: 'number',
			id: 'refreshInterval',
			label: 'Update interval in milliseconds',
			description: 'How often to read all buttons and faders. Use 0 to only read them when they change.',
			width: 6,
			default: DEFAULTS.refreshInterval,
			min: 0,
			max: 9_999_999,
		},
		{
			type: 'number',
			id: 'bpm',
			label: 'Initial BPM',
			description: "The software doesn't report its own tempo",
			width: 6,
			default: DEFAULTS.bpm,
			min: MIN_BPM,
			max: MAX_BPM,
		},
		{
			type: 'checkbox',
			id: 'sendTempo',
			label: 'Send the tempo when the software asks for it',
			description: 'Turn this off if another application sets the tempo',
			width: 6,
			default: true,
		},
	]
}
