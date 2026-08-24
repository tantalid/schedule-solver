COI service worker
==================

The file public/coi-serviceworker.js is copied from the coi-serviceworker npm
package by the postinstall script:

  npm run postinstall

It runs automatically after npm install. If the file is missing, run:

  npm run postinstall

Then load /coi-serviceworker.js from index.html so SharedArrayBuffer / WASM
threads work under Cross-Origin Isolation.
