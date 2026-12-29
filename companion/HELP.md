# The Lighting Controller

Controls [The Lighting Controller](http://thelightingcontroller.com) software, which is also sold as Showtec QuickDMX, Chauvet ShowXpress and Sweetlight Controller.
It uses the same connection as the Live Mobile app.

## Setup

In the lighting software:

1. Open **Preferences > Network > External App** and turn it on. Restart the software.
2. In the **Live** tab, open **Live Settings > External control**. Turn it on and choose a password.
3. Right-click each page you want to control and mark it as **Visible in external application**. Other pages don't appear in Companion.

In Companion, enter the address of the computer that runs the software, and the same password. The port is normally 7348.

The software doesn't report its tempo, so enter an initial BPM.
If another application sets the tempo, turn off **Send the tempo when the software asks for it**.

## Buttons and faders

The ready-made buttons copy the names, colors and states of the buttons in the software.

- **By position** follows whatever button is at a place on a page. If you move or rename buttons in the software, Companion follows. This is the easiest option for most uses.
- **By name** follows a button wherever it is, until it's renamed.

**Toggle** switches a button. **Press** and **Release** suit flash buttons, and pages where only one button can be on.

Faders go from -100 to 100, where 0 is normally full. **Set fader value** can fade over time.

## Other actions

- Set or tap the BPM, use the tempo of the system audio, freeze DMX, and toggle a cue
- Control the timeline and the sequential list
- Read the buttons and faders again
- Send any command from the [protocol](http://download.thelightingcontroller.com/software/External_Application/Protocol.pdf)

## Feedbacks

- **Synchronise button colors**, by position or by name
- **Match fader value** and **Fade with fader value**
- **Timeline play/pause**, **BPM Tap button** and **Offline**

## Variables

| Variable                    | Value                                             |
| --------------------------- | ------------------------------------------------- |
| `BPM`, `Beat`, `BPMMode`    | Tempo, beat from 1 to 4, and Auto or Manual       |
| `audioBPM`, `frozen`        | ON or OFF                                         |
| `lastCue`, `timelineState`  | Last cue, and PLAYING, PAUSED or STOPPED          |
| `position_Main_1_2_Name`    | Name of the button on page Main, column 1, line 2 |
| `button_Strobe_Pressed`     | Whether the button Strobe is pressed              |
| `fader0Name`, `fader0Value` | Name and value of a fader                         |

`_Pressed`, `_Page`, `_Type` and `_Flash` exist for both positions and names.
Characters that aren't allowed in variables, such as spaces, become `_`.

## Limits

The software doesn't report the timeline, freeze and audio BPM states. The variables and icons show what was last sent from Companion, so they can be wrong if you also use the software directly.
