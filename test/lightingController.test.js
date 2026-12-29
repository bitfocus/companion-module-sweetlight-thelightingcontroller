import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseInterface } from '../src/interfaceXml.js'
import { LightingController } from '../src/lightingController.js'
import { Tempo } from '../src/tempo.js'
import { UpgradeScripts } from '../src/upgrades.js'

const XML = `<?xml version="1.0" encoding="UTF-8"?><buttons><page name="Main show" columns="1">
<button index="0" type="1" flash="0" pressed="1" line="1" column="1" color="#80FFFF">House~&amp; Bühne</button>
<button index="1" type="0" flash="1" pressed="0" line="2" column="1" color="#000000">
	Strobe
</button></page><fader value="50" index="0">Master</fader></buttons>`

test('parses buttons and faders', () => {
	const { buttons, faders } = parseInterface(XML)
	assert.deepEqual(faders, [{ index: 0, name: 'Master', value: 50 }])
	assert.deepEqual(buttons[0], {
		name: 'House~& Bühne',
		displayName: 'House\n& Bühne',
		page: 'Main show',
		position: '[Main_show:1,1]',
		positionId: 'Main_show_1_1',
		typeId: 1,
		type: 'Generator',
		flash: false,
		pressed: true,
		colour: 0x95d4d4,
	})
	assert.equal(buttons[1].name, 'Strobe')
	assert.equal(buttons[1].flash, true)
})

test('logs in, follows the software and fades', async (t) => {
	let received = ''
	const sockets = []
	const server = net.createServer((socket) => {
		sockets.push(socket)
		socket.on('error', () => {})
		socket.on('data', (data) => {
			received += data.toString()
			if (received === 'HELLO|thelightingcontrollerclient|pw\r\n') socket.write('HELLO\r\n')
			if (received.endsWith('BUTTON_LIST\r\n')) {
				const reply = Buffer.from(`BUTTON_LIST|${XML}\r\n`)
				const middleOfCharacter = reply.indexOf('ü') + 1
				socket.write(reply.subarray(0, middleOfCharacter))
				setTimeout(() => socket.write(reply.subarray(middleOfCharacter)), 20)
			}
		})
	})
	server.listen(0, '127.0.0.1')
	await once(server, 'listening')

	const loaded = Promise.withResolvers()
	const controller = new LightingController(
		{ host: '127.0.0.1', port: server.address().port, password: 'pw', pollInterval: 0, bpm: 120, sendTempo: true },
		{ onStatus() {}, onLog() {}, onChange() {}, onBeat() {}, onInterface: () => loaded.resolve() },
	)
	t.after(() => {
		controller.destroy()
		server.close()
	})
	controller.connect()
	await loaded.promise

	received = ''
	controller.controlButton(controller.getButtonAt('[Main_show:1,1]'), 'toggle')
	controller.controlButton(controller.getButton('Strobe'), 'release')
	controller.setBpm(128)
	controller.fadeTo(controller.getFader('0'), 20, 300)
	const expected = [
		'BUTTON_RELEASE|House~& Bühne',
		'BPM|128',
		'FADER_CHANGE|0|40',
		'FADER_CHANGE|0|30',
		'FADER_CHANGE|0|20',
	]
	while (received.split('\r\n').length <= expected.length) await sleep(10)
	assert.deepEqual(received.trim().split('\r\n'), expected)

	sockets[0].write('ERROR|BAD PASSWORD\r\n')
	while (controller.isReady) await sleep(5)
})

test('tapping averages the last taps and starts again after a pause', () => {
	const tempo = new Tempo(120, () => {})
	for (const at of [0, 600, 1200, 1800]) tempo.tap(at)
	assert.equal(tempo.bpm, 100)
	assert.equal(tempo.beat, 4)
	tempo.tap(60_000)
	assert.equal(tempo.bpm, 100)
	tempo.tap(60_400)
	assert.equal(tempo.bpm, 150)
})

test('the upgrade converts settings, numbers and colours', () => {
	const value = (v) => ({ isExpression: false, value: v })
	const result = UpgradeScripts[0](
		{ currentConfig: {} },
		{
			config: { host: '10.0.0.1', port: '7348', password: 'pw', refreshInterval: '', bpm: '128' },
			secrets: null,
			actions: [
				{ actionId: 'fader', options: { index: value(0), value: value('-50'), time: value('') } },
				{ actionId: 'audioBPM', options: { on: value('true') } },
				{ actionId: 'refresh', options: {} },
			],
			feedbacks: [
				{ feedbackId: 'faderColor', options: { index: value(0), tolerance: value('5'), matchedbg: value(255) } },
				{ feedbackId: 'status', options: { offlineText: value('$(text)') } },
			],
		},
	)
	assert.deepEqual(result.updatedConfig, {
		host: '10.0.0.1',
		port: 7348,
		refreshInterval: 0,
		bpm: 128,
		sendTempo: true,
	})
	assert.deepEqual(result.updatedSecrets, { password: 'pw' })
	assert.deepEqual(result.updatedActions, [
		{ actionId: 'fader', options: { index: value(0), value: value(-50), time: value(0) } },
		{ actionId: 'audiobpm', options: { on: value('true') } },
	])
	const [fader, status] = result.updatedFeedbacks
	assert.deepEqual(fader.options, { index: value(0), tolerance: value(5) })
	assert.deepEqual(fader.style, { color: 0xffffff, bgcolor: 255 })
	assert.deepEqual(status.options, {})
	assert.equal('text' in status.style, false)
})
