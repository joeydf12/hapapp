'use strict';
// Engelse menu's en knoppen

/* 92 Engels (menu's en knoppen) */
const EN = {
  Dagboek: 'Diary',
  Inzichten: 'Insights',
  Gewicht: 'Weight',
  Ik: 'Me',
  Vandaag: 'Today',
  Gisteren: 'Yesterday',
  Morgen: 'Tomorrow',
  Ontbijt: 'Breakfast',
  Lunch: 'Lunch',
  Avondeten: 'Dinner',
  Tussendoor: 'Snack',
  Eiwit: 'Protein',
  Koolhydraten: 'Carbs',
  Vet: 'Fat',
  Eten: 'Food',
  Doel: 'Goal',
  Foto: 'Photo',
  Ideeën: 'Ideas',
  Coach: 'Coach',
  Schatten: 'Estimate',
  Toevoegen: 'Add',
  Barcode: 'Barcode',
  'Typ/zeg': 'Type/speak',
  'Snel kcal': 'Quick kcal',
  Recent: 'Recent',
  Vaak: 'Often',
  Favorieten: 'Favourites',
  'Mijn producten': 'My foods',
  Klaar: 'Done',
  Bewaar: 'Save',
  'Voeg toe': 'Add',
  Annuleer: 'Cancel',
  Terug: 'Back',
  Verwijder: 'Delete',
  Water: 'Water',
  Beweging: 'Activity',
  Invullen: 'Fill in',
  Instellingen: 'Settings',
  Weekdoelen: 'Weekly goals',
  'Mijn doel': 'My goal',
  'Eigen producten': 'Own foods',
  'Nieuw recept': 'New recipe',
  Vakantiestand: 'Holiday mode',
  Kalender: 'Calendar',
  Boodschappen: 'Shopping list',
  Weekmenu: 'Week menu',
  Voorraadkast: 'Pantry',
  Prullenbak: 'Trash',
  Instellen: 'Set',
  Calorieën: 'Calories',
  Maten: 'Measurements',
  Wegen: 'Weigh',
  'Weeg vandaag': 'Weigh today',
  'kcal over': 'kcal left',
  'kcal boven doel': 'kcal over goal',
  'Portie kiezen': 'Choose portion',
  Aanpassen: 'Edit',
  Meer: 'More',
  'Meerdere regels': 'Multiple entries',
  Recepten: 'Recipes',
  'Nog geen eten ingevoerd': 'No food logged yet',
  'Eten toevoegen': 'Add food',
};
function english(root) {
  if (pref().lang !== 'en') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const t = n.nodeValue.trim();
    if (EN[t]) n.nodeValue = n.nodeValue.replace(t, EN[t]);
  }
}
