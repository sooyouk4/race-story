# Race Story design system

Based on the Nike system in awesome-design-md, with this site's own typefaces and colours. Tokens and classes are in `app/globals.css`, team colours in `lib/livery.ts`.

## Character

A race is loud, fast and huge. One thing fills each screen: a film, a name, a car, a number. Colour comes only from films, photographs and the teams. Everything around them is black, white and one grey.

## Type

| Role | Face | Size |
| --- | --- | --- |
| Opening title, driver's name | Sofia Sans Extra Condensed 900, capitals | Fitted to the width of the screen |
| `.display` | same | 60 to 132px |
| `.heading` | same | 48 to 92px, up to 150px on the front page |
| `.sub` | same | 44 to 68px |
| `.card-title` | same | 30 to 42px |
| Text | Sofia Sans 450 | 17px, 20px for a lead sentence, never under 15px |

Large type has a line height of 0.8 to 0.92 and tracking of -0.01em. Headings have no full stop. No italics, outlined letters or slanted type.

## Colour

Colours are named by their job: `--ground`, `--ink`, `--surface`, `--line`, `--slate-mid` for quiet text. A part of the page changes them all at once:

- Default: white ground, `#111111` ink
- `.dark`: on a photograph or film
- `.team` with `teamStyle(team)`: the team's colour as the ground, with black or white on it, whichever has more contrast

A team's colour always says who: the team that won a race, when it is pointed at on the list, the car that has crossed the line, or the one driver the screen is about (the guess, the season, the replay bar, the climb and closing line of a story). Never as decoration.

## Shape

- Buttons are pills in ink, 48px high, and shrink to 0.96 when pressed. The second choice beside one is an underlined word
- Tiles and pictures have square corners
- No shadows, gradients, glows, slanted blocks or tickers

## Cars and films

- `public/cars/`: small overhead cars with a shadow, for maps, tracks and tables
- `public/cars/big/`: the same cars large, without a shadow, for flat colour
- The opening film is cut from my own recordings by `design/films/opening.py`

## Motion

- Motion shows something that happened: cars crossing a line, a lap being drawn, a place counting up to the result
- Only `transform` and `opacity` move, apart from the line that draws a circuit
- Everything has a still version for people who ask for less motion

## Words

Plain English for someone who has never watched Formula 1. Every number comes from the timing data.
