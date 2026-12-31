// The photos, where they were taken, and what gives the place away.
// Each clue is [where to look, what it tells you]. Only the first half is shown as a hint.
(function (root) {
  const C = 'https://commons.wikimedia.org/wiki/File:';
  const place = (id, name, country, region, lat, lng, author, licence, file, clues) =>
    ({ id, name, country, region, lat, lng, author, licence, source: C + encodeURIComponent(file.replace(/ /g, '_')), photo: `photos/${id}.webp`, clues });

  const PLACES = [
    place('iceland', 'Mýrdalur, Iceland', 'Iceland', 'Europe', 63.45426, -19.05577, 'Jakub Hałun', 'CC BY 4.0', 'Route 1 in Mýrdalshreppur municipality, Iceland, 20240720 0909 2856.jpg', [
      ['Count the trees', 'There are only a few planted groups. Iceland has very little natural forest.'],
      ['Look at the roofs of the farms', 'White farms with red roofs, far apart, are common in the Icelandic countryside.'],
      ['Look at the rock on the hills', 'Dark, loose volcanic rock shows through the grass.'],
    ]),
    place('kyoto', 'Kyoto, Japan', 'Japan', 'Asia', 35.005463, 135.774505, 'Basile Morin', 'CC BY-SA 4.0', 'Wooden and bamboo facades of dwellings with sudare in a cobbled street of Gion, perspective effect with vanishing point, Kyoto, Japan.jpg', [
      ['Look at the bottom of the walls', 'Curved bamboo screens protect the walls from splashes. You see them a lot in the old streets of Kyoto.'],
      ['Look at the upper windows', 'They are covered with hanging bamboo blinds, called sudare.'],
      ['Look at the far end of the street', 'The sign has Chinese characters, which Japanese uses too. With this wood and bamboo, it is Japan.'],
    ]),
    place('havana', 'Havana, Cuba', 'Cuba', 'Americas', 23.13692814, -82.35888297, 'Fraganda', 'CC BY-SA 4.0', 'National-Capitol-and-classic-cars-in-Havana-Cuba-225-031-061A.jpg', [
      ['Look at the cars', 'American cars from the 1950s are still working taxis in Cuba.'],
      ['Look at the dome', 'It looks like the Capitol in Washington, but this is El Capitolio in Havana.'],
      ['Look at the trees', 'Tall palms like these rule out Washington.'],
    ]),
    place('bangkok', 'Bangkok, Thailand', 'Thailand', 'Asia', 13.741287, 100.50832, 'Marcin Konsek', 'CC BY-SA 4.0', '2016 Bangkok, Dystrykt Samphanthawong, Ulica Yaowarat, Uliczne jedzenie (01).jpg', [
      ['Look at the red letters on the right', 'Rounded letters with small loops are Thai.'],
      ['Look at the red letters on the left', 'Chinese characters next to Thai. This is Yaowarat, the Chinatown of Bangkok.'],
      ['Look at the food', 'Fried spring rolls are sold on the street in much of Southeast Asia, so this only gives you the region.'],
    ]),
    place('hanoi', 'Hanoi, Vietnam', 'Vietnam', 'Asia', 21.03706625, 105.84931497, 'Jakub Hałun', 'CC BY 4.0', 'Street seller of fingered citrons in Old Town of Hanoi, 20240204 1335 5772.jpg', [
      ['Look at the number plates', 'They start with 29, one of the numbers for Hanoi. Other cities have their own.'],
      ['Look under the fruit stand', 'A conical hat made of leaves, the Vietnamese nón lá.'],
      ['Look at the red decorations', 'They are for Tết, the Vietnamese New Year. The photo is from early February.'],
    ]),
    place('new-york', 'New York, United States', 'United States of America', 'Americas', 40.76772833, -73.97906, 'Mike Peel', 'CC BY-SA 4.0', 'At New York City 2024 251.jpg', [
      ['Look at what is waiting in line', 'Horse carriages like these wait at the south end of Central Park.'],
      ['Look at the trees and the wreath', 'Bare trees at Christmas mean the northern half of the world, and not a warm part of it.'],
      ['Look at the road', 'A wide street right next to a big park with paths and lamps, so you are in a city.'],
    ]),
    place('monument-valley', 'Monument Valley, United States', 'United States of America', 'Americas', 37.101652, -109.990593, 'King of Hearts', 'CC BY-SA 4.0', 'Forrest Gump Point Monument Valley November 2018 001.jpg', [
      ['Look at the lines on the road', 'Yellow in the middle and white at the sides is typical for North America.'],
      ['Look at the small green sign', 'It is a mile marker, used along roads in the United States.'],
      ['Look at the rocks', 'Red towers with flat tops belong to the Colorado Plateau, between Utah and Arizona.'],
    ]),
    place('london', 'London, United Kingdom', 'United Kingdom', 'Europe', 51.538655, -0.142475, 'Isochrone', 'CC BY-SA 2.0', '168 bus on Camden High Street, May 2021.jpg', [
      ['Look at the side of the road', 'The bus is on the left. In Europe only the United Kingdom, Ireland, Malta and Cyprus drive there.'],
      ['Look at the bus', 'Red double-deckers with a ring and bar on the front belong to London.'],
      ['Read the bus stop', 'It says Camden Town Station.'],
    ]),
    place('helsinki', 'Helsinki, Finland', 'Finland', 'Europe', 60.168064, 24.953611, 'Óðinn', 'CC BY-SA 2.5 CA', 'Katariinankatu.jpg', [
      ['Read the blue sign', 'UUSI KAUPUNKI. Double vowels and many Ks and Us are typical for Finnish.'],
      ['Look at the ground', 'Tram tracks in the stones. In Finland that leaves very few cities.'],
      ['Look at the houses', 'Pale colours on a base of granite, as in many cities around the Baltic Sea.'],
    ]),
    place('tbilisi', 'Tbilisi, Georgia', 'Georgia', 'Asia', 41.687089, 44.809631, 'Bernard Gagnon', 'CC BY 4.0', 'Botanikuri Street, Tbilisi.jpg', [
      ['Look at the top line of the sign', 'These round letters are the Georgian alphabet. Hardly any other country uses it on signs.'],
      ['Look at the sign № before the number', 'It is common in countries that were part of the Soviet Union.'],
      ['Read the name', 'Botanical Street leads to the botanical garden in the old part of Tbilisi.'],
    ]),
    place('kathmandu', 'Kathmandu, Nepal', 'Nepal', 'Asia', 27.703425, 85.311622, 'Chainwit.', 'CC BY-SA 4.0', 'A building on a street towards Kathmandu Durbar Sq.jpg', [
      ['Look at the red fence', 'Small temples with stacked roofs and the eyes of Buddha. You find both all over Kathmandu.'],
      ['Look at the letters on the shops', 'Letters hanging from a line are Devanagari, used for Nepali and Hindi.'],
      ['Read the small print on the left', 'The yellow sign has the address: New Road, Kathmandu.'],
    ]),
    place('chinchero', 'Chinchero, Peru', 'Peru', 'Americas', -13.38985833, -72.04637778, 'GeraldFoster', 'CC BY-SA 4.0', 'Chinchero Cusco2 0.jpg', [
      ['Look at the steps in the hill', 'Wide farming terraces held by stone walls. The Inca built them all over the Andes.'],
      ['Look at the wall on the right', 'The stones have different shapes but fit together, as in other Inca places near Cusco.'],
      ['Look at the mountains', 'High and steep, but still green. That fits the Andes close to the equator.'],
    ]),
    place('amsterdam', 'Amsterdam, Netherlands', 'Netherlands', 'Europe', 52.369673, 4.897353, 'Dietmar Rabich', 'CC BY-SA 4.0', 'Amsterdam (NL), Brücke am Kloveniersburgwal -- 2015 -- 7254.jpg', [
      ['Look at the railing of the bridge', 'Bicycles everywhere, locked to the bridge over a canal.'],
      ['Look at the houses', 'Tall and narrow with decorated tops, built along the canals in the 1600s and 1700s.'],
      ['Look at the top of the tower', 'A flag in red, white and blue lines: the Netherlands.'],
    ]),
    place('st-petersburg', 'Saint Petersburg, Russia', 'Russia', 'Europe', 59.91764722, 30.34573056, 'Florstein', 'CC BY-SA 4.0', 'Borovaya Street SPB.jpg', [
      ['Look at the posters on the right', 'The letters are Cyrillic. МАНГО ТЕЛЕКОМ is a Russian phone company.'],
      ['Look at the corners of the houses', 'Thick drainpipes that end just above the pavement are easy to spot in Saint Petersburg.'],
      ['Look at the height of the houses', 'Long rows of yellow and pink houses, all almost the same height.'],
    ]),
    place('dubai', 'Dubai, United Arab Emirates', 'United Arab Emirates', 'Asia', 25.2674, 55.30235278, 'Alberto-g-rovi', 'CC BY-SA 3.0', 'Dubai creek-2011 (7).JPG', [
      ['Look at the flags', 'Red at the side, then green, white and black: the United Arab Emirates.'],
      ['Look at the boats', 'Open wooden boats called abras carry people across Dubai Creek.'],
      ['Look at the sign on the left', 'The writing is Arabic.'],
    ]),
    place('singapore', 'Singapore', 'Singapore', 'Asia', 1.282065, 103.848492, 'Marcin Konsek', 'CC BY-SA 4.0', '2016 Singapur, Chinatown, Ulica Telok Ayer, Domy-sklepy (04).jpg', [
      ['Look at the houses', 'Shophouses: narrow, colourful, with shutters and a covered walk below. Singapore and Malaysia have many.'],
      ['Look at the number plates', 'Cars in Singapore have plates that start with S.'],
      ['Look at the edge of the road', 'Double yellow lines and a very clean street, with signs in English and Chinese.'],
    ]),
    place('rio', 'Rio de Janeiro, Brazil', 'Brazil', 'Americas', -22.952323, -43.169443, 'Donatas Dabravolskas', 'CC BY-SA 4.0', 'Guarda-corpo da Avenida Portugal - Rio de Janeiro - 20220923024517.jpg', [
      ['Look at the pavement on the bridge', 'Waves and a compass made of black and white stones. The Portuguese brought this to Brazil.'],
      ['Look for the yellow cars', 'Taxis in Rio de Janeiro are yellow.'],
      ['Look at the trees and the water', 'Thick green trees next to calm water, so a warm and wet coast.'],
    ]),
    place('cairo', 'Cairo, Egypt', 'Egypt', 'Africa', 30.0507, 31.2612, 'Hatem Moushir', 'CC BY-SA 4.0', 'Muizz street, photo by Hatem Moushir 31.jpg', [
      ['Look at the panel in the middle of the shop', 'Wings and figures from ancient Egypt.'],
      ['Look at the big metal crescents', 'They are tops for mosques, made and sold in the old city of Cairo.'],
      ['Look at the sign on the left', 'Arabic writing. It names al-Muizz, the main street of old Cairo.'],
    ]),
    place('cartagena', 'Cartagena, Colombia', 'Colombia', 'Americas', 10.42078611, -75.54563333, 'Bernard Gagnon', 'CC BY-SA 4.0', 'Calle de Carretero, Getsemaní, Cartagena.jpg', [
      ['Look at the number under the name', 'Calle 29. Most streets in Colombia have numbers, also when they have an old name.'],
      ['Look at the wall', 'Very bright paint is typical for old Spanish towns around the Caribbean.'],
      ['Read the small word at the top', 'Getsemaní is an old neighbourhood of Cartagena.'],
    ]),
    place('santorini', 'Emporio, Santorini, Greece', 'Greece', 'Europe', 36.35862667, 25.445385, 'Norbert Nagel', 'CC BY-SA 3.0', '07-17-2012 - Emborio - Emporio - Santorini - Greece - 11.jpg', [
      ['Look at the tower behind the arch', 'A thin white wall with openings for the bells, as on the Greek islands.'],
      ['Look at the walls', 'Thick, with round edges and tiny windows, to keep out the sun and the wind.'],
      ['Look at the sky and the light', 'Hard sun and hardly any plants. Think of a dry island.'],
    ]),
    place('zanzibar', 'Stone Town, Zanzibar, Tanzania', 'Tanzania', 'Africa', -6.164872, 39.187797, 'Timothy A. Gonsalves', 'CC BY-SA 4.0', 'Narrow Street Stone Town Zanzibar Oct26 A7CR 14422.jpg', [
      ['Look at the balcony', 'Carved wood in an Indian style. Traders brought it to the coast of East Africa.'],
      ['Look at the roofs', 'Sheets of metal that reach far over the street, against heavy rain and sun.'],
      ['Look at the walls', 'White walls in narrow lanes. In Stone Town they are built from coral stone.'],
    ]),
    place('cape-town', 'Cape Town, South Africa', 'South Africa', 'Africa', -33.920993, 18.414642, 'Dietmar Rabich', 'CC BY-SA 4.0', 'Cape Town (ZA), Wale Street -- 2024 -- 3544.jpg', [
      ['Look at the number plate of the silver car', 'It starts with CA, for Cape Town.'],
      ['Look at the houses', 'Flat roofs, white borders and strong colours: the Bo-Kaap neighbourhood.'],
      ['Look at the windows', 'Metal bars on doors and windows are very common in South Africa.'],
    ]),
    place('fiordland', 'Fiordland, New Zealand', 'New Zealand', 'Oceania', -44.765012, 167.990694, 'Krzysztof Golik', 'CC BY-SA 4.0', 'State Highway 94 in Fiordland National Park.jpg', [
      ['Look at the yellow sign in the bend', 'Black arrows on yellow with a speed for the bend. New Zealand and Australia use these.'],
      ['Look at the valley', 'Glaciers cut these steep walls, so it is not Australia.'],
      ['Look at the plants', 'Thick, dark green bush grows right up to the snow.'],
    ]),
    place('hong-kong', 'Hong Kong', 'Hong Kong', 'Asia', 22.32472167, 114.17220333, 'Ralf Roletschek', 'CC BY 3.0', '13-08-11-hongkong-50mm-38.jpg', [
      ['Compare the Chinese on the yellow banner', 'It uses traditional characters. Mainland China uses the simple ones, as in the name of the company.'],
      ['Look at the small signs', 'Chinese and English together, as on official signs in Hong Kong.'],
      ['Read the parking sign', '“Except General Holidays” is what Hong Kong calls its public holidays.'],
    ]),
    place('seoul', 'Seoul, South Korea', 'South Korea', 'Asia', 37.582485, 126.98395, 'Basile Morin', 'CC BY-SA 4.0', 'Bukchon-ro 11-gil street with hanok houses in Bukchon Hanok Village Seoul.jpg', [
      ['Look at the ends of the roof', 'Grey tiles with a round white end. These are hanok, traditional Korean houses.'],
      ['Look at the walls', 'Stone blocks below and patterns in brick above, also typical for hanok.'],
      ['Look at the street', 'Steep and very tidy. Seoul is built between hills.'],
    ]),
    place('namibia', 'Namib Desert, Namibia', 'Namibia', 'Africa', -23.43944444, 15.80734167, 'Hans Hillewaert', 'CC BY-SA 3.0', 'Tropic of Capricorn (Namibia).jpg', [
      ['Read the sign', 'The Tropic of Capricorn is at 23.4° south. Your pin has to be on that line.'],
      ['Look at the language', 'Only English. On that line this leaves southern Africa and Australia.'],
      ['Look at the ground', 'A desert of stones, almost without plants. In Africa it is driest on the west side.'],
    ]),
    place('marrakesh', 'Marrakesh, Morocco', 'Morocco', 'Africa', 31.62325, -7.976083, 'Petar Milošević', 'CC BY-SA 4.0', 'Arabian shepherd selling sheep in Ramadan month (street of Marrakesh).jpg', [
      ['Look at the colour of the wall', 'Marrakesh is called the red city, because its walls are made of pink earth.'],
      ['Look at the clothes', 'A wide, light robe over normal clothes, as men wear in Morocco.'],
      ['Look at the tree', 'An old olive tree. They need mild winters and dry summers, so think of the Mediterranean and North Africa.'],
    ]),
    place('negombo', 'Negombo, Sri Lanka', 'Sri Lanka', 'Asia', 7.21006041, 79.83487469, 'Steffen Schmitz', 'CC BY-SA 4.0', 'Negombo, Main Street 25, 2025-07 CN-01.jpg', [
      ['Look at the back of the jeep', 'The plate is yellow. Sri Lanka has white plates at the front and yellow ones at the back.'],
      ['Read the board in front of the house', 'Club Ceylon. Ceylon is the old name of Sri Lanka.'],
      ['Look at the far left', 'A green three-wheeler, the most common taxi here.'],
    ]),
    place('ulaanbaatar', 'Ulaanbaatar, Mongolia', 'Mongolia', 'Asia', 47.916471, 106.916016, 'Marcin Konsek', 'CC BY-SA 4.0', 'Ulica w centrum Ułan Bator 02.JPG', [
      ['Look at the number plates', 'The letters start with УБ, for Ulaanbaatar.'],
      ['Read the blue poster', 'Голомт Банк. The letters are Cyrillic, but it is not Russian. Mongolian uses them too.'],
      ['Look at who is driving the first car', 'The driver sits on the right, though people drive on the right. Mongolia buys many used cars from Japan.'],
    ]),
    place('vancouver', 'Vancouver, Canada', 'Canada', 'Americas', 49.28123333, -123.120055, 'Xicotencatl', 'CC BY-SA 4.0', 'Granville Street 02.JPG', [
      ['Look above the street', 'Double wires for trolleybuses. Only a few cities in North America still have them.'],
      ['Read the neon signs', 'Orpheum and Vogue are two old theatres on Granville Street.'],
      ['Read the building at the end', 'Chateau Granville. The street name is on more than one sign.'],
    ]),
    place('accra', 'Accra, Ghana', 'Ghana', 'Africa', 5.55773597, -0.18241831, 'Matti Blume', 'CC BY-SA 4.0', 'Oxford Street, Korle-Klottey (P1090853).jpg', [
      ['Read the black board', 'It lists Accra, Tema, Kumasi and Takoradi, all cities in Ghana.'],
      ['Look at the number plate of the white car', 'G is for Greater Accra, and the last two numbers are the year.'],
      ['Look at the edge of the road', 'Small shops made of wood and metal, painted by phone companies, as in much of West Africa.'],
    ]),
    place('valparaiso', 'Valparaíso, Chile', 'Chile', 'Americas', -33.04418278, -71.63064611, 'Till Niermann', 'CC BY 3.0', 'Templeman y Almirante Montt, Valparaíso.jpg', [
      ['Look at the right edge', 'White, red and a blue corner with a star: the flag of Chile.'],
      ['Look at the street', 'Steep hills that fall down to a big harbour.'],
      ['Look at the parking sign', 'A crossed E, for estacionar, is used in Latin America. Most of Europe has no letter on it.'],
    ]),
    place('jaipur', 'Jaipur, India', 'India', 'Asia', 26.926246, 75.826977, 'Jakub Hałun', 'CC BY-SA 4.0', '20191218 Jaipur, Gate, Tulsi Marg Street, 1120 9108.jpg', [
      ['Look at the gate', 'Painted flowers and small balconies in the style of Rajasthan.'],
      ['Look above the arch', 'A small red picture of Ganesha, a Hindu god who protects doors.'],
      ['Look at the number plate on the left', 'Yellow plates are for taxis in India.'],
    ]),
    place('tirana', 'Tirana, Albania', 'Albania', 'Europe', 41.32771663, 19.8195019, 'Steffen Schmitz', 'CC BY-SA 4.0', "Tirana, Xhamia e Et'hem Beut, 2024-10 CN-02.jpg", [
      ['Look at the wall above the arches', 'Painted plants on the outside of a mosque are rare. The best known are in Albania and North Macedonia.'],
      ['Look at the roof and the arches', 'A wide wooden roof over a row of columns, from the time of the Ottomans in the Balkans.'],
      ['Look behind it', 'A big new hotel right next to an old mosque. This is Skanderbeg Square.'],
    ]),
    place('bergen', 'Bergen, Norway', 'Norway', 'Europe', 60.39766667, 5.32072222, 'Pudelek (Marcin Szala)', 'CC BY-SA 4.0', 'Bergen - Torget panorama.jpg', [
      ['Look at the houses on the left', 'Tall houses with pointed roofs along the harbour, as in the old trading towns of northern Europe.'],
      ['Look behind the town', 'Mountains start right behind the harbour. That rules out Germany, Denmark and the Netherlands.'],
      ['Look at the sky', 'Grey clouds in summer. Bergen is one of the rainiest cities in Europe.'],
    ]),
  ];

  const GUIDE = [
    ['Side of the road', ['Cars drive on the left in the United Kingdom, Ireland, Cyprus, Malta, India, Japan, Thailand, Indonesia, Australia, New Zealand and most of southern and eastern Africa.', 'A wheel on the “wrong” side often means used cars from Japan, as in Mongolia, Georgia and Myanmar.']],
    ['Road lines', ['Yellow in the middle is typical for the Americas. White in the middle is typical for Europe.', 'Yellow lines at both sides of the road are common in South Africa and its neighbours.']],
    ['Writing', ['Thai has small loops. Korean has circles and straight lines. Japanese mixes Chinese characters with simple, curved ones.', 'Cyrillic is not only Russian. і and ї point to Ukraine, ћ and ђ to Serbia, ө and ү to Mongolia.', 'Letters with their own country: Georgian, Armenian, Greek (with Cyprus) and Hebrew.', 'ë and ç together, with words like “rruga”, are Albanian.']],
    ['Number plates', ['Long plates with a blue strip at the left are from the European Union, or from a country that copies it.', 'The United Kingdom and Sri Lanka have yellow plates at the back. The Netherlands and Luxembourg have yellow at both ends.', 'Many countries start with a code for the city, so one plate can be enough.']],
    ['Plants and weather', ['Birch and spruce mean the north. Olive and cypress mean the Mediterranean. Red earth with green palms means the tropics.', 'Bare trees in a photo from December mean the northern half of the world.']],
    ['Sun', ['North of the tropics the midday sun is in the south, so shadows point north. South of the tropics it is the other way round.', 'Very short shadows at midday mean you are close to the equator.']],
    ['Before you start', ['Is it a real photo of the place, or a photo of a screen? Look for a frame, dots or reflections.', 'Look for a name in a corner, a shop window or a web address. An ending like .cl or .gh gives the country.']],
  ];

  Object.assign(root, { PLACES, GUIDE });
  if (typeof module === 'object') module.exports = { PLACES, GUIDE };
})(globalThis);
