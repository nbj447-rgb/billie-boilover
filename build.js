// Joins the source files into one page that needs nothing else.
const fs = require('fs'), d = __dirname + '/src/';
const code = ['sim', 'levels', 'art', 'audio', 'map', 'main'].map(f => fs.readFileSync(d + f + '.js', 'utf8').replace(/^if \(typeof module.*$/m, '')).join('\n');
fs.writeFileSync(__dirname + '/Billie Boilover.html', fs.readFileSync(d + 'page.html', 'utf8').replace('/*CODE*/', () => code));
