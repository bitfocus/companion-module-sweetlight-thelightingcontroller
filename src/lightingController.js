import { InstanceStatus, TCPHelper } from '@companion-module/base'
import { parseInterface, toPositionId } from './interfaceXml.js'
import { Tempo } from './tempo.js'

const APP_NAME = 'thelightingcontrollerclient'
const FADE_STEP = 100
const MIN_POLL_INTERVAL = 100

/** Follows http://download.thelightingcontroller.com/software/External_Application/Protocol.pdf */
export class LightingController {
	/** Logged in, so commands are accepted */
	isReady = false
	buttons = []
	faders = []
	// The software doesn't report these, so they only follow the commands sent from here
	state = { audioBpm: false, frozen: false, lastCue: '', timeline: 'STOPPED' }
	tempo

	#options
	#events
	#tcp
	#buffer = ''
	#layout
	#pollTimer
	#fades = new Map()
	#beatsRequested = false

	/**
	 * @param {{ host: string, port: number, password: string, pollInterval: number, bpm: number, sendTempo: boolean }} options
	 * @param {{ onStatus: Function, onLog: Function, onInterface: Function, onChange: Function, onBeat: Function }} events
	 */
	constructor(options, events) {
		this.#options = options
		this.#events = events
		this.tempo = new Tempo(options.bpm, () => {
			this.#sendIfReady('BEAT')
			events.onBeat()
		})
	}

