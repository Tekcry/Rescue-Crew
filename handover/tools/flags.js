// How the picture scripts start the browser. A machine with a graphics card uses it; SOFT=1 draws in software (cloud machines have no card).
module.exports = process.env.SOFT ? ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist', '--enable-gpu', '--enable-gpu-rasterization'];
