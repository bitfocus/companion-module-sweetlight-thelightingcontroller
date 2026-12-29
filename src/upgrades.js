import { DEFAULTS } from './config.js'
import { MATCHED_STYLE, OFFLINE_STYLE } from './feedbacks.js'

const NUMBER_OPTIONS = ['bpm', 'value', 'time', 'alpha', 'tolerance', 'startValue', 'endValue']

/** Numbers were saved as text. An empty fade time meant no fade. */
function convertNumbers(options) {
	let changed = false
	for (const id of NUMBER_OPTIONS) {
		const option = options[id]
		if (typeof option?.value !== 'string' || option.isExpression || Number.isNaN(Number(option.value))) continue
		option.value = Number(option.value)
		changed = true
	}
	return changed
}

// Colour feedbacks became boolean, so their colours move from the options to the style
const STYLE_OPTIONS = {
	status: { offlineText: 'text', offlinefg: 'color', offlinebg: 'bgcolor' },
	faderColor: { matchedfg: 'color', matchedbg: 'bgcolor', disabledText: null, disabledfg: null, disabledbg: null },
}
const DEFAULT_STYLES = { status: OFFLINE_STYLE, faderColor: MATCHED_STYLE }

function moveStyle(feedback) {
	const moves = STYLE_OPTIONS[feedback.feedbackId]
	if (!moves) return false
	const style = { ...DEFAULT_STYLES[feedback.feedbackId], ...feedback.style }
	for (const [id, property] of Object.entries(moves)) {
		const value = feedback.options[id]?.value
		if (property && value !== undefined) style[property] = value
		delete feedback.options[id]
	}
	// The placeholder meant the original text, which stays when the style has no text
	if (String(style.text).includes('$(text)')) delete style.text
	feedback.style = style
	return true
}

function upgradeConfig(config, secrets) {
	if (!config) return {}
	const updatedConfig = { ...config, sendTempo: config.sendTempo ?? true }
	for (const id of ['port', 'refreshInterval', 'bpm']) {
		if (typeof config[id] === 'string') updatedConfig[id] = Number(config[id])
	}
	updatedConfig.port ||= DEFAULTS.port
	updatedConfig.bpm ||= DEFAULTS.bpm
	if (config.password === undefined) return { updatedConfig }
	delete updatedConfig.password
	return { updatedConfig, updatedSecrets: { ...secrets, password: secrets?.password || config.password } }
}

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0
	(_context, { config, secrets, actions, feedbacks }) => ({
		updatedConfig: null,
		updatedSecrets: null,
		...upgradeConfig(config, secrets),
		updatedActions: actions.filter((action) => {
			// The ready-made buttons used an id that didn't match the action
			const renamed = action.actionId === 'audioBPM'
			if (renamed) action.actionId = 'audiobpm'
			return convertNumbers(action.options) || renamed
		}),
		updatedFeedbacks: feedbacks.filter((feedback) =>
			[convertNumbers(feedback.options), moveStyle(feedback)].includes(true),
		),
	}),
]