	connect() {
		const { host, port, password } = this.#options
		if (!host) {
			this.#events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the lighting software')
			return
		}
		this.#events.onStatus(InstanceStatus.Connecting)
		this.#tcp = new TCPHelper(host, port)
		this.#tcp.on('connect', () => {
			this.#buffer = ''
			this.#events.onStatus(InstanceStatus.Connecting, 'Logging in')
			this.#write(['HELLO', APP_NAME, password])
		})
		this.#tcp.on('status_change', (status, message) => {
			// Ok only means that the socket is open. The login follows.
			if (status === InstanceStatus.Ok) return
			this.#goOffline()
			this.#events.onStatus(status, message)
		})
		this.#tcp.on('error', (err) => {
			this.#goOffline()
			this.#events.onStatus(InstanceStatus.ConnectionFailure, err.message)
		})
		this.#tcp.on('data', (data) => this.#receive(data))
	}

	destroy() {
		this.#goOffline()
		this.#tcp?.destroy()
	}

	getButton(name) {
		return this.buttons.findLast((button) => button.name === name)
	}

	getButtonAt(position) {
		const id = toPositionId(position)
		return this.buttons.find((button) => button.positionId === id)
	}

	getFader(index) {
		return this.faders.find((fader) => fader.index === Number(index))
	}

	refresh() {
		this.send('BUTTON_LIST')
	}

	/** @param {'toggle' | 'press' | 'release'} mode */
	controlButton(button, mode) {
		const pressed = mode === 'toggle' ? !button.pressed : mode === 'press'
		if (button.pressed === pressed) return
		if (this.send(pressed ? 'BUTTON_PRESS' : 'BUTTON_RELEASE', button.name)) this.#setPressed(button.name, pressed)
	}

	/** @param {number} time in milliseconds, 0 for no fade */
	fadeTo(fader, value, time) {
		this.#stopFade(fader.index)
		if (time < FADE_STEP) {
			this.#setFader(fader.index, value)
			return
		}
		const start = fader.value
		const steps = Math.round(time / FADE_STEP)
		let step = 0
		const timer = setInterval(() => {
			step++
			if (step >= steps) this.#stopFade(fader.index)
			this.#setFader(fader.index, start + ((value - start) * step) / steps)
		}, FADE_STEP)
		this.#fades.set(fader.index, timer)
	}

	setBpm(bpm) {
		this.tempo.set(bpm)
		this.send('BPM', this.tempo.bpm)
		this.#events.onChange()
	}

	tapBpm() {
		if (this.tempo.tap()) this.send('BPM', this.tempo.bpm)
		this.#events.onChange()
	}

	setAudioBpm(on) {
		if (!this.send(on ? 'AUTO_BPM_ON' : 'AUTO_BPM_OFF')) return
		this.state.audioBpm = on
		this.#updateBeats()
		this.#events.onChange()
	}

	setFreeze(on) {
		if (this.send(on ? 'FREEZE_ON' : 'FREEZE_OFF')) this.#setState({ frozen: on })
	}

	toggleCue(name) {
		if (name && this.send('CUE', name)) this.#setState({ lastCue: name })
	}

	/** @param {'GO' | 'PAUSE' | 'STOP'} command */
	controlSequence(command) {
		this.send(`SEQUENTIAL_${command}`)
	}

	playTimelineFromMarker() {
		if (this.send('TIMELINE_PLAYFROM')) this.#setState({ timeline: 'PLAYING' })
	}

	playPauseTimeline() {
		const timeline = this.state.timeline === 'PLAYING' ? 'PAUSED' : 'PLAYING'
		if (this.send('TIMELINE_PLAY')) this.#setState({ timeline })
	}

	stopTimeline() {
		if (this.send('TIMELINE_STOP')) this.#setState({ timeline: 'STOPPED' })
	}

	/** @returns whether the command was sent */
	send(...parts) {
		if (this.#sendIfReady(...parts)) return true
		this.#events.onLog('warn', `Not connected, so ${parts[0]} was not sent`)
		return false
	}

	#sendIfReady(...parts) {
		if (this.isReady) this.#write(parts)
		return this.isReady
	}

	#write(parts) {
		// A line break would start another command
		const command = parts.join('|').replace(/[\r\n]+/g, ' ')
		this.#tcp
			.sendAsync(`${command}\r\n`)
			.catch((err) => this.#events.onLog('warn', `${parts[0]} was not sent: ${err.message}`))
	}

	#receive(data) {
		// Bytes, because a packet can end in the middle of a character
		this.#buffer += data.toString('latin1')
		const lines = this.#buffer.split('\r\n')
		this.#buffer = lines.pop()
		for (const line of lines) this.#handle(Buffer.from(line, 'latin1').toString('utf8'))
	}

	#handle(line) {
		const [command, ...args] = line.split('|')
		switch (command) {
			case 'HELLO':
				this.#goOnline()
				break
			case 'BPM':
				if (this.#options.sendTempo) this.#sendIfReady('BPM', this.tempo.bpm)
				break
			case 'BEAT_ON':
			case 'BEAT_OFF':
				this.#beatsRequested = command === 'BEAT_ON'
				this.#updateBeats()
				this.#events.onChange()
				break
			case 'BUTTON_LIST':
				this.#updateInterface(args.join('|'))
				break
			case 'BUTTON_PRESS':
			case 'BUTTON_RELEASE':
				this.#setPressed(args[0], command === 'BUTTON_PRESS')
				break
			case 'FADER_CHANGE':
				this.#faderChanged(args[0], args[1])
				break
			case 'INTERFACE_CHANGE':
				this.refresh()
				break
			case 'ERROR':
				this.#handleError(args.join('|'))
				break
			default:
				this.#events.onLog('debug', `Unknown message: ${line}`)
		}
	}

	#handleError(message) {
		if (message === 'BAD PASSWORD') {
			this.#goOffline()
			this.#events.onStatus(InstanceStatus.AuthenticationFailure, 'Wrong password')
		} else {
			this.#events.onLog('error', `The lighting software reported: ${message}`)
		}
	}

	#goOnline() {
		this.isReady = true
		this.#events.onStatus(InstanceStatus.Ok)
		this.#events.onChange()
		this.refresh()
		clearInterval(this.#pollTimer)
		const { pollInterval } = this.#options
		if (pollInterval >= MIN_POLL_INTERVAL) this.#pollTimer = setInterval(() => this.refresh(), pollInterval)
	}

	#goOffline() {
		clearInterval(this.#pollTimer)
		for (const index of this.#fades.keys()) this.#stopFade(index)
		this.#beatsRequested = false
		this.tempo.stop()
		if (!this.isReady) return
		this.isReady = false
		this.#events.onChange()
	}

	#updateBeats() {
		const needed = this.#beatsRequested && this.#options.sendTempo && !this.state.audioBpm
		if (!needed) this.tempo.stop()
		else if (!this.tempo.isRunning) this.tempo.start()
	}

	#updateInterface(xml) {
		const { buttons, faders } = parseInterface(xml)
		this.buttons = buttons
		this.faders = faders

		// Everything except the state, which changes much more often
		const layout = JSON.stringify([
			buttons.map((button) => ({ ...button, pressed: undefined })),
			faders.map((fader) => ({ ...fader, value: undefined })),
		])
		if (layout === this.#layout) {
			this.#events.onChange()
			return
		}
		this.#layout = layout
		if (buttons.length === 0) {
			this.#events.onLog('warn', 'No buttons found. Mark pages as "Visible in external application" in the software.')
		}
		this.#events.onInterface()
	}

	#setPressed(name, pressed) {
		for (const button of this.buttons) if (button.name === name) button.pressed = pressed
		this.#events.onChange()
	}

	#faderChanged(index, value) {
		const fader = this.getFader(index)
		// According to the protocol the position can be missing
		if (!value) this.refresh()
		else if (fader && !Number.isNaN(Number(value))) {
			fader.value = Number(value)
			this.#events.onChange()
		}
	}

	#setFader(index, value) {
		const fader = this.getFader(index)
		const rounded = Math.min(100, Math.max(-100, Math.round(value)))
		if (!fader || fader.value === rounded) return
		if (!this.send('FADER_CHANGE', index, rounded)) return
		fader.value = rounded
		this.#events.onChange()
	}

	#stopFade(index) {
		clearInterval(this.#fades.get(index))
		this.#fades.delete(index)
	}

	#setState(changes) {
		Object.assign(this.state, changes)
		this.#events.onChange()
	}
}
