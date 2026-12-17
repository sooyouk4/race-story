# Race Story design system

Based on the Nike system in awesome-design-md, with this site's own typefaces and colours. Tokens and classes are in `app/globals.css`, team colours in `lib/livery.ts`.

## Character

A race is loud, fast and huge, so each page has one loud thing and stays calm around it: the film on the front page, the photograph in a story, the team's colour on a driver's page, the circuit in a replay. Colour comes only from films, photographs and the teams. Everything around them is black, white and one grey.

## Type

| Role | Face | Size |
| --- | --- | --- |
| Opening title | Sofia Sans Extra Condensed 900, capitals | 88 to 210px, in the lower left corner |
| Driver's name in the guess | same | Fitted to the width of the screen |
| `.display` | same | 60 to 132px |
| `.heading` | same | 48 to 92px |
| `.sub` | same | 44 to 68px |
| `.card-title` | same | 30 to 42px |
| Text | Sofia Sans 450 | 17px, 20px for a lead sentence, never under 15px |

Large type has a line height of 0.8 to 0.92 and tracking of -0.01em. Headings have no full stop. No italics, outlined letters or slanted type.

## Colour

Colours are named by their job: `--ground`, `--ink`, `--surface`, `--line`, `--slate-mid` for quiet text. A part of the page changes them all at once:

- Default: white ground, `#111111` ink
- `.dark`: on a photograph or film
- `.team` with `teamStyle(team)`: the team's colour as the ground, with black or white on it, whichever has more contrast

A team's colour always says who: the team that won a race, when it is pointed at on the list, the stripes of drivers, the car that has crossed the line, or the one driver the screen is about (the guess, the season, the replay bar, the name tag, the closing line of a story). Never as decoration.

## Shape

- Buttons are pills in ink, 48px high, and shrink to 0.96 when pressed. The second choice beside one is an underlined word
- Tiles and pictures have square corners
- No shadows, glows, slanted blocks or tickers. The only gradient is the dark part of a photograph under its words; the rest of the photograph stays as bright as it was taken

## The front page and what it opens

1. My own film, with the title
2. `Stories`: the races told in full, parked in painted boxes on the starting grid. The road runs to the right, so the newest is top right. A car leads to its story
3. `Races`: every circuit as a line on white. The one pointed at comes up in the winner's colour. On a touch screen it is the row in the middle of the screen. It leads to `/<race>/result`
4. `Drivers`: everyone who drove, in stripes of their team's colour, most wins first. The one pointed at opens. Under 1024px the stripes lie flat, the first tap opens one and the second follows it. It leads to `/drivers/<surname>`: every race of their year, the car where they finished and a line back to where they started. Each race there opens its replay following that driver

A race page has two screens. `FinishRoad`: the first eight from above at the line, spaced by the seconds between them, leaving out anyone a lap behind. The last car is always at the far end, so the spacing differs from race to race and the seconds are always written. On a phone the road stands up. `Order`: everyone's place at the end of every lap, as straight lines and never smoothed. One driver's line is in colour, at first whoever gained the most places. The title and text beside it are always about that driver (`lib/tell.ts`), written from their place on every lap. The title carries the name in the boxed tag. Whoever stopped early ends at their last lap. After the line the order settles into the official one.

Stories, races and drivers are the three ways in. They do not repeat each other.

Every other page has the way back at the left end of its bar (`Back`): an arrow and the name of where it leads. A replay leads back to the page it was opened from.

## Cars and films

- `public/cars/`: small overhead cars with a shadow, for maps, roads and tables
- `public/cars/big/`: the same cars large, without a shadow, for flat colour
- `public/road/`: a road seen from above, still and as a moving camera sees it, among trees, on dry grass, between city walls at night, and in the desert (`design/shots/make_road.py`). The road scenes put cars on it, and a story picks the land that fits its circuit (`land`). `show: "nearest"` gives the gap to the car right behind when the story's driver leads, and to the leader otherwise. `here` moves that driver across the screen, and a car in `lanes` can change sides at a given lap. Names other than the two main ones show only where they cover nothing
- A name on a car is always a `NameTag` (`components/Car.tsx`), on every page: a square box, the driver the page follows on their team's colour, everyone else on white. Never loose text
- The opening film is cut from my own recordings by `design/films/opening.py`
- The other films run faster than they were made, 1.4 to 2.6 times, so that the cars feel fast. The speed of each is in `design/films/encode.py`. A car that has stopped stays at normal speed

## Motion

- Motion shows something that happened: cars crossing a line, a lap being drawn, a place counting up to the result
- In a scene told by scrolling, nothing runs by itself: the road stops when the reader stops, and "Keep scrolling" comes up after a second
- Only `transform` and `opacity` move, apart from the line that draws a circuit
- Everything has a still version for people who ask for less motion

## A story

Monza is the pattern for the others, and Hungary follows it: a question as the title, the two drivers, then what happened on the road, one guess for the reader, the answer, and the result. 15 to 23 screens. One large number on a screen, and one or two short sentences.

A story is about what its race is remembered for, which is not always the winner. Las Vegas is about its 352 overtakes: why they happen there (one pass and its answer from above), where they all were (`passes`, the circuit lying on the ground with a block for every overtake, so that busy places grow into towers; places from `data/passes.py`), and five more inside the last laps (`inside`, with gaps within each lap).

## Words

Plain English for someone who has never watched Formula 1. Every number comes from the timing data, or the notes at the end say where it is from.
