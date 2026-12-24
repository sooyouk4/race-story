# Race Story design system

Based on the Nike system in awesome-design-md, with this site's own typefaces and colours. Tokens and classes are in `app/globals.css`, team colours in `lib/livery.ts`.

## Character

A race is loud, fast and huge, so each page has one loud thing and stays calm around it: the film on the front page, the photograph in a story, the team's colour on a driver's page, the circuit in a replay. Colour comes only from films, photographs and the teams. Everything around them is black, white and one grey.

## Type

| Role | Face | Size |
| --- | --- | --- |
| Opening title, `.display` | Archivo at its widest, 700 | 40 to 104px, in the lower left corner |
| `.heading` | same | 32 to 70px |
| `.sub` | same | 28 to 52px, 24px in the two-driver boxes on a small screen |
| `.card-title` | same, 650 | 20 to 26px |
| Driver's name in the guess | same | Fitted to the width of the screen |
| Text | Sofia Sans 450 | 17px, 20px for a lead sentence, never under 15px |

One heading face on every page. Large type has a line height of 1 to 1.06 and tracking of -0.03em. Sentence case, no full stop. No italics, outlined letters or slanted type.

## Colour

Colours are named by their job: `--ground`, `--ink`, `--surface`, `--line`, `--slate-mid` for quiet text. A part of the page changes them all at once:

- Default: white ground, `#111111` ink, `#f1f1f3` beside it
- `.dark`: on a photograph or film, and the bar along the top of every page: carbon `#131318`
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

### The look of the front page

In `app/home.css`. Approved on 2026-12-18, and its typeface and colours now hold for every page. It takes its order from official motorsport sites, not their logo, typeface or pictures.

- Red marks only the part of the page you are in and the main button
- Every race card has its round, date, circuit and first three with their times. The newest takes two columns. Team colour is a 3px mark until something is pointed at, then the card or stripe fills with it
- Cards have 8px corners, lines are 1 to 3px
- `Latest` along the foot of the film gives the newest race's first three

## Cars and films

- `public/cars/`: small overhead cars with a shadow, for maps, roads and tables
- `public/cars/big/`: the same cars large, without a shadow, for flat colour
- `public/road/`: a road seen from above, still and as a moving camera sees it, among trees, on dry grass, between city walls at night, and in the desert (`design/shots/make_road.py`). The road scenes put cars on it, and a story picks the land that fits its circuit (`land`). `show: "nearest"` gives the gap to the car right behind when the story's driver leads, and to the leader otherwise. `here` moves that driver across the screen, and a car in `lanes` can change sides at a given lap. Names other than the two main ones show only where they cover nothing
- A name on a car is always a `NameTag` (`components/Car.tsx`), on every page: a square box, the driver the page follows on their team's colour, everyone else on white. Never loose text
- The opening film is cut from my own recordings by `design/films/opening.py`
- Other films run up to 2.6 times faster than they were made when the cars in them look slow. The speed of each is in `design/films/encode.py`. A car that has stopped stays at normal speed

### Generated pictures

- Each race is seen from its own places: Monza from a moving car beside the track and from above the pit box, Hungary over the heads on a grass bank and through a wire fence, Las Vegas from a balcony, Abu Dhabi from behind a mechanic's shoulder. No picture is another one recoloured
- Cars carry their real 2026 race number and are used: rubber on the road, worn paint, dust. No logos, sponsor lettering or faces
- Look at every picture and film enlarged before using it. A film must start on the picture it lies over. `CUT` in `design/films/encode.py` ends a clip before it goes wrong

## Motion

- Motion shows something that happened: cars crossing a line, a lap being drawn, a place counting up to the result
- In a scene told by scrolling, nothing runs by itself: the road stops when the reader stops. The one exception is the car on a map: it follows the scroll along the track on a spring, so a step of the wheel is driven and not jumped, and it comes to rest within half a second. "Keep scrolling" comes up after a second, in the first such scene of a story only
- Only `transform` and `opacity` move, apart from the line that draws a circuit
- Everything has a still version for people who ask for less motion
- A scene driven by scrolling follows the scroll with a 70 ms ease (`useProgress`), so mouse-wheel steps never show as jumps
- Movement uses `--out`; colour and opacity changes use `ease`; every pressable thing shrinks to 0.97 while pressed
- Less motion means no movement, but fades and colour changes stay

