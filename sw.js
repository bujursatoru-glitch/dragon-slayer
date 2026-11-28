/* The previous version of the game registered "sw.js". It now loads the same
   service worker as "service-worker.js", so older copies of the page update
   cleanly instead of keeping a second, outdated worker. */
importScripts('./service-worker.js');
