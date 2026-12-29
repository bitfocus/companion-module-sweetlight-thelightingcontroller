import { combineRgb } from '@companion-module/base'
import { OFFLINE_STYLE } from './feedbacks.js'
import { AUDIOBPM_ICON, BEAT_ICONS, BUTTON_ICONS, FREEZE_ICON, SEQUENCE_ICON, TIMELINE_ICONS } from './icons.js'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)

const act = (actionId, options = {}) => ({ actionId, options })

/** With more than one action, each press runs the next one */
const button = (name, style, actions, { feedbacks = [], release = [] } = {}) => ({
	type: 'simple',
	name,
	style: { color: WHITE, bgcolor: BLACK, size: 'auto', ...style },
	steps: actions.map((action) => ({ down: [action], up: release })),
	feedbacks: [...feedbacks, { feedbackId: 'status', options: {}, style: OFFLINE_STYLE }],
})

const icon = (text, png64) => ({ text, png64, size: 14, alignment: 'center:bottom', pngalignment: 'center:center' })

export function getPresets({ buttons, faders }, label) {
	const variable = (id) => `$(${label}:${id})`
	const presets = {}
	const structure = []
	const section = (id, name, entries) => {
		if (Object.keys(entries).length === 0) return
		Object.assign(presets, entries)
		structure.push({ id, name, definitions: Object.keys(entries) })
	}
	const onOff = (actionId) => ['true', 'false'].map((on) => act(actionId, { on }))

	section('misc', 'Miscellaneous', {
		refresh: button('Refresh', { text: 'Refresh\\nDMX' }, [act('refresh')]),
		freeze: button('Freeze', icon(variable('frozen'), FREEZE_ICON), onOff('freeze')),
	})
	section('tempo', 'Tempo', {
		tap: button(
			'Tap BPM and send beat',
			{
				...icon(`${variable('BPM')} BPM`, BEAT_ICONS[0]),
				alignment: 'center:top',
				pngalignment: 'center:bottom',
			},
			[act('bpmTap')],
			{ feedbacks: [{ feedbackId: 'bpm', options: {} }] },
		),
		bpm120: button('Set BPM to 120', { text: 'SET BPM\\n120' }, [act('bpm', { bpm: 120 })]),
		audioBpm: button('Use the tempo of the system audio', icon(variable('audioBPM'), AUDIOBPM_ICON), onOff('audiobpm')),
	})
	section('sequence', 'Sequential List', {
		sequentialGo: button('Sequential List Go', icon('List', SEQUENCE_ICON), [act('sequentialGo')]),
		sequentialPause: button('Sequential List Pause', icon('List', TIMELINE_ICONS.pause), [act('sequentialPause')]),
		sequentialStop: button('Sequential List Stop', icon('List', TIMELINE_ICONS.stop), [act('sequentialStop')]),
	})
	section('timeline', 'Timeline', {
		timelinePlayfrom: button('Timeline Play from Marker', icon('Timeline', TIMELINE_ICONS.playfrom), [
			act('timelinePlayfrom'),
		]),
		timelinePlayPause: button(
			'Timeline Play/Pause',
			icon('Timeline', TIMELINE_ICONS.play),
			[act('timelinePlayPause')],
			{
				feedbacks: [{ feedbackId: 'timelinePlayPause', options: {} }],
			},
		),
		timelineStop: button('Timeline Stop', icon('Timeline', TIMELINE_ICONS.stop), [act('timelineStop')]),
	})

	/** A preset for a button in the software, which is found by either its position or its name */
	const mirror = (source, text, actionId, feedbackId, target) =>
		button(
			source.name.replaceAll('~', ' '),
			{
				text,
				png64: BUTTON_ICONS[source.typeId]?.[source.flash ? 1 : 0],
				alignment: 'center:bottom',
				pngalignment: 'left:top',
				color: BLACK,
				bgcolor: source.colour,
			},
			[act(actionId, { ...target, mode: source.flash ? 'press' : 'toggle' })],
			{
				release: source.flash ? [act(actionId, { ...target, mode: 'release' })] : [],
				feedbacks: [{ feedbackId, options: target }],
			},
		)
	section(
		'byPosition',
		'Buttons by position',
		Object.fromEntries(
			buttons.map((source) => [
				`position_${source.positionId}`,
				mirror(source, variable(`position_${source.positionId}_Name`), 'buttonPosition', 'buttonColorPosition', {
					position: source.position,
				}),
			]),
		),
	)
	section(
		'byName',
		'Buttons by name',
		Object.fromEntries(
			buttons.map((source) => [
				`name_${source.name}`,
				mirror(source, source.name.replaceAll('~', '\\n'), 'button', 'buttonColor', { name: source.name }),
			]),
		),
	)

	const faderPresets = {}
	for (const { index, name } of faders) {
		const nameVariable = variable(`fader${index}Name`)
		faderPresets[`fader_${index}_on`] = button(
			`${name}: 0 (on)`,
			{ text: `${nameVariable}\\n${variable(`fader${index}Value`)}`, bgcolor: combineRgb(0, 200, 0) },
			[act('fader', { index, value: 0 })],
			{ feedbacks: [{ feedbackId: 'faderFadeColor', options: { index } }] },
		)
		faderPresets[`fader_${index}_off`] = button(
			`${name}: -100 (off)`,
			{ text: `${nameVariable}\\nOFF` },
			[act('fader', { index, value: -100 })],
			{
				feedbacks: [
					{
						feedbackId: 'faderColor',
						options: { index, value: -100, tolerance: 0 },
						style: { color: WHITE, bgcolor: combineRgb(128, 0, 0) },
					},
				],
			},
		)
	}
	section('faders', 'Faders', faderPresets)
	return { structure, presets }
}