## A story

A story is about the one big thing its race is remembered for, which is not always who won: 352 overtakes in Las Vegas, the climb from 19th in Monza, the leader who never finished in Hungary, one pass on the lap before last in Abu Dhabi. The screens below are the parts to choose from, not a fixed order: the two drivers come where the reader first needs them (after the start in Las Vegas, after the pit stop in Abu Dhabi, not at all in Hungary).

1. The circuit from above and one line about the event (`sky`)
2. The two drivers, with one number each (`cast`)
3. The first lap, inside the map (`sky` with `zoom`, or `start` with the cars at their recorded places)
4. The turning point, as close as possible (`duel` or `still`)
5. The race so far on the whole map (`sky`)
6. One question for the reader (`ask`)
7. What happened, with the reader's answer (`verdict` of a `duel` or `still`)
8. The first five at the line, small, the ways on, and the notes folded away (`result`)
9. The next story

The aerial picture is generated from a diagram drawn in track metres, so one `Frame` puts data on it. It always shows the place at its own best hour: Las Vegas at night, Monza in autumn sun, Hungary in July heat, Abu Dhabi at dusk. What lies on the road is always data: a streak per overtake, a mark per place won, the cars, or the metres between two of them. A streak is a trail of light, never a plain white line: a faint tail, a bright head and a soft glow, in the warm lamp colour of a night street unless it stands for one driver, who keeps the team colour. Where many share a corner they move closer and get thinner, so they stay on the road. No two stories use the same kind of mark for the whole race. A story opens on a film across the whole screen with the title on it. The film is made for that screen (`hero` in the race's shots and films): the story's key point at full speed, close and low, with the lower left calm for the title. Scrolling shrinks the film to a small frame in the top corner, and under it is the circuit from above, where the story happens. Overtakes on a map are thin white trails of light, never a fan of team colours. The two drivers' screen fills the screen like every other. Every map scene that runs with the scroll says its words in one dark panel at the foot: the lap, one large figure where there is one (the driver's place with its steps through the race, or a count), the title and one sentence. Nothing else is written on the map but the names of the cars. A climb adds a dot per pass and the driver's car. Within one lap the car reaches each pass where it happened; over many laps it drives a lap or two, calmly, and each dot appears as the car drives over its place. The panel's chart runs over the whole race, so it grows from scene to scene. Where data lies on the map, the picture loses most of its colour and light, so that the only colour left is the data; only the first screen shows the place at full colour. A map names one thing at a time: the newest place, the two cars, or two or three points. Titles are large only on the first screen, the climb's place number, the close-up of the turning point and the result; every other screen uses the smaller heading. On a tall screen the picture is turned a quarter to the left, and names stay upright. `lib/sky.ts` holds the camera and the placing of names.

`road` and `tyres` are older scenes no story uses now. They stay for races that need them.

## Nothing moves under the pointer

Where pointing at something changes the words beside it (the order chart), every part keeps the room of its longest text and the chart hangs from the top. Otherwise the chart slides away under the pointer and the page flickers between two drivers.

## Words

Plain English for someone who has never watched Formula 1. Every number comes from the timing data, or the notes at the end say where it is from.

A story runs in the order things happened, and never goes back to the start. Each scene ends where the next begins. A title says what happened with a number or a place in it ("Lap 28: second to sixth", "26 km/h faster"), never a line that would fit any race. Each question is asked once on the site, its answers are about that race, and the reply says how far off the reader was. Only what the records hold: no guesses about what a driver did or felt.

- A duel picture is shown up to three times its width, so it is kept at 5440 pixels wide as two files, `-l` and `-r` (`halves: true`). They are the old picture enlarged in two overlapping halves and joined by `design/shots/join_halves.py`; the road must stay exactly where it was.
