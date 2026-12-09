# Town and Quiz (archived)

The first two games of slice wrapped 2026: the pixel / 3D toy town you walk around, and the quiz that guesses your year.
Taken out of the prototype on 9 Dec 2026 ("remove town and quiz, from the proto.. archive it"). Nothing here is built or served.
They last ran at commit 1a78ecf.

Files sit at the paths they had, under this folder. To bring a game back: move `src/` and `public/` back to the project root
(the archived `data.js` holds only the town's and the quiz's data: put it back above the settings in `src/pods/recap/data.js`),
restore the old `RecapGame.jsx` over the small one, and add the Town / Quiz chips and rows back to `RecapDebug.jsx`
(`git show 1a78ecf:src/pods/recap/RecapDebug.jsx`), with `style`, `pages`, `tags` and `count` back in the settings' DEFAULTS.
