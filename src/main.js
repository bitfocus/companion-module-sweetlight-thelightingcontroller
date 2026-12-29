import { InstanceBase } from '@companion-module/base'
import { getActions } from './actions.js'
import { DEFAULTS, getConfigFields } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { LightingController } from './lightingController.js'
import { getPresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariables } from './variables.js'

export { UpgradeScripts }

export default class LightingControllerInstance extends InstanceBase {
	/** @type {LightingController | undefined} */
	controller

	async init(config, _isFirstInit, secrets) {
		await this.configUpdated(config, secrets)
	}

	async configUpdated(config, secrets) {
		await this.destroy()
		this.controller = new LightingController(
			{
				host: config.host,
				port: config.port || DEFAULTS.port,
				password: secrets?.password ?? '',
				pollInterval: config.refreshInterval ?? DEFAULTS.refreshInterval,
				bpm: config.bpm || DEFAULTS.bpm,
				sendTempo: config.sendTempo ?? true,
			},
			{
				onStatus: (status, message) => this.updateStatus(status, message),
				onLog: (level, message) => this.log(level, message),
				onInterface: () => this.#define(),
				onChange: () => this.#update(),
				onBeat: () => {
					this.setVariableValues({ Beat: this.controller.tempo.beat })
					this.checkFeedbacks('bpm')
				},
			},
		)
		this.#define()
		this.controller.connect()
	}

	async destroy() {
		this.controller?.destroy()
		this.controller = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}

	/** The choices, variables and presets depend on the buttons and faders in the software */
	#define() {
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		const { structure, presets } = getPresets(this.controller, this.label)
		this.setPresetDefinitions(structure, presets)
		const variables = Object.entries(getVariables(this.controller))
		this.setVariableDefinitions(Object.fromEntries(variables.map(([id, [name]]) => [id, { name }])))
		this.#update()
	}

	#update() {
		const variables = Object.entries(getVariables(this.controller))
		this.setVariableValues(Object.fromEntries(variables.map(([id, [, value]]) => [id, value])))
		this.checkAllFeedbacks()
	}
}
