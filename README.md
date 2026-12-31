# Geo Practice

A game that shows you a photo and asks where it was taken. You put a pin on the map, and then it explains which clues give the place away: the number plates, the letters on a sign, the lines on the road.

**[Play it here](https://shkrelinuri.github.io/geo/)**

![A photo from a street and the map with a pin](docs/game.webp)

![The answer, with the distance and the clues](docs/answer.webp)

## What it does

- A daily game with the same five places for everyone, and practice games with the places you have seen least
- Points for distance: 5,000 within 50 km, about half of that at 1,400 km
- Three hints for each photo. A hint tells you where to look, not what it means, and costs 500 points
- After the guess: the real place, your distance and what every clue means
- The places you missed come back in their own game
- Progress for each part of the world
- One minute for each photo, if you want it harder
- Your own photos: it reads the location saved inside, hides it, and lets you or a friend guess

There are 35 places in 34 countries. Everything is in the page, so there is no account and no server. Your photos and results stay on your device.

## How it works

Plain JavaScript without a build step. Leaflet draws the map.

```
js/geo.js       distance, points, country under a pin, location inside a photo
js/game.js      which places come next, progress, days in a row
js/places.js    the photos, their clues and the guide
js/map.js       the map and the photo viewer
js/app.js       the screens
data/world.js   country borders
test/           tests for the rules and for every place
```

- **The map has no names on it,** because they would be too much help. It is drawn from border data in the repo, so it needs no map service.
- **Borders that cross the date line,** as in Russia and Fiji, go on past 180° instead of drawing a line around the world.
- **The location in a photo** is read from the bytes of the JPEG on the device. Nothing is uploaded.
- **Every place is tested:** the coordinates must be inside the country it names, and a hint may not contain the name of the country.

## Run it

```sh
npm start    # http://localhost:8000
npm test
```

The first version was a Python tool for your own photos. This one does the same in the browser.

## Photos and data

The photos are from Wikimedia Commons, made smaller, under the Creative Commons licence of each photographer. Names, licences and links are in `js/places.js`, under every answer and on the page "Photos and map". Borders are from [Natural Earth](https://www.naturalearthdata.com) through [world-atlas](https://github.com/topojson/world-atlas). They show who controls a place, not who claims it.

## Author

Built by [Nuri Shkreli](https://shkrelinuri.github.io/portfolio/) ([shkrelinuri](https://github.com/shkrelinuri)), backend and web developer in Tirana, Albania.
