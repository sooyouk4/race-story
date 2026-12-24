# Race Story

A website that replays the 2026 Formula 1 season from timing data. Four races are told in full as you scroll, and any of the 23 races can be replayed on its circuit while you follow one driver.

**Live site:** https://race-story.vercel.app

## Overview

I follow Formula 1, and in 2026 I went to the Las Vegas Grand Prix. I wanted to use race data to recreate the moments that make a race exciting, for people who do not watch the sport.

I designed the site, chose what each race story is about and directed the visuals. Claude Code wrote all of the code. See [AI-assisted development](#ai-assisted-development).

## Interactive race stories

Each full story is built on one event, and it is not always the win.

| Race | What the story is about |
| --- | --- |
| Las Vegas | 352 overtakes |
| Monza | Kimi Antonelli starts 19th and wins by 3.9 seconds |
| Budapest | Oscar Piastri leads 25 laps, is hit by a slower car on lap 38 and stops on lap 56 |
| Abu Dhabi | Max Verstappen takes the lead on lap 57 of 58 |

Every race also has a result page and a replay. In a replay you pick a driver, guess where they finish and then watch the race on the circuit.

## Data sources and processing

The timing data comes from Formula 1's live timing, read with [FastF1](https://github.com/theOehrly/Fast-F1) and [OpenF1](https://openf1.org) and processed with the Python scripts in `data/`.

| Path | What it holds |
| --- | --- |
| `data/` | Scripts that fetch the timing records and build the replay and story files |
| `races/<race>/` | One folder per race: its configuration, the processed `race.json` and, for the four full stories, the story itself |
| `app/`, `components/`, `lib/` | The Next.js site |
| `public/` | The pictures and films the site uses |

The raw timing records are not in this repository because they are not mine to republish. They can be fetched again with `data/export.py` and `data/openf1.py`.

## Overtake detection

Formula 1 reported 352 overtakes in Las Vegas. The map in the story shows 283.

I could not find how Formula 1 counts, so I set my own rule. The map counts a pass when two cars swap places, stay swapped for two seconds and can be located on the circuit. It leaves out places gained in the pits or behind the safety car. The story shows both numbers and explains the rule behind the lower one.

## Data limitations

- From about lap 15, the Hungarian race records around 26 new positions a lap, where a normal lap has about 320. Those cars are placed from the official end of each lap and the positions that agree with it. To test this, the same data was removed from the Monza race and the rebuilt positions were compared with the real ones. They were about 9 meters apart.
- The first Monza replay ran the circuit in the wrong direction because one axis of the position data had been flipped. The driving direction is now checked for every circuit.
- The data does not record which side of the track a car is on. In the two overtakes seen from above, that part is drawn.
- Nineteen races have a result page and a replay but no full story.
- A script reads each replay file back and compares the order at the end with the official result.

## AI-assisted development

Race Story was my first project where I used Claude Code to generate the entire codebase: the Next.js site and the Python scripts that process the timing data. I focused on product decisions, visual direction, interaction design and reviewing each result.

Some of the results I sent back:

| Initial output | My revision |
| --- | --- |
| A Las Vegas story about whether the leader could stay in front | A story about the 352 overtakes |
| Copy full of terms like virtual safety car | Plain words that work for someone who has never watched a race |
| Cars drawn as dots, then as drawings | Photoreal cars seen from above |
| A front page that opened on a chart of the season | An opening on film, with the charts lower down |

The pictures and films of cars were generated with Higgsfield. The film on the front page is one I recorded at the Las Vegas Grand Prix.

## Local setup

Make sure Node.js and npm are installed.

```bash
git clone https://github.com/sooyouk4/race-story.git
cd race-story
npm install
npm run dev
```

Then open:

```text
http://localhost:3000
```

The site runs from the processed files in `races/`. The Python scripts in `data/` are only needed to fetch and rebuild the data.

## Credits and acknowledgments

- Timing data: Formula 1 live timing, through [FastF1](https://github.com/theOehrly/Fast-F1) and [OpenF1](https://openf1.org)
- Code: written by Claude Code
- Pictures and films of cars: generated with Higgsfield

Race Story is a personal project and is not affiliated with Formula 1.

## Author

**Sooyoung Kim**
University of California, Berkeley
