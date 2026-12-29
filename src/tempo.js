const MINUTE = 60_000
const MAX_TAPS = 5
export const MIN_BPM = 10
export const MAX_BPM = 500

/** Keeps the tempo and counts beats, either tapped or on a timer */
export class Tempo {
	beat = 0

	#onBeat
	#timer
	#lastTap = -Infinity
	#intervals = []

	/** @param {() => void} onBeat */
	constructor(bpm, onBeat) {
		this.bpm = bpm
		this.#onBeat = onBeat
	}

	get isRunning() {
		return !!this.#timer
	}

	set(bpm) {
		this.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))
		if (this.isRunning) this.start()
	}

	/** @returns whether the tap changed the tempo */
	tap(now = performance.now()) {
		const interval = now - this.#lastTap
		this.#lastTap = now
		const last = this.#intervals.at(-1)
		if (interval > MINUTE / MIN_BPM || interval > last * 2 || interval < last / 2) this.#intervals = []
		else this.#intervals = [...this.#intervals, interval].slice(-MAX_TAPS)

		const before = this.bpm
		if (this.#intervals.length > 0) {
			const average = this.#intervals.reduce((sum, value) => sum + value) / this.#intervals.length
			this.set(MINUTE / average)
		}
		if (this.isRunning) this.start()
		this.#nextBeat()
		return this.bpm !== before
	}

	start() {
		this.stop()
		this.#timer = setInterval(() => this.#nextBeat(), MINUTE / this.bpm)
	}

	stop() {
		clearInterval(this.#timer)
		this.#timer = undefined
	}

	#nextBeat() {
		this.beat = (this.beat % 4) + 1
		this.#onBeat()
	}
}
