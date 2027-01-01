# Billie Boilover

An original side-scrolling pixel-art platform game for phones and computers. You are Billie, a tin tea billy who hovers on steam and puffs critters up into balloons you can bounce on. Turn every signal green so the night train can run again.

There is a walkable world map, 8 levels including a boss, and 21 opals to find.

![Screens from the game](<Billie Boilover screens.png>)

## Play

Open `Billie Boilover.html` in a browser. It is one file and needs nothing else.

| | Phone | Keyboard |
|---|---|---|
| Move | Left and right buttons | Arrow keys, or A and D |
| Jump | Big button, hold to go higher | Space |
| Hover | Press and hold jump again in the air | Press and hold Space again in the air |
| Puff steam | Steam button | X |
| Walk the map | Direction buttons | Arrow keys, or W, A, S and D |
| Enter a level | Big button | Space |
| Pause | Pause button, top right | Esc or P |
| Sound on or off | Pause screen | M |

Progress is saved on the device. To move it to another copy, use the code on the pause screen.

## What is in here

- `src/`: the game's source
- `Billie Boilover.html`: the finished game, built from `src/`
- `phone-app/`: the same game set up for a phone's Home Screen and offline play. It has to be served from an https address, and its offline mode has only been tested in simulation.
- `docs/`: a copy of `phone-app/`, which GitHub Pages serves as the game's web page
- `tools/`: the phone app builder and the tests

## Rebuild

With Node.js installed, run these in this folder:

```
node build.js
node tools/build-phone-app.js
cp -r phone-app/. docs/
```

`build.js` needs nothing else. The phone app builder and most of the tests need the `@napi-rs/canvas` package, and the scripts look for it in `/opt/node-tools/node_modules/`. If yours is somewhere else, change that path in `tools/build-phone-app.js`, `tools/stage.js` and `tools/sheet.js`.

## Test

Build first, then run these from inside `tools/`. Some of them save pictures in `/tmp/shots`.

```
mkdir -p /tmp/shots
node playall.js
node finishtest.js
node uitest.js
```
