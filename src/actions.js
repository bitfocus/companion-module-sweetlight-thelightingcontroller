import { buttonOption, faderOption, numberOption, positionOption } from './choices.js'
import { MAX_BPM, MIN_BPM } from './tempo.js'

export const MAX_FADE_TIME = 600_000

const mode = {
	type: 'dropdown',
	id: 'mode',
	label: 'Mode',
	default: 'toggle',
	choices: [
		{ id: 'toggle', label: 'Toggle' },
		{ id: 'press', label: 'Press' },
		{ id: 'release', label: 'Release' },
	],
}
const onOff = {
	type: 'dropdown',
	id: 'on',
	label: 'On/Off',
	default: 'true',
	choices: [
		{ id: 'false', label: 'Off' },
		{ id: 'true', label: 'On' },
	],
}

export function getActions(instance) {
	const { buttons, faders } = instance.controller

	const action = (name, options, callback) => ({
		name,
		options,
		callback: (event) => {
			if (instance.controller) callback(instance.controller, event.options)
		},
	})
	const controlButton = (controller, button, options, wanted) => {
		if (button) controller.controlButton(button, options.mode)
		else instance.log('warn', `Button ${wanted} was not found`)
	}

	return {
		bpm: action('Set BPM', [numberOption('bpm', 'BPM', 120, MIN_BPM, MAX_BPM)], (controller, o) =>
			controller.setBpm(o.bpm),
		),
		bpmTap: action('Tap BPM', [], (controller) => controller.tapBpm()),
		audiobpm: action('Set BPM from system audio', [onOff], (controller, o) => controller.setAudioBpm(o.on === 'true')),
		freeze: action('Freeze', [onOff], (controller, o) => controller.setFreeze(o.on === 'true')),
		cue: action(
			'Toggle Cue',
			[
				{
					type: 'textinput',
					id: 'name',
					label: 'Button name',
					description: 'Toggles the button with this name',
					default: '',
					useVariables: true,
				},
			],
			(controller, o) => controller.toggleCue(o.name),
		),
		button: action('Button press/release/toggle, by name', [buttonOption(buttons), mode], (controller, o) =>
			controlButton(controller, controller.getButton(o.name), o, o.name),
		),
		buttonPosition: action(
			'Button press/release/toggle, by position',
			[positionOption(buttons), mode],
			(controller, o) => controlButton(controller, controller.getButtonAt(o.position), o, o.position),
		),
		fader: action(
			'Set fader value',
			[
				faderOption(faders),
				numberOption('value', 'Value (-100 to 100)', 0, -100, 100),
				numberOption('time', 'Fade time in milliseconds', 2000, 0, MAX_FADE_TIME, 'Use 0 for no fade'),
			],
			(controller, o) => {
				const fader = controller.getFader(o.index)
				if (fader) controller.fadeTo(fader, o.value, o.time)
				else instance.log('warn', `Fader ${o.index} was not found`)
			},
		),
		sequentialGo: action('Sequential Go', [], (controller) => controller.controlSequence('GO')),
		sequentialPause: action('Sequential Pause', [], (controller) => controller.controlSequence('PAUSE')),
		sequentialStop: action('Sequential Stop', [], (controller) => controller.controlSequence('STOP')),
		timelinePlayfrom: action('Timeline Play from red marker', [], (controller) => controller.playTimelineFromMarker()),
		timelinePlayPause: action('Timeline Play/Pause', [], (controller) => controller.playPauseTimeline()),
		timelineStop: action('Timeline Stop', [], (controller) => controller.stopTimeline()),
		refresh: action('Refresh interface', [], (controller) => controller.refresh()),
		sendcustomcommand: action(
			'Send custom command',
			[
				{
					type: 'textinput',
					id: 'command',
					label: 'Command',
					description: 'As in the protocol document, without a line break',
					default: 'BUTTON_LIST',
					useVariables: true,
				},
			],
			(controller, o) => {
				if (o.command) controller.send(o.command)
			},
		),
	}
}
