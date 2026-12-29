const listed = (id, label, choices, defaultId = choices[0]?.id ?? '') => ({
	type: 'dropdown',
	id,
	label,
	default: defaultId,
	choices,
	// Choices are only known once connected
	allowCustom: true,
})

const label = ({ position, name }) => `${position}: ${name}`

export const buttonOption = (buttons) =>
	listed(
		'name',
		'Button name',
		buttons.map((button) => ({ id: button.name, label: label(button) })),
	)

export const positionOption = (buttons) =>
	listed(
		'position',
		'Button position',
		buttons.map((button) => ({ id: button.position, label: label(button) })),
	)

export const faderOption = (faders) =>
	listed(
		'index',
		'Fader',
		faders.map(({ index, name }) => ({ id: index, label: `${index}: ${name}` })),
		faders[0]?.index ?? 0,
	)

export const numberOption = (id, name, defaultValue, min, max, description) => ({
	type: 'number',
	id,
	label: name,
	description,
	default: defaultValue,
	min,
	max,
})
