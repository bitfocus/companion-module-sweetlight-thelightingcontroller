# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- A setting to stop sending the tempo, for when another application controls it.
- Variables for buttons by position, such as `position_Main_1_2_Name`.
- Options can use variables and expressions.
- Hostnames can be used as the address.

### Changed

- Moved to the current Companion module API.
- The module is now called SweetLight: The Lighting Controller. Existing connections move over to it.
- Connecting no longer changes anything in the lighting software. It used to stop the timeline, turn off freeze and set the tempo.
- Beats are only sent while the software asks for them.
- The ready-made buttons for flash buttons release them again.
- The password is stored with Companion's other secrets.

### Fixed

- Fader actions had no effect.
- Setting or tapping the BPM didn't change the BPM in the software.
- The system audio action did nothing unless it came from a ready-made button.
- An error occurred when the software asked for the BPM.
- Variables for buttons with special characters in their name were rejected.

## [1.1.4]

- Last release for Companion 2.
