'use strict';
// Start van de app

/* 96 zonder internet */
addEventListener('offline', () => toast('Geen internet. Zoeken werkt nog, maar opslaan en Claude mogelijk niet.'));
boot();
loadFoods();
runShortcut();
