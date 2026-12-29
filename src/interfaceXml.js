const BUTTON_TYPES = ['Steps', 'Generator', 'Pixels', 'Media', 'Timeline', 'Macro']
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const decode = (text) =>
	text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, decimal, name) => {
		if (name) return ENTITIES[name] ?? whole
		const code = hex ? parseInt(hex, 16) : Number(decimal)
		return code <= 0x10ffff ? String.fromCodePoint(code) : whole
	})

const parseAttributes = (text) =>
	Object.fromEntries([...text.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)].map(([, key, value]) => [key, decode(value)]))

// Names are sent back to the software as they are, so only the line breaks of indented XML are removed
const parseName = (text) => decode(text.replace(/^<!\[CDATA\[([^]*)\]\]>$/, '$1')).replace(/^\s*\n\s*|\s*\n\s*$/g, '')

export const toVariableId = (name) => name.replace(/[^\w.-]/g, '_')

/** Lightened, so that the button text stays readable */
function parseColour(hex = '') {
	const value = parseInt(hex.replace('#', ''), 16) || 0
	const channel = (shift) => (((value >> shift) & 0xff) >> 1) + 85
	return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}

/** Reads the buttons and faders from the reply to BUTTON_LIST. Its format is flat and fixed. */
export function parseInterface(xml) {
	const buttons = []
	const faders = []
	let page = ''
	for (const [, pageAttributes, tag, attributes, name] of xml.matchAll(
		/<page\b((?:"[^"]*"|[^">])*)>|<(button|fader)\b((?:"[^"]*"|[^">])*)(?<!\/)>([^]*?)<\/\2>/g,
	)) {
		if (pageAttributes !== undefined) {
			page = parseAttributes(pageAttributes).name ?? ''
			continue
		}
		const values = parseAttributes(attributes)
		const parsedName = parseName(name)
		if (tag === 'fader') {
			faders.push({ index: Number(values.index), name: parsedName, value: Number(values.value) })
			continue
		}
		if (!parsedName) continue
		const { column, line } = values
		// The position format of earlier versions, which is saved in existing buttons
		const position = `[${page.replace(/[$:()\s]/g, '_')}:${Number(column)},${Number(line)}]`
		buttons.push({
			name: parsedName,
			displayName: parsedName.replaceAll('~', '\n'),
			page,
			position,
			positionId: toPositionId(position),
			typeId: Number(values.type),
			type: BUTTON_TYPES[Number(values.type)] ?? 'Unknown',
			flash: Number(values.flash) === 1,
			pressed: Number(values.pressed) === 1,
			colour: parseColour(values.color),
		})
	}
	return { buttons, faders }
}

/** '[Main:1,2]' becomes 'Main_1_2', which is valid in a variable id */
export const toPositionId = (position) => toVariableId(String(position).replace(/^\[|\]$/g, ''))
