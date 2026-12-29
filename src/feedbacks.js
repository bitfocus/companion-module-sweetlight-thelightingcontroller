import { combineRgb } from '@companion-module/base'
import { buttonOption, faderOption, numberOption, positionOption } from './choices.js'
import { BEAT_ICONS, TIMELINE_ICONS } from './icons.js'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)
const GREY = combineRgb(80, 80, 80)
export const MATCHED_STYLE = { color: WHITE, bgcolor: combineRgb(0, 128, 0) }
export const OFFLINE_STYLE = { text: 'Offline', size: 18, alignment: 'center:center', color: GREY, bgcolor: BLACK }

const ORIGINAL_TEXT = '$(text)'

const colour = (id, label, defaultValue) => ({ type: 'colorpicker', id, label, default: defaultValue })

const missingOptions = (what) => [
	{
		type: 'textinput',
		id: 'disabledText',
		label: 'Disabled Text',
		description: `Shown when the ${what} is not found. Use ${ORIGINAL_TEXT} to keep the text of the button.`,
		default: 'Disabled',
	},
	colour('disabledfg', 'Disabled Foreground color', GREY),
	colour('disabledbg', 'Disabled Background color', BLACK),
]

function missingStyle({ disabledText = 'Disabled', disabledfg = GREY, disabledbg = BLACK }) {
	const style = { color: disabledfg, bgcolor: disabledbg }
	// The original text isn't available here, so it can only be kept as a whole
	if (disabledText.includes(ORIGINAL_TEXT)) return style
	return { ...style, text: disabledText, size: 18, alignment: 'center:center' }
}

/** Calls mix for the red, green and blue part of two colours */
const mixColours = (a, b, mix) =>
	[16, 8, 0].reduce((sum, shift) => sum | (Math.round(mix((a >> shift) & 0xff, (b >> shift) & 0xff)) << shift), 0)

const fadeColour = (a, b, amount) => mixColours(a, b, (from, to) => from + amount * (to - from))

function buttonStyle(button, { alpha }) {
	if (!button.pressed) return { color: BLACK, bgcolor: button.colour }
	return { color: WHITE, bgcolor: mixColours(button.colour, 0, (value) => (value * alpha) / 255) }
}

function fadeStyle(value, options) {
	const { startValue, endValue } = options
	const amount = startValue === endValue ? 1 : Math.min(1, Math.max(0, (value - startValue) / (endValue - startValue)))
	return {
		color: fadeColour(options.startfg, options.endfg, amount),
		bgcolor: fadeColour(options.startbg, options.endbg, amount),
	}
}

export function getFeedbacks(instance) {
	const { buttons, faders } = instance.controller
	const STYLE_PROPERTIES = ['text', 'size', 'alignment', 'color', 'bgcolor']

	const whenReady = (affectedProperties, name, description, options, getStyle) => ({
		type: 'advanced',
		name,
		description,
		affectedProperties,
		options,
		callback: (feedback) => (instance.controller?.isReady ? getStyle(instance.controller, feedback.options) : {}),
	})
	const alpha = numberOption(
		'alpha',
		'Pressed brightness',
		128,
		0,
		255,
		'Brightness of the background while pressed, from 0 (black) to 255 (unchanged)',
	)

	return {
		bpm: whenReady(['png64'], 'BPM Tap button', 'Shows an icon with the current beat', [], (controller) => ({
			png64: BEAT_ICONS[controller.tempo.beat],
		})),
		buttonColor: whenReady(
			STYLE_PROPERTIES,
			'Synchronise button colors, by name',
			'Shows the color and state of a button in the lighting software',
			[buttonOption(buttons), alpha, ...missingOptions('button')],
			(controller, options) => {
				const button = controller.getButton(options.name)
				return button ? buttonStyle(button, options) : missingStyle(options)
			},
		),
		buttonColorPosition: whenReady(
			STYLE_PROPERTIES,
			'Synchronise button colors, by position',
			'Shows the color and state of the button at a position in the lighting software',
			[positionOption(buttons), alpha, ...missingOptions('button')],
			(controller, options) => {
				const button = controller.getButtonAt(options.position)
				return button ? buttonStyle(button, options) : missingStyle(options)
			},
		),
		faderColor: {
			type: 'boolean',
			name: 'Match fader value',
			description: 'Active when the value of a fader is close to a specific value',
			defaultStyle: MATCHED_STYLE,
			options: [
				faderOption(faders),
				numberOption('value', 'Value (-100 to 100) to match', 0, -100, 100),
				numberOption('tolerance', 'Tolerance (0 to 100)', 10, 0, 100, 'Largest difference that still matches'),
			],
			callback: ({ options }) => {
				const fader = instance.controller?.isReady && instance.controller.getFader(options.index)
				return !!fader && Math.abs(fader.value - options.value) <= options.tolerance
			},
		},
		faderFadeColor: whenReady(
			STYLE_PROPERTIES,
			'Fade with fader value',
			'Changes the colors of the button gradually with the value of a fader',
			[
				faderOption(faders),
				numberOption('startValue', 'Start value (-100 to 100)', 0, -100, 100),
				numberOption('endValue', 'End value (-100 to 100)', -100, -100, 100),
				colour('startfg', 'Start Foreground color', WHITE),
				colour('startbg', 'Start Background color', combineRgb(0, 200, 0)),
				colour('endfg', 'End Foreground color', WHITE),
				colour('endbg', 'End Background color', BLACK),
				...missingOptions('fader'),
			],
			(controller, options) => {
				const fader = controller.getFader(options.index)
				return fader ? fadeStyle(fader.value, options) : missingStyle(options)
			},
		),
		timelinePlayPause: whenReady(
			['png64'],
			'Timeline play/pause',
			'Shows a pause icon while the timeline plays, and a play icon otherwise',
			[],
			(controller) => ({
				png64: controller.state.timeline === 'PLAYING' ? TIMELINE_ICONS.pause : TIMELINE_ICONS.play,
			}),
		),
		status: {
			type: 'boolean',
			name: 'Offline',
			description: 'Active when the lighting software is not connected',
			defaultStyle: OFFLINE_STYLE,
			options: [],
			callback: () => !instance.controller?.isReady,
		},
	}
}
