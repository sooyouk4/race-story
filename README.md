# Race Story

Race Story is an interactive website I designed to replay the 2026 Formula 1 season using race timing data. You can follow a driver through a race, see how their position changed each lap, or scroll through one of four race stories.

[Live website](https://race-story.vercel.app/) · [Las Vegas story](https://race-story.vercel.app/2026-las-vegas) · [Case study](https://sooyoungkim.vercel.app/work/race-story)

## What the Website Does

- Replay all 23 races from the 2026 season and follow any driver who took part.
- Predict where a driver will finish before starting a replay.
- Compare starting positions, lap-by-lap positions, and final results.
- Explore the season results for each of the 25 drivers.
- Scroll through race stories from Monza, Budapest, Las Vegas, and Abu Dhabi.

## Project Background

I filmed the opening video on the homepage from the grandstand at the 2026 Las Vegas Grand Prix. I wanted to see how much of the race I could recreate with timing data and how to explain it to someone who had never watched Formula 1.

The first version of the Las Vegas story followed the race leader. What interested me most was how often the drivers passed each other, so I changed the story to show where those passes happened on the circuit.

## Race Data

The Python scripts use FastF1 to process timing and position data. The website uses the processed race files for the replays, charts, and interactive stories.

## Counting Overtakes

Formula 1 reported 352 overtakes in Las Vegas. The map in Race Story shows 283.

For a pass to appear on the map, two drivers have to switch positions, stay in that order for at least two seconds, and have enough position data to locate the pass. The count excludes positions gained during pit stops or behind the safety car.

I kept both figures in the story so readers can see how many passes the map actually shows.

## Replay Limitations

Some races have gaps in the position data. For the Hungarian Grand Prix, the replay uses the available position samples and the recorded order at the end of each lap to estimate where the cars were between samples.

The overhead illustrations also show cars passing side by side. Their lateral positions are illustrative.

## Tech Stack

- Next.js, React, and TypeScript
- Python and FastF1

## Running Locally

Install Node.js and npm, then run the following commands.

```bash
git clone https://github.com/sooyouk4/race-story.git
cd race-story
npm install
npm run dev
```

Open http://localhost:3000 in your browser. If that port is in use, follow the URL printed in your terminal.

The repository includes the processed race data. You only need Python and FastF1 if you want to work with the data processing scripts.

## AI-Assisted Development

Race Story was my first project where I used Claude Code to write the entire codebase, including the website and the Python scripts. I chose the focus of each story, designed the interactions, and reviewed the replays and visualizations as I worked through each version.

I used Higgsfield to generate the car images and videos. The opening video on the homepage is my own recording.

## Credits

The race stories include notes on the data, visuals, and audio. The engine sound comes from a recording of Formula 1 cars at Fuji in 2007 shared by Heigh-hoo on Freesound.

Race Story is an independent personal project and is not affiliated with Formula 1, the FIA, or any racing team.

## Author

[Sooyoung Kim](https://sooyoungkim.vercel.app/)  
University of California, Berkeley
