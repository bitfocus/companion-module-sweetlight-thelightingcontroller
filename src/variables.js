import { toVariableId } from './interfaceXml.js'

const onOff = (on) => (on ? 'ON' : 'OFF')

/** Name and value of every variable */
export function getVariables({ tempo, state, buttons, faders }) {
	const variables = {
		BPMMode: ['Whether in Auto (sends Beats) or Manual (tap beats) mode', tempo.isRunning ? 'Auto' : 'Manual'],
		BPM: ['Beats Per Minute', tempo.bpm],
		Beat: ['Current beat number (1-4)', tempo.beat],
		audioBPM: ['Whether audio BPM is on', onOff(state.audioBpm)],
		frozen: ['Whether DMX changes are frozen', onOff(state.frozen)],
		lastCue: ['The last cue sent', state.lastCue],
		timelineState: ['The timeline state (PLAYING, PAUSED, STOPPED)', state.timeline],
	}
	for (const button of buttons) {
		const byName = `button_${toVariableId(button.name)}`
		variables[`${byName}_Pressed`] = [`Button '${button.name}' is pressed`, button.pressed]
		variables[`${byName}_Page`] = [`Button '${button.name}' page`, button.page]
		variables[`${byName}_Type`] = [`Button '${button.name}' type`, button.type]
		variables[`${byName}_Flash`] = [`Button '${button.name}' is flash`, button.flash]

		const byPosition = `position_${button.positionId}`
		variables[`${byPosition}_Name`] = [`Button at ${button.position} display name`, button.displayName]
		variables[`${byPosition}_Pressed`] = [`Button at ${button.position} is pressed`, button.pressed]
		variables[`${byPosition}_Page`] = [`Button at ${button.position} page`, button.page]
		variables[`${byPosition}_Type`] = [`Button at ${button.position} type`, button.type]
		variables[`${byPosition}_Flash`] = [`Button at ${button.position} is flash`, button.flash]
	}
	for (const { index, name, value } of faders) {
		variables[`fader${index}Name`] = [`Fader ${index} name`, name]
		variables[`fader${index}Value`] = [`Fader ${index} value`, value]
	}
	return variables
}
