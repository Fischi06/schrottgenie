/* Schrottgenie – Spieldaten
   Alles, was man zum Ausbalancieren anfassen möchte, steht hier.
   Texte immer als Paar [Deutsch, Englisch]. */
'use strict';

var Sprache = 'de';
const setzeSprache = s => { Sprache = s; };
function _(a, b) {
  if (Array.isArray(a)) return a[Sprache === 'en' ? 1 : 0];
  return Sprache === 'en' && b !== undefined ? b : a;
}

const Daten = (() => {

  /* ---------- Rohstoffe: Preise in €/kg, angelehnt an echte Schrottpreise (Dezember 2026) ---------- */
  const MATERIAL = {
    stahl:        { n: ['Stahlschrott', 'Scrap steel'],      p: 0.19,  f: '#9a5a38', roh: true, v: 0.16 },
    kunststoff:   { n: ['Kunststoff', 'Plastic'],            p: 0.22,  f: '#d8cdb4', roh: true, v: 0.14 },
    alu:          { n: ['Alu', 'Aluminium'],                 p: 1.50,  f: '#bcc7ce', roh: true, v: 0.18 },
    kupfer:       { n: ['Kupfer', 'Copper'],                 p: 9.20,  f: '#d0733a', roh: true, v: 0.24 },
    elektronik:   { n: ['Platinen', 'Circuit boards'],       p: 7.80,  f: '#3b8a57', roh: true, v: 0.26 },
    titan:        { n: ['Titan', 'Titanium'],                p: 6.50,  f: '#8f9bb0', roh: true, v: 0.22, ab: 1 },
    mondstaub:    { n: ['Sternenstaub', 'Star dust'],           p: 2.40,  f: '#a7a59f', roh: true, v: 0.20, ab: 2 },
    stahlballen:  { n: ['Stahlballen', 'Steel bales'],       p: 0.38,  f: '#6f7d88', v: 0.16 },
    granulat:     { n: ['Granulat', 'Plastic pellets'],      p: 0.98,  f: '#e9b23c', v: 0.18 },
    alubarren:    { n: ['Alubarren', 'Aluminium ingots'],    p: 2.75,  f: '#dfe6ea', v: 0.18 },
    kupferbarren: { n: ['Kupferbarren', 'Copper ingots'],    p: 14.20, f: '#e88a4a', v: 0.24 },
    edelmetall:   { n: ['Edelmetall', 'Precious metal'],     p: 940,   f: '#ffd24a', v: 0.30 },
    zwerg:        { n: ['Gartenzwerge', 'Garden gnomes'],    p: 13.50, f: '#d43f34', v: 0.30, stk: true },
    titanbarren:  { n: ['Titanbarren', 'Titanium ingots'],   p: 14.50, f: '#aebbd2', v: 0.22, ab: 1 },
    helium:       { n: ['Helium-3', 'Helium-3'],             p: 9800,  f: '#8fe3ff', v: 0.34, ab: 2, gramm: true },
  };
  const MATLISTE = Object.keys(MATERIAL);

  /* ---------- Wofür ein Teil gut ist ---------- */
  const TAG = {
    MOTOR:      { n: ['Motor', 'Motor'],           f: '#d9512c', h: ['etwas, das dreht', 'something that spins'] },
    ENERGIE:    { n: ['Energie', 'Power'],         f: '#e0a800', h: ['etwas mit Strom', 'something with juice'] },
    ARM:        { n: ['Arm', 'Arm'],               f: '#b5651d', h: ['etwas zum Greifen', 'something that grabs'] },
    HITZE:      { n: ['Hitze', 'Heat'],            f: '#e8502a', h: ['etwas Heißes', 'something hot'] },
    BEHAELTER:  { n: ['Behälter', 'Container'],    f: '#5b7f95', h: ['etwas, wo viel reinpasst', 'something roomy'] },
    DRUCK:      { n: ['Druck', 'Pressure'],        f: '#7b5ea7', h: ['etwas, das drückt', 'something that pushes'] },
    RAEDER:     { n: ['Räder', 'Wheels'],          f: '#4a4f57', h: ['etwas, das rollt', 'something that rolls'] },
    SENSOR:     { n: ['Sensor', 'Sensor'],         f: '#2f8f9d', h: ['etwas, das sieht oder hört', 'something that sees or hears'] },
    SAUGER:     { n: ['Sauger', 'Suction'],        f: '#8c6bb1', h: ['etwas, das saugt', 'something that sucks'] },
    MAGNET:     { n: ['Magnet', 'Magnet'],         f: '#c2334d', h: ['etwas, das anzieht', 'something attractive'] },
    ELEKTRONIK: { n: ['Elektronik', 'Electronics'], f: '#2e8b57', h: ['etwas, das denkt', 'something that thinks'] },
    KLINGE:     { n: ['Klinge', 'Blade'],          f: '#7d8a94', h: ['etwas Scharfes', 'something sharp'] },
  };

  const SELTEN = [
    { n: ['Gewöhnlich', 'Common'],   f: '#7a8691' },
    { n: ['Gut', 'Good'],            f: '#2f8a5b' },
    { n: ['Selten', 'Rare'],         f: '#2f6fd0' },
    { n: ['Legendär', 'Legendary'],  f: '#c98a00' },
  ];

  /* ---------- Teile: t Tempo, k Kraft, w Wärme, p Wert, r Reichweite (Arme), q Macke ---------- */
  const T = (tag, s, n, t, k, w, p, x) => Object.assign({ tag, s, n, t, k, w, p }, x || {});
  const TEILE = {
    waschmotor:   T('MOTOR', 0, ['Waschmaschinenmotor', 'Washing machine motor'], 1.0, 1.0, 1.0, 18, { q: 'schleudern', x: ['Kann nur zwei Dinge: Schonwaschgang und Schleudern.', 'Knows two moods: delicates and spin cycle.'] }),
    mopedmotor:   T('MOTOR', 0, ['Mopedmotor', 'Moped engine'], 1.35, 0.8, 1.2, 26, { x: ['Knattert. Riecht. Läuft.', 'Rattles. Smells. Runs.'] }),
    automotor:    T('MOTOR', 1, ['Automotor 1.2', 'Car engine 1.2'], 1.55, 1.5, 1.6, 120, { x: ['Hat 240.000 km und keine Fragen.', '240,000 km and no questions asked.'] }),
    traktormotor: T('MOTOR', 1, ['Traktormotor', 'Tractor engine'], 0.95, 2.4, 0.5, 190, { q: 'ewig', x: ['Langsam, stur, unkaputtbar.', 'Slow, stubborn, unbreakable.'] }),
    vacht:        T('MOTOR', 2, ['V8-Sportmotor', 'V8 sports engine'], 3.3, 2.3, 4.4, 900, { q: 'rot', x: ['Dreht bis in den roten Bereich. Bleibt dann dort.', 'Revs into the red. Then stays there.'] }),
    emotor:       T('MOTOR', 2, ['Elektromotor', 'Electric drive'], 2.5, 2.5, 0.6, 1100, { x: ['Leise, kühl und viel zu schade zum Einschmelzen.', 'Quiet, cool and far too good to melt.'] }),
    turbine:      T('MOTOR', 3, ['Flugzeugturbine', 'Jet turbine'], 5.6, 4.2, 5.2, 14000, { ab: 1, q: 'rot', x: ['Bitte Hüte festhalten.', 'Please hold on to your hats.'] }),
    ionen:        T('MOTOR', 3, ['Ionentriebwerk', 'Ion drive'], 8.5, 6.0, 1.2, 160000, { ab: 2, x: ['Schiebt sanft. Aber immer.', 'Pushes gently. But always.'] }),

    autobatterie: T('ENERGIE', 0, ['Autobatterie', 'Car battery'], 1.0, 1.0, 0.5, 15, { x: ['Hat noch Saft. Meistens.', 'Still has juice. Mostly.'] }),
    lkwbatterie:  T('ENERGIE', 1, ['Lkw-Batterie', 'Truck battery'], 1.3, 1.9, 0.8, 95, { x: ['Zwei Mann, vier Ecken.', 'Two people, four corners.'] }),
    solar:        T('ENERGIE', 1, ['Solarpanel', 'Solar panel'], 1.4, 1.4, 0.0, 110, { q: 'sonne', x: ['Arbeitet nur bei gutem Wetter.', 'Only works in good weather.'] }),
    aggregat:     T('ENERGIE', 2, ['Stromaggregat', 'Generator'], 2.3, 2.5, 2.2, 620, { x: ['Man hört es drei Straßen weiter.', 'You can hear it three streets away.'] }),
    eakku:        T('ENERGIE', 2, ['E-Auto-Akku', 'EV battery'], 2.7, 2.5, 1.0, 980, { x: ['Reicht für 400 km oder einen sehr wütenden Kran.', 'Good for 400 km or one very angry crane.'] }),
    kernzelle:    T('ENERGIE', 3, ['Radionuklidbatterie', 'Nuclear battery'], 6.0, 6.0, 1.4, 150000, { ab: 2, q: 'ewig', x: ['Leuchtet ein bisschen. Das gehört so.', 'Glows a little. That is normal.'] }),

    schlepphaken: T('ARM', 0, ['Abschlepphaken', 'Tow hook'], 1.2, 0.9, 0.2, 24, { r: 1.9, x: ['Hat schon viele Falschparker traurig gemacht.', 'Has saddened many illegal parkers.'] }),
    baggerarm:    T('ARM', 0, ['Baggerarm', 'Digger arm'], 1.0, 1.2, 0.3, 45, { r: 2.4, x: ['Quietscht, greift aber noch.', 'Squeaks, but still grabs.'] }),
    staplermast:  T('ARM', 1, ['Staplermast', 'Forklift mast'], 1.2, 2.3, 0.3, 160, { r: 1.9, x: ['Aus einem Stapler mit Rennvergangenheit.', 'From a forklift with a racing past.'] }),
    roboarm:      T('ARM', 2, ['Industrie-Roboterarm', 'Industrial robot arm'], 2.7, 1.8, 0.8, 850, { r: 2.7, x: ['Hat 20 Jahre lang Türen geschweißt. Will jetzt mal was anderes.', 'Welded doors for 20 years. Wants something new.'] }),
    ausleger:     T('ARM', 2, ['Kranausleger', 'Crane boom'], 1.5, 2.9, 0.4, 900, { r: 3.9, x: ['Kommt überall hin. Wirklich überall.', 'Reaches everywhere. Really everywhere.'] }),
    raumarm:      T('ARM', 3, ['Raumstations-Arm', 'Space station arm'], 5.0, 5.0, 0.4, 130000, { ab: 2, r: 4.6, x: ['Hat Satelliten gestreichelt.', 'Has petted satellites.'] }),

    herdplatte:   T('HITZE', 0, ['Herdplatte', 'Hot plate'], 1.0, 1.0, 1.2, 14, { x: ['Stufe 9 oder aus. Dazwischen gibt es nichts.', 'Level 9 or off. Nothing in between.'] }),
    foehn:        T('HITZE', 0, ['Föhn', 'Hair dryer'], 1.4, 0.7, 0.9, 10, { x: ['1800 Watt für die Volumenwelle.', '1800 watts of volume.'] }),
    schweisser:   T('HITZE', 1, ['Schweißbrenner', 'Welding torch'], 1.9, 1.4, 2.0, 130, { x: ['Nicht reinschauen. Du hast reingeschaut.', 'Do not look into it. You looked.'] }),
    oelbrenner:   T('HITZE', 1, ['Ölbrenner', 'Oil burner'], 1.3, 2.2, 2.2, 150, { x: ['Aus einem Keller, der jetzt sehr kalt ist.', 'From a basement that is very cold now.'] }),
    induktion:    T('HITZE', 2, ['Induktionsspule', 'Induction coil'], 2.7, 2.3, 0.9, 800, { x: ['Schmilzt Kupfer, bleibt selber kühl.', 'Melts copper, stays cool itself.'] }),
    nachbrenner:  T('HITZE', 3, ['Nachbrenner', 'Afterburner'], 5.6, 4.2, 5.6, 15000, { ab: 1, q: 'rot', x: ['Für alle, denen der Ölbrenner zu gemütlich war.', 'For those who found the oil burner too cosy.'] }),

    trommel:      T('BEHAELTER', 0, ['Waschtrommel', 'Washer drum'], 1.1, 1.0, 0, 12, { x: ['Eine Socke ist noch drin.', 'There is still a sock inside.'] }),
    oelfass:      T('BEHAELTER', 0, ['Ölfass', 'Oil drum'], 1.0, 1.2, 0, 10, { x: ['Der Klassiker.', 'The classic.'] }),
    badewanne:    T('BEHAELTER', 0, ['Badewanne', 'Bathtub'], 0.8, 1.7, 0, 20, { x: ['Emaille, freistehend, mit Aussicht auf den Kran.', 'Enamel, freestanding, crane view.'] }),
    mischer:      T('BEHAELTER', 1, ['Betonmischer', 'Cement mixer'], 1.6, 2.0, 0.3, 140, { x: ['Rührt alles. Auch Gefühle.', 'Stirs everything. Emotions too.'] }),
    kessel:       T('BEHAELTER', 2, ['Stahlkessel', 'Steel tank'], 1.7, 3.5, 0, 600, { x: ['3.000 Liter Fassungsvermögen, null Humor.', '3,000 litres of volume, zero humour.'] }),
    abwurftank:   T('BEHAELTER', 3, ['Abwurftank', 'Drop tank'], 3.6, 5.5, -1.5, 16000, { ab: 1, q: 'kalt', x: ['War mal minus 50 Grad. Merkt man noch.', 'Used to be at minus 50. You can still tell.'] }),

    wagenheber:   T('DRUCK', 0, ['Wagenheber', 'Car jack'], 1.0, 1.1, 0.2, 16, { x: ['Hebt Autos und die Laune.', 'Lifts cars and spirits.'] }),
    kompressor:   T('DRUCK', 0, ['Kühlschrank-Kompressor', 'Fridge compressor'], 1.3, 0.8, -0.4, 20, { q: 'kalt', x: ['Brummt genau dann, wenn man schlafen will.', 'Hums exactly when you want to sleep.'] }),
    hydraulik:    T('DRUCK', 1, ['Hydraulikstempel', 'Hydraulic ram'], 1.5, 2.1, 0.5, 150, { x: ['Hat immer das letzte Wort.', 'Always has the last word.'] }),
    muellpresse:  T('DRUCK', 2, ['Müllwagen-Presse', 'Garbage truck press'], 1.9, 3.7, 0.8, 950, { x: ['Frisst Sofas zum Frühstück.', 'Eats sofas for breakfast.'] }),
    fahrwerk:     T('DRUCK', 3, ['Jet-Fahrwerk', 'Jet landing gear'], 3.6, 6.0, 0.4, 17000, { ab: 1, x: ['Hat 9 Tonnen Landung gelassen weggesteckt.', 'Took 9-tonne landings calmly.'] }),

    einkaufswagen: T('RAEDER', 0, ['Einkaufswagen', 'Shopping cart'], 1.0, 1.0, 0, 12, { q: 'links', x: ['Zieht nach links. Alle ziehen nach links.', 'Pulls to the left. They all do.'] }),
    skateboard:   T('RAEDER', 0, ['Skateboard', 'Skateboard'], 1.5, 0.7, 0, 18, { q: 'trick', x: ['Kann einen Kickflip. Behauptet es.', 'Can do a kickflip. It claims.'] }),
    autoachse:    T('RAEDER', 1, ['Autoachse', 'Car axle'], 1.6, 1.6, 0.1, 90, { x: ['Winterreifen mit Restprofil: 0,3 mm.', 'Winter tyres, tread left: 0.3 mm.'] }),
    kette:        T('RAEDER', 2, ['Raupenkette', 'Crawler track'], 1.4, 3.3, 0.2, 520, { x: ['Umwege sind für Räder.', 'Detours are for wheels.'] }),
    sportfelgen:  T('RAEDER', 2, ['Sportfelgen', 'Sports rims'], 3.0, 1.6, 0.2, 780, { x: ['19 Zoll, poliert, null Vernunft.', '19 inch, polished, zero sense.'] }),
    roverrad:     T('RAEDER', 3, ['Rover-Räder', 'Rover wheels'], 5.0, 5.0, 0, 125000, { ab: 2, x: ['Keine Luft drin. Draußen auch nicht.', 'No air inside. None outside either.'] }),

    scheinwerfer: T('SENSOR', 0, ['Scheinwerfer', 'Headlight'], 1.0, 1.0, 0.2, 10, { x: ['Sieht im Dunkeln alles. Versteht davon wenig.', 'Sees everything in the dark. Understands little.'] }),
    webcam:       T('SENSOR', 1, ['Webcam', 'Webcam'], 1.7, 1.2, 0.1, 85, { x: ['„Hört ihr mich?“', '"Can you hear me?"'] }),
    radio:        T('SENSOR', 1, ['Autoradio', 'Car radio'], 1.3, 1.1, 0.1, 70, { q: 'musik', x: ['Kassette steckt fest. Zum Glück eine gute.', 'Tape is stuck. Luckily a good one.'] }),
    kamera:       T('SENSOR', 2, ['Überwachungskamera', 'Security camera'], 2.6, 1.9, 0.2, 560, { x: ['Hat zu viel gesehen.', 'Has seen too much.'] }),
    radar:        T('SENSOR', 3, ['Radarkuppel', 'Radar dome'], 5.0, 3.4, 0.5, 15500, { ab: 1, x: ['Findet Flugzeuge, Vögel und Autoschlüssel.', 'Finds planes, birds and car keys.'] }),

    staubsauger:  T('SAUGER', 0, ['Staubsauger', 'Vacuum cleaner'], 1.0, 1.0, 0.5, 16, { x: ['Der Beutel ist voll. Seit 2009.', 'The bag is full. Since 2009.'] }),
    dunsthaube:   T('SAUGER', 0, ['Dunstabzugshaube', 'Cooker hood'], 0.9, 1.3, 0.1, 14, { x: ['Riecht nach zehntausend Schnitzeln.', 'Smells of ten thousand schnitzels.'] }),
    turbosauger:  T('SAUGER', 2, ['Industriesauger', 'Industrial vacuum'], 2.7, 2.4, 0.8, 640, { x: ['Haustiere bitte festhalten.', 'Please hold on to pets.'] }),

    lautsprecher: T('MAGNET', 0, ['Lautsprechermagnet', 'Speaker magnet'], 1.0, 1.0, 0, 14, { x: ['Aus einer Box, die alles gegeben hat.', 'From a speaker that gave everything.'] }),
    emagnet:      T('MAGNET', 1, ['Elektromagnet', 'Electromagnet'], 1.7, 2.0, 0.8, 210, { x: ['Uhren und Hörgeräte bitte ablegen.', 'Please remove watches and hearing aids.'] }),
    mrtspule:     T('MAGNET', 2, ['MRT-Spule', 'MRI coil'], 2.8, 3.1, 1.4, 1300, { x: ['Bitte ganz ruhig liegen bleiben.', 'Please lie completely still.'] }),

    steuerung:    T('ELEKTRONIK', 0, ['Waschprogramm-Platine', 'Washer control board'], 1.0, 1.0, 0.1, 15, { x: ['Denkt in 40 Grad bunt.', 'Thinks in 40 degrees coloured.'] }),
    konsole:      T('ELEKTRONIK', 1, ['Alte Spielkonsole', 'Old game console'], 1.8, 1.3, 0.5, 120, { q: 'zock', x: ['Erst pusten, dann einstecken.', 'Blow first, then insert.'] }),
    server:       T('ELEKTRONIK', 2, ['Serverplatine', 'Server board'], 2.8, 2.3, 1.4, 880, { x: ['Hier lag mal ein Teil des Internets.', 'Part of the internet used to live here.'] }),
    bordcomputer: T('ELEKTRONIK', 3, ['Bordcomputer', 'Flight computer'], 5.0, 4.2, 0.5, 18000, { ab: 1, x: ['„Hochziehen. Hochziehen.“', '"Pull up. Pull up."'] }),

    maehmesser:   T('KLINGE', 0, ['Rasenmähermesser', 'Mower blade'], 1.1, 0.9, 0.2, 13, { x: ['Kennt nur Samstagvormittag.', 'Only knows Saturday mornings.'] }),
    saegeblatt:   T('KLINGE', 1, ['Kreissägeblatt', 'Circular saw blade'], 1.9, 1.5, 0.5, 110, { x: ['Alle Finger noch dran? Gut.', 'All fingers still there? Good.'] }),
    haecksler:    T('KLINGE', 2, ['Häckslerwalze', 'Chipper drum'], 2.2, 3.3, 0.8, 700, { x: ['Macht aus Meinungen Konfetti.', 'Turns opinions into confetti.'] }),
    rotorblatt:   T('KLINGE', 3, ['Rotorblatt', 'Rotor blade'], 5.2, 4.5, 0, 14500, { ab: 1, q: 'kalt', x: ['Wind inklusive.', 'Wind included.'] }),
  };

  const MACKE = {
    schleudern: { n: ['Schleudergang', 'Spin cycle'], x: ['Dreht ab und zu durch: 10 Sekunden lang doppeltes Tempo.', 'Goes wild now and then: double speed for 10 seconds.'] },
    ewig:       { n: ['Hält ewig', 'Lasts forever'], x: ['Die Maschine überhitzt nie, egal was sonst noch drinsteckt.', 'The machine never overheats, whatever else is inside.'] },
    rot:        { n: ['Roter Bereich', 'Redline'], x: ['Sehr schnell, wird aber heiß. Stell einen Kühlventilator daneben.', 'Very fast but runs hot. Put a cooling fan next to it.'] },
    sonne:      { n: ['Sonnenkind', 'Sun child'], x: ['Bei Sonne +80 %, bei Regen und nachts nur halb so stark.', 'Sun: +80%. Rain and night: half power.'] },
    kalt:       { n: ['Cool geblieben', 'Stays cool'], x: ['Kühlt die Maschine mit.', 'Cools the machine as well.'] },
    links:      { n: ['Zieht nach links', 'Pulls left'], x: ['Fährt Schlangenlinien. Kommt trotzdem an.', 'Drives in wiggles. Gets there anyway.'] },
    trick:      { n: ['Trickser', 'Trickster'], x: ['Schafft manchmal eine doppelte Ladung.', 'Sometimes carries a double load.'] },
    musik:      { n: ['Macht Musik', 'Plays music'], x: ['Nachbarn arbeiten 10 % schneller. Roboter tanzen.', 'Neighbours work 10% faster. Robots dance.'] },
    zock:       { n: ['Nachteule', 'Night owl'], x: ['Nachts +40 % Tempo.', '+40% speed at night.'] },
  };

  /* ---------- Baupläne: z Bauteile, c Grundkosten in €, roh Leistung (kg/s) bei Tempo 1 und Kraft 1 ---------- */
  const BAU = {
    greifkran:  { n: ['Greifkran', 'Grab crane'], z: ['ARM', 'MOTOR', 'ENERGIE'], c: 60, roh: 12, x: ['Zerlegt Wracks in seiner Reichweite von allein.', 'Dismantles wrecks within reach by itself.'] },
    traeger:    { n: ['Trage-Roboter', 'Carrier robot'], z: ['RAEDER', 'MOTOR', 'SENSOR'], c: 50, robo: true, roh: 62, x: ['Fährt Schrott vom Haufen zur Maschine und ins Lager.', 'Hauls scrap from pile to machine to storage.'] },
    presse:     { n: ['Schrottpresse', 'Scrap press'], z: ['DRUCK', 'MOTOR', 'ENERGIE'], c: 130, roh: 10, aus: { stahl: ['stahlballen', 1] }, x: ['Presst Stahlschrott zu Ballen. Bringt das Doppelte.', 'Presses scrap steel into bales. Worth double.'] },
    ofen:       { n: ['Schmelzofen', 'Smelter'], z: ['HITZE', 'BEHAELTER', 'ENERGIE'], c: 260, roh: 3, aus: { kupfer: ['kupferbarren', 1], alu: ['alubarren', 1] }, x: ['Schmilzt Alu und Kupfer zu Barren.', 'Melts aluminium and copper into ingots.'] },
    laster:     { n: ['Lieferwagen', 'Delivery van'], z: ['RAEDER', 'MOTOR', 'BEHAELTER'], c: 420, roh: 460, x: ['Holt Ware aus dem Lager und verkauft sie von allein.', 'Takes goods from storage and sells them by itself.'] },
    schredder:  { n: ['Schredder', 'Shredder'], z: ['KLINGE', 'MOTOR', 'BEHAELTER'], c: 380, roh: 4.5, aus: { kunststoff: ['granulat', 1] }, x: ['Macht aus Kunststoff wertvolles Granulat.', 'Turns plastic into valuable pellets.'] },
    luefter:    { n: ['Kühlventilator', 'Cooling fan'], z: ['KLINGE', 'MOTOR', 'ENERGIE'], c: 240, roh: 1, x: ['Kühlt alle acht Felder ringsum.', 'Cools all eight tiles around it.'] },
    sammler:    { n: ['Kleinteile-Sammler', 'Small-parts collector'], z: ['SAUGER', 'MAGNET', 'ENERGIE'], c: 500, r: 2.4, roh: 1, x: ['Fischt extra Kupfer, Platinen und ganze Teile aus jedem Wrack in der Nähe.', 'Fishes extra copper, boards and whole parts out of every wreck nearby.'] },
    roester:    { n: ['Platinen-Röster', 'Board roaster'], z: ['HITZE', 'ELEKTRONIK', 'BEHAELTER'], c: 900, roh: 1, aus: { elektronik: ['edelmetall', 0.0195] }, x: ['Röstet Platinen, bis nur noch Gold übrig ist.', 'Roasts boards until only gold is left.'] },
    schrauber:  { n: ['Schrauber-Roboter', 'Mechanic robot'], z: ['ARM', 'RAEDER', 'SENSOR'], c: 700, robo: true, roh: 6, x: ['Fährt zu Wracks und zerlegt sie. Löscht heiße Maschinen.', 'Drives to wrecks and dismantles them. Cools hot machines.'] },
    magnetkran: { n: ['Magnetkran', 'Magnet crane'], z: ['ARM', 'MAGNET', 'MOTOR'], c: 1200, roh: 95, x: ['Hebt Schrott im Umkreis direkt vom Haufen in Maschinen und Lager.', 'Lifts scrap nearby straight from pile to machines and storage.'] },
    scanner:    { n: ['Schnäppchen-Scanner', 'Bargain scanner'], z: ['SENSOR', 'ELEKTRONIK', 'ENERGIE'], c: 1500, roh: 1, x: ['Zeigt dir bei Auktionen, was im Wrack steckt.', 'Shows you what is hidden in auction wrecks.'] },
    zwergomat:  { n: ['Gartenzwerg-Automat', 'Gnome-o-matic'], z: ['DRUCK', 'HITZE', 'ELEKTRONIK'], c: 2400, roh: 0.42, x: ['Stahlballen und Granulat rein, Gartenzwerg raus. Reißender Absatz.', 'Steel bales and pellets in, garden gnome out. Sells like crazy.'] },
    orakel:     { n: ['Börsen-Orakel', 'Market oracle'], z: ['ELEKTRONIK', 'SENSOR', 'MAGNET'], c: 3600, roh: 1, x: ['Verrät auf dem Handy, wie wahr ein Gerücht ist, und hebt dein Trading-Limit.', 'Tells your phone how true a rumour is and raises your trading limit.'] },
    lichtbogen: { n: ['Lichtbogenofen', 'Arc furnace'], z: ['HITZE', 'ENERGIE', 'MAGNET'], c: 1400, ab: 1, roh: 8, aus: { titan: ['titanbarren', 1] }, x: ['Schmilzt Titan. Bitte nicht anfassen.', 'Melts titanium. Please do not touch.'] },
    zentrifuge: { n: ['Staub-Zentrifuge', 'Dust centrifuge'], z: ['BEHAELTER', 'MOTOR', 'MAGNET'], c: 2200, ab: 2, roh: 14, aus: { mondstaub: ['helium', 0.00062] }, x: ['Schleudert Helium-3 aus Sternenstaub.', 'Spins helium-3 out of star dust.'] },
  };

  /* ---------- Nachbarschaft: [Maschine, Nachbar, Wirkung, Grund] ---------- */
  const NACHBAR = [
    { a: ['presse', 'ofen', 'schredder', 'lichtbogen'], gleich: true, w: 0.08, x: ['Serienfertigung', 'Assembly line'] },
    { a: ['roester', 'scanner', 'orakel'], b: ['presse', 'zwergomat'], w: -0.12, x: ['Presse rüttelt', 'Press shakes it'] },
    { a: ['zwergomat'], b: ['presse', 'schredder'], w: 0.15, x: ['Kurzer Weg zum Nachschub', 'Short supply line'] },
    { a: ['roester'], b: ['ofen', 'lichtbogen'], w: 0.12, x: ['Abwärme genutzt', 'Uses waste heat'] },
  ];

  /* ---------- Wracks: m Zusammensetzung in kg, l Beute [Teil, Chance], w ab Welt, g Gruppe ---------- */
  const WRACK = {
    /* Sonderposten, die es nur in Clan-Auktionen gibt */
    rennwagen:     { n: ['Formel-Rennwagen', 'Formula race car'], spez: 1, g: 'auto', m: { alu: 260, kunststoff: 210, stahl: 120, kupfer: 46, elektronik: 38 }, l: [['vacht'], ['sportfelgen'], ['server'], ['haecksler'], ['automotor'], ['kamera']] },
    supercomputer: { n: ['Supercomputer', 'Supercomputer'], spez: 1, g: 'technik', m: { alu: 520, stahl: 480, elektronik: 760, kupfer: 310, kunststoff: 160 }, l: [['server'], ['induktion'], ['turbosauger'], ['kamera'], ['eakku'], ['webcam']] },
    dampflok:      { n: ['Dampflok', 'Steam locomotive'], spez: 1, g: 'bahn', m: { stahl: 9200, kupfer: 1900, alu: 300 }, l: [['kessel'], ['muellpresse'], ['ausleger'], ['aggregat'], ['kette'], ['hydraulik']] },
    geldtransporter: { n: ['Geldtransporter', 'Armoured truck'], spez: 1, g: 'auto', m: { stahl: 4300, alu: 420, kupfer: 190, elektronik: 120, kunststoff: 260 }, l: [['kamera'], ['muellpresse'], ['aggregat'], ['vacht'], ['server'], ['lkwbatterie']] },
    goldwagen:     { n: ['Goldener Oldtimer', 'Golden classic car'], spez: 1, g: 'auto', m: { kupfer: 620, stahl: 700, alu: 260, elektronik: 30 }, l: [['vacht'], ['sportfelgen'], ['mrtspule'], ['induktion'], ['emotor'], ['radio']] },
    riesenroboter: { n: ['Riesenroboter', 'Giant robot'], spez: 1, g: 'technik', m: { stahl: 5200, alu: 2100, kupfer: 980, elektronik: 640, kunststoff: 300 }, l: [['roboarm'], ['emotor'], ['eakku'], ['server'], ['mrtspule'], ['kette']] },

    waschmaschine: { n: ['Waschmaschine', 'Washing machine'], lv: 0, g: 'haus', m: { stahl: 46, kunststoff: 9, kupfer: 2.6, alu: 6, elektronik: 1.2 }, l: [['waschmotor', .75], ['trommel', .6], ['steuerung', .4]] },
    kuehlschrank:  { n: ['Kühlschrank', 'Fridge'], lv: 0, g: 'haus', m: { stahl: 32, kunststoff: 21, kupfer: 3.1, alu: 4, elektronik: .7 }, l: [['kompressor', .8], ['steuerung', .15], ['radio', .06]] },
    herd:          { n: ['Herd', 'Stove'], lv: 0, g: 'haus', m: { stahl: 44, kunststoff: 2, kupfer: 2.2, alu: 4, elektronik: 1.1 }, l: [['herdplatte', .9], ['dunsthaube', .5], ['steuerung', .2]] },
    sperrmuell:    { n: ['Sperrmüllhaufen', 'Bulky waste'], lv: 0, g: 'haus', m: { stahl: 62, kunststoff: 42, kupfer: 4.2, alu: 13, elektronik: 4 }, l: [['staubsauger', .5], ['lautsprecher', .48], ['foehn', .4], ['skateboard', .36], ['badewanne', .28], ['maehmesser', .4], ['oelfass', .34], ['radio', .14], ['webcam', .16], ['einkaufswagen', .3]] },
    moped:         { n: ['Moped', 'Moped'], lv: 1, g: 'auto', m: { stahl: 56, kunststoff: 13, kupfer: 2.2, alu: 25, elektronik: .8 }, l: [['mopedmotor', .85], ['scheinwerfer', .5], ['autobatterie', .3]] },
    einkauf:       { n: ['Einkaufswagen-Schlange', 'Row of shopping carts'], lv: 1, g: 'haus', m: { stahl: 148, kunststoff: 7, kupfer: .2 }, l: [['einkaufswagen', .95], ['einkaufswagen', .5]] },
    spielautomat:  { n: ['Spielautomat', 'Arcade machine'], lv: 3, g: 'technik', m: { stahl: 56, kunststoff: 38, kupfer: 6.5, alu: 7, elektronik: 15 }, l: [['konsole', .55], ['lautsprecher', .6], ['webcam', .3]] },
    kleinwagen:    { n: ['Kleinwagen', 'City car'], lv: 1, g: 'auto', m: { stahl: 570, alu: 82, kunststoff: 130, kupfer: 19, elektronik: 6 }, l: [['automotor', .42], ['autobatterie', .7], ['scheinwerfer', .5], ['wagenheber', .45], ['radio', .3], ['autoachse', .4]] },
    kombi:         { n: ['Kombi', 'Estate car'], lv: 2, g: 'auto', m: { stahl: 790, alu: 108, kunststoff: 160, kupfer: 23, elektronik: 8 }, l: [['automotor', .5], ['autobatterie', .75], ['wagenheber', .5], ['radio', .4], ['autoachse', .5], ['staubsauger', .2]] },
    wohnwagen:     { n: ['Wohnwagen', 'Caravan'], lv: 3, g: 'auto', m: { stahl: 330, alu: 195, kunststoff: 185, kupfer: 12, elektronik: 4 }, l: [['solar', .5], ['badewanne', .5], ['herdplatte', .4], ['radio', .4], ['dunsthaube', .3]] },
    transporter:   { n: ['Transporter', 'Panel van'], lv: 4, g: 'auto', m: { stahl: 1360, alu: 150, kunststoff: 210, kupfer: 31, elektronik: 9 }, l: [['schlepphaken', .5], ['autoachse', .55], ['lkwbatterie', .4], ['automotor', .5], ['oelfass', .4], ['schweisser', .22]] },
    minibagger:    { n: ['Minibagger', 'Mini digger'], lv: 5, g: 'bau', m: { stahl: 1450, alu: 35, kunststoff: 40, kupfer: 21, elektronik: 3 }, l: [['baggerarm', .85], ['hydraulik', .55], ['kette', .22]] },
    traktor:       { n: ['Traktor', 'Tractor'], lv: 6, g: 'bau', m: { stahl: 2120, alu: 60, kunststoff: 72, kupfer: 29, elektronik: 4 }, l: [['traktormotor', .7], ['oelfass', .5], ['lkwbatterie', .5], ['maehmesser', .4]] },
    stapler:       { n: ['Gabelstapler', 'Forklift'], lv: 7, g: 'bau', m: { stahl: 2180, alu: 42, kunststoff: 48, kupfer: 62, elektronik: 7 }, l: [['staplermast', .75], ['lkwbatterie', .65], ['hydraulik', .4]] },
    baustelle:     { n: ['Baustellen-Posten', 'Building site lot'], lv: 8, g: 'bau', m: { stahl: 1900, alu: 90, kunststoff: 110, kupfer: 46, elektronik: 6 }, l: [['mischer', .6], ['saegeblatt', .6], ['emagnet', .4], ['ausleger', .24], ['aggregat', .28], ['schweisser', .4], ['oelbrenner', .3]] },
    sportwagen:    { n: ['Sportwagen', 'Sports car'], lv: 9, g: 'auto', m: { stahl: 620, alu: 330, kunststoff: 140, kupfer: 29, elektronik: 14 }, l: [['vacht', .5], ['sportfelgen', .55], ['radio', .5], ['autoachse', .4]] },
    server:        { n: ['Serverschrank', 'Server rack'], lv: 10, g: 'technik', m: { stahl: 132, alu: 52, kunststoff: 26, kupfer: 15, elektronik: 84 }, l: [['server', .6], ['kamera', .3], ['turbosauger', .16], ['webcam', .4]] },
    eauto:         { n: ['E-Auto', 'Electric car'], lv: 12, g: 'auto', m: { stahl: 1060, alu: 330, kunststoff: 190, kupfer: 83, elektronik: 25 }, l: [['eakku', .5], ['emotor', .5], ['roboarm', .3], ['induktion', .28], ['kamera', .3]] },
    muellwagen:    { n: ['Müllwagen', 'Garbage truck'], lv: 14, g: 'bau', m: { stahl: 7400, alu: 520, kunststoff: 360, kupfer: 92, elektronik: 14 }, l: [['muellpresse', .6], ['hydraulik', .6], ['kessel', .35], ['haecksler', .3], ['lkwbatterie', .6]] },
    container:     { n: ['Überraschungs-Container', 'Mystery container'], lv: 6, g: 'container', m: { stahl: 1700, alu: 240, kunststoff: 380, kupfer: 74, elektronik: 46 }, l: [], zufall: 4, fund: .35 },

    solarpark:     { n: ['Solarpark-Reste', 'Solar farm leftovers'], ab: 1, g: 'technik', m: { alu: 620, kunststoff: 160, kupfer: 84, elektronik: 130, stahl: 420 }, l: [['solar', .9], ['solar', .6], ['aggregat', .4], ['server', .3]] },
    tankwagen:     { n: ['Tankwagen', 'Tanker truck'], ab: 1, g: 'bau', m: { stahl: 8300, alu: 1500, kunststoff: 380, kupfer: 140, elektronik: 30, titan: 120 }, l: [['kessel', .8], ['oelbrenner', .6], ['traktormotor', .4], ['kette', .4]] },
    hubschrauber:  { n: ['Hubschrauber', 'Helicopter'], ab: 1, g: 'flug', m: { alu: 2100, titan: 620, stahl: 700, kupfer: 130, elektronik: 120, kunststoff: 300 }, l: [['rotorblatt', .55], ['turbine', .3], ['radar', .35], ['kamera', .5]] },
    jet:           { n: ['Düsenjäger', 'Fighter jet'], ab: 1, g: 'flug', m: { alu: 3600, titan: 2300, stahl: 1500, kupfer: 240, elektronik: 210, kunststoff: 300 }, l: [['turbine', .55], ['nachbrenner', .5], ['fahrwerk', .5], ['bordcomputer', .4], ['abwurftank', .45]] },
    frachter:      { n: ['Frachtflugzeug-Sektion', 'Cargo plane section'], ab: 1, g: 'flug', m: { alu: 15500, titan: 5200, stahl: 5400, kupfer: 900, elektronik: 520, kunststoff: 1500 }, l: [['fahrwerk', .7], ['bordcomputer', .6], ['radar', .6], ['turbine', .5], ['ausleger', .5]], fund: .2 },

    satellit:      { n: ['Satellit', 'Satellite'], ab: 2, g: 'raum', m: { alu: 420, titan: 380, elektronik: 300, kupfer: 110, kunststoff: 120, mondstaub: 260 }, l: [['ionen', .32], ['solar', .7], ['radar', .4], ['kernzelle', .2]] },
    rover:         { n: ['Mondrover', 'Moon rover'], ab: 2, g: 'raum', m: { alu: 520, titan: 430, elektronik: 180, kupfer: 90, mondstaub: 900 }, l: [['roverrad', .6], ['kamera', .6], ['kernzelle', .3]] },
    kapsel:        { n: ['Landekapsel', 'Landing capsule'], ab: 2, g: 'raum', m: { titan: 3300, alu: 1600, elektronik: 380, kupfer: 260, stahl: 700, mondstaub: 2600 }, l: [['bordcomputer', .6], ['nachbrenner', .5], ['abwurftank', .5], ['ionen', .3]] },
    modul:         { n: ['Stationsmodul', 'Station module'], ab: 2, g: 'raum', m: { titan: 8200, alu: 6100, elektronik: 1500, kupfer: 900, kunststoff: 900, mondstaub: 6000 }, l: [['raumarm', .5], ['kernzelle', .4], ['ionen', .4], ['roverrad', .4]], fund: .25 },
    kutter:        { n: ['Fischkutter', 'Fishing boat'], ab: 3, g: 'see', m: { stahl: 9200, alu: 700, kunststoff: 900, kupfer: 420, elektronik: 120, titan: 400 }, l: [['kessel', .7], ['radar', .45], ['aggregat', .6], ['traktormotor', .5], ['ausleger', .4]] },
    uboot:         { n: ['U-Boot', 'Submarine'], ab: 3, g: 'see', m: { stahl: 14000, titan: 5200, alu: 1800, kupfer: 1600, elektronik: 900, kunststoff: 700 }, l: [['radar', .6], ['eakku', .7], ['bordcomputer', .5], ['turbine', .4], ['kernzelle', .25], ['mrtspule', .4]], fund: .25 },
    meteorit:      { n: ['Meteorit', 'Meteorite'], ab: 2, g: 'raum', m: { mondstaub: 21000, stahl: 5200, titan: 900, edelmetall: 6 }, l: [['lautsprecher', .2], ['emagnet', .5], ['mrtspule', .3]] },
  };

  /* ---------- Lieferverträge: laufender Nachschub. kg pro Sekunde auf Stufe 1, c Grundkosten, lv ab Firmenstufe ---------- */
  const VERTRAG = [
    { id: 'sammlung',  w: 0, lv: 0,  c: 60,    kg: 9,   n: ['Hausgeräte-Sammlung', 'Appliance collection'], v: ['waschmaschine', 'kuehlschrank', 'herd', 'sperrmuell'] },
    { id: 'abschlepp', w: 0, lv: 5,  c: 600,   kg: 15,  n: ['Abschleppdienst', 'Towing service'], v: ['kleinwagen', 'kombi', 'moped', 'transporter'] },
    { id: 'bauhof',    w: 0, lv: 9,  c: 4200,  kg: 26,  n: ['Städtischer Bauhof', 'Municipal yard'], v: ['minibagger', 'traktor', 'stapler', 'baustelle'] },
    { id: 'rechen',    w: 0, lv: 12, c: 9000,  kg: 6,   n: ['Rechenzentrum', 'Data centre'], v: ['server', 'spielautomat', 'server'] },
    { id: 'autohaus',  w: 0, lv: 15, c: 30000, kg: 30,  n: ['E-Auto-Händler', 'EV dealership'], v: ['eauto', 'sportwagen', 'eauto', 'muellwagen'] },
    { id: 'basar',     w: 1, lv: 0,  c: 300,   kg: 12,  n: ['Wüstenbasar', 'Desert bazaar'], v: ['solarpark', 'transporter', 'eauto', 'server'] },
    { id: 'hangar',    w: 1, lv: 0,  c: 9000,  kg: 24,  n: ['Hangar 7', 'Hangar 7'], v: ['hubschrauber', 'tankwagen', 'solarpark'] },
    { id: 'staffel',   w: 1, lv: 0,  c: 90000, kg: 42,  n: ['Ausgemusterte Staffel', 'Retired squadron'], v: ['jet', 'jet', 'frachter'] },
    { id: 'orbit',     w: 2, lv: 0,  c: 400,   kg: 12,  n: ['Orbit-Räumdienst', 'Orbit cleanup'], v: ['satellit', 'rover', 'satellit'] },
    { id: 'krater',    w: 2, lv: 0,  c: 9000,  kg: 26,  n: ['Kraterkolonne', 'Crater crew'], v: ['meteorit', 'kapsel', 'rover'] },
    { id: 'station',   w: 2, lv: 0,  c: 90000, kg: 44,  n: ['Alte Raumstation', 'Old space station'], v: ['modul', 'kapsel'] },
    { id: 'taucher',   w: 3, lv: 0,  c: 200,   kg: 14,  n: ['Bergungstaucher', 'Salvage divers'], v: ['kutter', 'container', 'kutter'] },
    { id: 'marine',    w: 3, lv: 0,  c: 9000,  kg: 34,  n: ['Marine-Reste', 'Navy surplus'], v: ['uboot', 'kutter', 'hubschrauber'] },
    { id: 'reederei',  w: 3, lv: 0,  c: 90000, kg: 52,  n: ['Versunkene Reederei', 'Sunken shipping line'], v: ['uboot', 'frachter', 'tankwagen'] },
    { id: 'sonde',     w: 4, lv: 0,  c: 400,   kg: 15,  n: ['Sondensammler', 'Probe collectors'], v: ['satellit', 'rover', 'meteorit'] },
    { id: 'absturz',   w: 4, lv: 0,  c: 9000,  kg: 36,  n: ['Absturzstellen', 'Crash sites'], v: ['kapsel', 'jet', 'hubschrauber', 'uboot'] },
    { id: 'kolonie',   w: 4, lv: 0,  c: 90000, kg: 56,  n: ['Verlassene Kolonie', 'Abandoned colony'], v: ['modul', 'frachter', 'modul'] },
  ];

  /* ---------- Standorte: laufen alle gleichzeitig. Nach den gebauten Orten geht es endlos mit Planeten weiter. ---------- */
  const STANDORT = [
    { n: ['Hinterhof am Kanal', 'Canal backyard'], stil: 'kanal', wetter: { sonne: 5, wolken: 3, regen: 2, hitze: 1, sturm: 1 } },
    { n: ['Flugzeugfriedhof', 'Plane graveyard'], stil: 'wueste', wetter: { sonne: 6, hitze: 4, sandsturm: 2, wolken: 1 }, lots: ['solarpark', 'eauto', 'server', 'container', 'tankwagen', 'hubschrauber', 'jet', 'frachter'] },
    { n: ['Mare Schrottum', 'Mare Scrapium'], stil: 'mond', wetter: { sonne: 6, sonnenwind: 2, meteore: 2 }, lots: ['satellit', 'rover', 'container', 'meteorit', 'kapsel', 'modul', 'server'] },
    { n: ['Schiffsfriedhof', 'Ship graveyard'], stil: 'tiefsee', wetter: { klar: 5, stroemung: 3, leuchten: 2 }, lots: ['kutter', 'uboot', 'container', 'frachter', 'tankwagen', 'hubschrauber'] },
  ];
  const PLANET = [['Mars', 'Mars'], ['Europa', 'Europa'], ['Titan', 'Titan'], ['Pluto', 'Pluto'], ['Ceres', 'Ceres'], ['Eris', 'Eris']];
  const PLANETLOTS = ['satellit', 'rover', 'meteorit', 'kapsel', 'modul', 'jet', 'uboot', 'frachter', 'hubschrauber', 'container'];
  const FAKTOR = 40;                        // jeder Standort: 40-mal so teuer, 40-mal so einträglich
  const TEURER = 14;                        // Kosten steigen je Standort zusätzlich um diesen Faktor
  const GRUND = [0, 700, 1500, 6000, 16000, 30000, 90000];
  function standort(i) {
    if (i < STANDORT.length) return Object.assign({ i, f: Math.pow(FAKTOR, i), v: i, lots: Object.keys(WRACK).filter(k => !WRACK[k].ab && !WRACK[k].spez) }, STANDORT[i]);
    const p = i - STANDORT.length, n = p < PLANET.length ? PLANET[p] : ['Kepler-' + (101 + (p - PLANET.length) * 7), 'Kepler-' + (101 + (p - PLANET.length) * 7)];
    return { i, f: Math.pow(FAKTOR, i), v: 4, n, stil: 'planet', farbe: (p * 0.381966 + 0.02) % 1, wetter: { sonne: 5, sonnenwind: 2, meteore: 3 }, lots: PLANETLOTS };
  }

  const WETTER = {
    sonne:      { n: ['Sonnig', 'Sunny'], sonne: 1, kuehl: 0, x: ['Solarpanels laufen auf Hochtouren.', 'Solar panels at full blast.'] },
    wolken:     { n: ['Bewölkt', 'Cloudy'], sonne: .55, kuehl: 0, x: ['Nichts Besonderes.', 'Nothing special.'] },
    regen:      { n: ['Regen', 'Rain'], sonne: .2, kuehl: 1.4, x: ['Kühlt Maschinen, Solar schwach.', 'Cools machines, solar is weak.'] },
    hitze:      { n: ['Hitzewelle', 'Heat wave'], sonne: 1.15, kuehl: -1.0, x: ['Maschinen überhitzen schneller.', 'Machines overheat faster.'] },
    sturm:      { n: ['Sturm', 'Storm'], sonne: .1, kuehl: 1.8, x: ['Danach liegt meistens etwas herum.', 'Afterwards something usually lies around.'] },
    sandsturm:  { n: ['Sandsturm', 'Sandstorm'], sonne: .25, kuehl: -.6, x: ['Roboter fahren langsamer.', 'Robots drive slower.'], robo: .75 },
    sonnenwind: { n: ['Sonnenwind', 'Solar wind'], sonne: 1.5, kuehl: -.8, x: ['Solar extrem, Elektronik schwitzt.', 'Extreme solar, electronics sweat.'] },
    meteore:    { n: ['Meteorschauer', 'Meteor shower'], sonne: 1, kuehl: 0, x: ['Es fallen Gratis-Meteoriten.', 'Free meteorites are falling.'] },
    klar:       { n: ['Klares Wasser', 'Clear water'], sonne: .5, kuehl: 1, x: ['Wasser kühlt alles.', 'Water cools everything.'] },
    stroemung:  { n: ['Starke Strömung', 'Strong current'], sonne: .4, kuehl: 2, x: ['Kühlt stark, Roboter kämpfen dagegen an.', 'Cools a lot, robots fight against it.'], robo: .85 },
    leuchten:   { n: ['Meeresleuchten', 'Sea sparkle'], sonne: .9, kuehl: 1, x: ['Fundstücke glitzern: doppelte Chance.', 'Finds glitter: double chance.'] },
  };

  /* ---------- Feste und Marktlagen ---------- */
  const EREIGNIS = [
    { id: 'tuning',  n: ['Tuning-Treffen', 'Tuning meet'], x: ['Motoren und Räder bringen 80 % mehr.', 'Motors and wheels sell for 80% more.'], teil: { MOTOR: 1.8, RAEDER: 1.8 }, d: 150 },
    { id: 'kunst',   n: ['Kunstmesse', 'Art fair'], x: ['Moderne Kunst bringt das Dreifache.', 'Modern art sells for triple.'], kunst: 3, d: 150 },
    { id: 'kabel',   n: ['Kabeldiebe in der Stadt', 'Cable thieves in town'], x: ['Kupfer ist knapp: +45 %.', 'Copper is scarce: +45%.'], preis: { kupfer: 1.45, kupferbarren: 1.45 }, d: 140 },
    { id: 'bau',     n: ['Bauboom', 'Building boom'], x: ['Stahl und Alu: +40 %.', 'Steel and aluminium: +40%.'], preis: { stahl: 1.4, stahlballen: 1.4, alu: 1.4, alubarren: 1.4 }, d: 140 },
    { id: 'gold',    n: ['Goldrausch', 'Gold rush'], x: ['Edelmetall und Platinen: +50 %.', 'Precious metal and boards: +50%.'], preis: { edelmetall: 1.5, elektronik: 1.5 }, d: 140 },
    { id: 'garten',  n: ['Schrebergarten-Fest', 'Allotment festival'], x: ['Gartenzwerge gehen weg wie warme Semmeln: +90 %.', 'Garden gnomes fly off the shelf: +90%.'], preis: { zwerg: 1.9, granulat: 1.3 }, d: 150 },
    { id: 'billig',  n: ['Billigstahl aus Übersee', 'Cheap steel from overseas'], x: ['Stahl: −30 %. Lagern lohnt sich.', 'Steel: −30%. Better store it.'], preis: { stahl: .7, stahlballen: .7 }, d: 120 },
    { id: 'sperr',   n: ['Sperrmülltag', 'Bulky waste day'], x: ['Kleinanzeigen: alles 35 % günstiger.', 'Classifieds: everything 35% off.'], anzeigen: .65, d: 150 },
  ];

  /* ---------- Stammkunden ---------- */
  const KUNDE = [
    { id: 'ingrid',  k: 'KI', f: '#a8432f', w: 0, n: ['Kunstschmiede Ingrid', 'Ingrid\'s Art Forge'], m: ['kupfer', 'kupferbarren', 'stahlballen'], x: ['Der Brunnen am Rathaus braucht Nachschub.', 'The town hall fountain needs supplies.'] },
    { id: 'brummer', k: 'BR', f: '#2456a6', w: 0, n: ['Autohaus Brummer', 'Brummer Motors'], m: ['alu', 'alubarren', 'stahl'], teil: ['automotor', 'autobatterie', 'autoachse', 'scheinwerfer', 'radio'], x: ['Der Kunde wartet schon in der Waschanlage.', 'The customer is already waiting in the car wash.'] },
    { id: 'film',    k: 'FR', f: '#7b3fa0', w: 0, n: ['Filmstudio Rostlaube', 'Rustbucket Films'], m: ['stahl', 'kunststoff', 'zwerg'], teil: ['sportfelgen', 'konsole', 'badewanne', 'skateboard'], x: ['Wir drehen eine Explosion. Eine kleine.', 'We are filming an explosion. A small one.'] },
    { id: 'garten',  k: 'GG', f: '#3f7f3a', w: 0, n: ['Gartencenter Grün', 'Green Garden Centre'], m: ['granulat', 'zwerg', 'kunststoff'], x: ['Die Leute wollen Töpfe. Und Zwerge.', 'People want pots. And gnomes.'] },
    { id: 'karat',   k: 'KA', f: '#b98500', w: 0, n: ['Goldschmiede Karat', 'Karat Goldsmiths'], m: ['edelmetall', 'elektronik', 'kupferbarren'], x: ['Ein Ring. Aus alten Handys. Romantisch, oder?', 'A ring. From old phones. Romantic, right?'] },
    { id: 'werft',   k: 'WD', f: '#c05a1c', w: 1, n: ['Wüstenwerft Dünenrand', 'Dune Edge Shipyard'], m: ['titan', 'titanbarren', 'alubarren'], teil: ['turbine', 'radar', 'solar'], x: ['Wir bauen ein Luftschiff. Fragen Sie nicht.', 'We are building an airship. Do not ask.'] },
    { id: 'oase',    k: 'OA', f: '#2b8c86', w: 1, n: ['Hotel Oase', 'Oasis Hotel'], m: ['granulat', 'kupferbarren', 'zwerg'], teil: ['badewanne', 'dunsthaube', 'kompressor'], x: ['Die Gäste wünschen Gartenzwerge am Pool.', 'Guests demand gnomes by the pool.'] },
    { id: 'basis',   k: 'MB', f: '#4a5a8f', w: 2, n: ['Mondbasis Nord', 'Moon Base North'], m: ['titanbarren', 'mondstaub', 'helium', 'alubarren'], teil: ['kernzelle', 'roverrad', 'solar'], x: ['Es zieht hier. Das ist im Vakuum ein schlechtes Zeichen.', 'There is a draught. In a vacuum that is a bad sign.'] },
    { id: 'reaktor', k: 'FR', f: '#8a3b6a', w: 2, n: ['Fusionsreaktor Freya', 'Fusion Reactor Freya'], m: ['helium', 'edelmetall', 'mondstaub'], x: ['Noch dreißig Jahre, dann läuft er. Ehrenwort.', 'Thirty more years and it will run. Promise.'] },
  ];

  /* ---------- Fundstücke fürs Museum ---------- */
  const FUND = {
    zwerg64:   { n: ['Gartenzwerg, 1964', 'Garden gnome, 1964'], w: 0, p: 900, x: ['Der Urzwerg. Alle anderen stammen von ihm ab.', 'The original gnome. All others descend from him.'], b: { zwerg: .25 }, bx: ['Gartenzwerge bringen 25 % mehr', 'Gnomes sell for 25% more'] },
    uhr317:    { n: ['Wanduhr, stehen geblieben um 3:17', 'Wall clock, stopped at 3:17'], w: 0, p: 1700, x: ['Man kann sie stellen, wie man will. Morgens zeigt sie wieder 3:17.', 'Set it however you like. By morning it reads 3:17 again.'], b: { nacht: .15 }, bx: ['Nachts arbeitet alles 15 % schneller', 'Everything runs 15% faster at night'] },
    stimmgabel: { n: ['Stimmgabel aus Urstein', 'Primal-stone tuning fork'], w: 0, p: 2400, x: ['Schlägt man sie an, hören alle Roboter kurz zu.', 'Strike it and every robot stops to listen.'], b: { robo: .1 }, bx: ['Roboter fahren 10 % schneller', 'Robots drive 10% faster'] },
    pokal:     { n: ['Goldener Stapler-Pokal', 'Golden forklift trophy'], w: 0, p: 3100, x: ['1. Platz, Hallenrennen. Der Kratzer erzählt den Rest.', '1st place, warehouse race. The scratch tells the rest.'], b: { last: .15 }, bx: ['Roboter tragen 15 % mehr', 'Robots carry 15% more'] },
    klapp:     { n: ['Blaue Klappkonsole', 'Blue folding handheld'], w: 0, p: 2000, x: ['Akku bei 1 %. Seit elf Jahren.', 'Battery at 1%. For eleven years.'], b: { elektro: .15 }, bx: ['15 % mehr Platinen aus jedem Wrack', '15% more circuit boards from wrecks'] },
    drehzahl:  { n: ['Drehzahlmesser eines Rallyeautos', 'Rally car rev counter'], w: 0, p: 2700, x: ['Die Nadel hängt fest. Im roten Bereich, wo sonst.', 'The needle is stuck. In the red, where else.'], b: { kuehl: .5 }, bx: ['Maschinen kühlen besser', 'Machines cool better'] },
    laterne:   { n: ['Laterne vom Nachtmarkt', 'Night market lantern'], w: 0, p: 1500, x: ['Riecht nach Chili und Regen.', 'Smells of chilli and rain.'], b: { preis: .05 }, bx: ['Alle Rohstoffpreise +5 %', 'All material prices +5%'] },
    helm:      { n: ['Kupferner Taucherhelm', 'Copper diving helmet'], w: 0, p: 3600, x: ['Innen hat jemand eine Seekarte eingeritzt.', 'Someone scratched a sea chart on the inside.'], b: { kupfer: .15 }, bx: ['15 % mehr Kupfer aus jedem Wrack', '15% more copper from wrecks'] },
    schluessel: { n: ['Zimmerschlüssel 13', 'Room key 13'], w: 0, p: 1300, x: ['Hotel unbekannt. Der Anhänger ist immer kalt.', 'Hotel unknown. The tag is always cold.'], b: { fund: .3 }, bx: ['30 % mehr Fundstücke', '30% more finds'] },
    paket:     { n: ['Nie zugestelltes Paket', 'Never delivered parcel'], w: 0, p: 1100, x: ['„Empfänger nicht angetroffen“, 1987. Es tickt nicht. Zum Glück.', '"Nobody home", 1987. It does not tick. Luckily.'], b: { liefer: .15 }, bx: ['Lieferverträge bringen 15 % mehr', 'Supply contracts bring 15% more'] },
    brille:    { n: ['Fliegerbrille der Pilotin Amara', 'Pilot Amara\'s goggles'], w: 1, p: 42000, x: ['Sie ist dreimal notgelandet. Zweimal davon mit Absicht.', 'She made three emergency landings. Two on purpose.'], b: { titan: .15 }, bx: ['15 % mehr Titan', '15% more titanium'] },
    kompass:   { n: ['Kompass ohne Norden', 'Compass without north'], w: 1, p: 36000, x: ['Zeigt nicht nach Norden. Zeigt auf den nächsten Schrottplatz.', 'Does not point north. Points to the nearest scrapyard.'], b: { teil: .15 }, bx: ['15 % mehr Teile in Wracks', '15% more parts in wrecks'] },
    lampe:     { n: ['Wunderlampe, gebraucht', 'Magic lamp, used'], w: 1, p: 61000, x: ['Zwei Wünsche sind schon weg. Der dritte war: „Ordentlicher Preis.“', 'Two wishes already used. The third was: "Fair price."'], b: { preis: .08 }, bx: ['Alle Rohstoffpreise +8 %', 'All material prices +8%'] },
    golfball:  { n: ['Golfball vom Mond', 'Golf ball from the moon'], w: 2, p: 520000, x: ['Flog meilenweit. Landete hier.', 'Flew for miles. Landed here.'], b: { tempo: .1 }, bx: ['Alle Maschinen +10 %', 'All machines +10%'] },
    flagge:    { n: ['Ausgeblichene Flagge', 'Bleached flag'], w: 2, p: 640000, x: ['Weiß geworden. Als hätte sich jemand ergeben.', 'Turned white. As if someone had surrendered.'], b: { auftrag: .25 }, bx: ['Aufträge zahlen 25 % mehr', 'Orders pay 25% more'] },
    note:      { n: ['Schallplatte aus Gold', 'Golden record'], w: 2, p: 780000, x: ['„Falls das jemand findet: Hallo.“', '"If anyone finds this: hello."'], b: { tempo: .12 }, bx: ['Alle Maschinen +12 %', 'All machines +12%'] },
  };

  /* ---------- Großprojekt Rakete: öffnet den nächsten Standort. m in kg, alles wird mit dem Standort größer. ---------- */
  const RAKETE = [
    { n: ['Startrampe', 'Launch pad'], x: ['Paletten, Bahnschwellen, Zuversicht.', 'Pallets, railway sleepers, confidence.'], m: { stahlballen: 1 }, geld: 1 },
    { n: ['Rumpf', 'Hull'], x: ['Ölfässer, übereinander.', 'Oil drums, stacked.'], m: { alubarren: 1, stahlballen: 1 }, geld: 1.4 },
    { n: ['Treibstofftank', 'Fuel tank'], x: ['Braucht einen Behälter, dem man vertraut.', 'Needs a container you trust.'], m: { kupferbarren: 1 }, geld: 1.8, teil: 'BEHAELTER' },
    { n: ['Triebwerk', 'Engine'], x: ['Je besser der Motor, desto größer der Startbonus.', 'The better the motor, the bigger the launch bonus.'], m: { alubarren: 1, granulat: 1 }, geld: 2.4, teil: 'MOTOR' },
    { n: ['Kapsel', 'Capsule'], x: ['Ein Autositz, ein Fenster, etwas, das denkt.', 'A car seat, a window, something that thinks.'], m: { granulat: 1, stahlballen: 1 }, geld: 3.2, teil: 'ELEKTRONIK' },
  ];

  /* ---------- Bonuskarten: bei jeder Firmenstufe eine von dreien. Stapeln sich endlos. ---------- */
  const KARTE = {
    tempo:   { n: ['Vollgas', 'Full throttle'],            s: ['Alle Maschinen arbeiten schneller', 'All machines work faster'], x: ['Alle Maschinen +{} %', 'All machines +{}%'], w: 15 },
    robo:    { n: ['Roboterflüsterer', 'Robot whisperer'], s: ['Roboter fahren und tragen mehr', 'Robots drive and carry more'], x: ['Roboter +{} %', 'Robots +{}%'], w: 20 },
    preis:   { n: ['Verhandlungskünstler', 'Negotiator'],  s: ['Du bekommst mehr für alles', 'You get more for everything'], x: ['Verkaufspreise +{} %', 'Sale prices +{}%'], w: 12 },
    hand:    { n: ['Goldene Hände', 'Golden hands'],       s: ['Deine eigenen Schläge treffen härter', 'Your own hits get harder'], x: ['Deine Schläge +{} %', 'Your hits +{}%'], w: 60 },
    liefer:  { n: ['Großabnehmer', 'Bulk buyer'],          s: ['Verträge bringen mehr Schrott', 'Contracts bring more scrap'], x: ['Lieferverträge bringen +{} % Schrott', 'Supply contracts bring +{}% scrap'], w: 15 },
    kauf:    { n: ['Schnäppchenjäger', 'Bargain hunter'],  s: ['Einkaufen wird billiger', 'Buying gets cheaper'], x: ['Einkauf {} % günstiger', 'Buying {}% cheaper'], w: 7, minus: true },
    bau:     { n: ['Bastlerrabatt', 'Tinkerer discount'],  s: ['Bauen und Aufrüsten wird billiger', 'Building and upgrading gets cheaper'], x: ['Bauen und Aufrüsten {} % günstiger', 'Building and upgrading {}% cheaper'], w: 7, minus: true },
    nase:    { n: ['Spürnase', 'Keen nose'],               s: ['Mehr Teile und Fundstücke', 'More parts and finds'], x: ['Teile und Fundstücke +{} %', 'Parts and finds +{}%'], w: 20 },
    kuehl:   { n: ['Kühler Kopf', 'Cool head'],            s: ['Maschinen werden weniger heiß', 'Machines heat up less'], x: ['Maschinen erzeugen {} % weniger Hitze', 'Machines produce {}% less heat'], w: 12, minus: true },
    lager:   { n: ['Tetris-Profi', 'Tetris pro'],          s: ['Mehr Platz im Lager', 'More room in storage'], x: ['Lagerplatz +{} %', 'Storage +{}%'], w: 40 },
    trading: { n: ['Nerven aus Stahl', 'Nerves of steel'], s: ['Höheres Limit auf dem Handy', 'Higher limit on your phone'], x: ['Trading-Limit +{} %', 'Trading limit +{}%'], w: 30 },
    offline: { n: ['Nachtschicht', 'Night shift'],         s: ['Der Hof arbeitet länger ohne dich', 'The yard works longer without you'], x: ['Offline-Zeit +{} %', 'Offline time +{}%'], w: 25 },
    turbo:   { n: ['Mehr Kaffee', 'More coffee'],          s: ['Kaffee wirkt länger', 'Coffee lasts longer'], x: ['Turbo hält {} % länger', 'Turbo lasts {}% longer'], w: 20 },
  };

  /* ---------- Konkurrenten: einer nach dem anderen, endlos ---------- */
  const KONKURRENT = ['Rostfrei Recycling', 'Blechbande', 'Schrott & Söhne', 'Altmetall König', 'Kabelsalat', 'Container Club', 'Presswerk Prinz', 'Metall Mafiosi', 'Mega Mulde', 'Zerlege Zentrum', 'Titan Trödel', 'Orbit Abfuhr'];

  /* ---------- Einstieg: kurze Ziele ohne Handlung. z: [Zähler, Anzahl], frei: schaltet frei, gib: liegt bereit ---------- */
  const ZIEL = [
    { n: ['Zerleg die Waschmaschine', 'Dismantle the washing machine'], x: ['Antippen oder gedrückt halten.', 'Tap it or press and hold.'], z: ['zerlegt', 1], geld: 40, zeig: 'bucht' },
    { n: ['Räum den Haufen ins Lager', 'Move the pile to storage'], x: ['Haufen antippen.', 'Tap the pile.'], z: ['getragen', 40], geld: 20, zeig: 'haufen', frei: ['handel'] },
    { n: ['Verkauf den Schrott', 'Sell the scrap'], x: ['Unter „Handel“. Kupfer bringt am meisten.', 'Under "Trade". Copper pays best.'], z: ['verkauft', 40], geld: 40, zeig: 'tab:handel', frei: ['einkauf'] },
    { n: ['Kauf ein Wrack', 'Buy a wreck'], x: ['Unter „Einkauf“ stehen Kleinanzeigen.', 'Find classifieds under "Buy".'], z: ['gekauft', 1], geld: 50, zeig: 'tab:einkauf' },
    { n: ['Zerleg Kombi und Minibagger', 'Dismantle estate car and mini digger'], x: ['Darin stecken Teile für deinen ersten Kran.', 'They hide the parts for your first crane.'], z: ['geschenk', 2], geld: 80, zeig: 'bucht', gib: { wracks: [['kombi', .3, ['autobatterie', 'scheinwerfer']], ['minibagger', .2, ['baggerarm']]] }, frei: ['werkbank'] },
    { n: ['Bau einen Greifkran', 'Build a grab crane'], x: ['Baggerarm + Waschmaschinenmotor + Autobatterie. Stell ihn neben den Ankunftsplatz.', 'Digger arm + washer motor + car battery. Put it next to the arrival bay.'], z: ['gebaut:greifkran', 1], geld: 120, zeig: 'tab:werkbank', gib: { teile: ['waschmotor'] } },
    { n: ['Bau einen Trage-Roboter', 'Build a carrier robot'], x: ['Räder + Motor + Sensor. Einkaufswagen und Mopedmotor liegen bereit.', 'Wheels + motor + sensor. Shopping cart and moped engine are ready.'], z: ['gebaut:traeger', 1], geld: 120, zeig: 'tab:werkbank', gib: { teile: ['einkaufswagen', 'mopedmotor', 'scheinwerfer'] } },
    { n: ['Schließ einen Liefervertrag ab', 'Sign a supply contract'], x: ['Dann kommt der Schrott von allein.', 'Then scrap arrives by itself.'], z: ['vertraege', 1], geld: 100, zeig: 'tab:einkauf', frei: ['vertrag', 'ausbau'] },
    { n: ['Rüste 5-mal auf', 'Upgrade 5 times'], x: ['Unter „Ausbau“. Der Engpass ist orange.', 'Under "Upgrade". The bottleneck is orange.'], z: ['getunt', 5], geld: 150, zeig: 'tab:ausbau' },
    { n: ['Mach deinen ersten Short', 'Make your first short'], x: ['Handy oben rechts. Voltaro ruft Autos zurück: Wer auf fallende Kurse setzt, verdient.', 'Phone, top right. Voltaro is recalling cars: bet on falling prices and earn.'], z: ['trades', 1], geld: 150, zeig: 'handy', frei: ['handy'], skript: 'ersterShort' },
    { n: ['Bau eine Schrottpresse', 'Build a scrap press'], x: ['Druck + Motor + Energie. Ballen bringen doppelt so viel wie loser Stahl.', 'Pressure + motor + power. Bales sell for twice as much as loose steel.'], z: ['gebaut:presse', 1], geld: 300, zeig: 'tab:werkbank', gib: { teile: ['wagenheber', 'waschmotor', 'autobatterie'] } },
    { n: ['Gewinn eine Auktion', 'Win an auction'], x: ['Große Posten, unbekannter Inhalt.', 'Big lots, unknown contents.'], z: ['auktion', 1], geld: 300, zeig: 'tab:einkauf', frei: ['auktion'] },
    { n: ['Kauf ein Grundstück', 'Buy a plot'], x: ['Mehr Platz für Maschinen.', 'More room for machines.'], z: ['grund', 1], geld: 500, zeig: 'tab:ausbau', frei: ['grund'] },
    { n: ['Bau einen Schmelzofen', 'Build a smelter'], x: ['Hitze + Behälter + Energie. Macht Barren aus Kupfer und Alu.', 'Heat + container + power. Turns copper and aluminium into ingots.'], z: ['gebaut:ofen', 1], geld: 700, zeig: 'tab:werkbank', gib: { teile: ['herdplatte', 'trommel', 'autobatterie'] } },
    { n: ['Bau einen Lieferwagen', 'Build a delivery van'], x: ['Räder + Motor + Behälter. Danach verdient der Hof auch ohne dich.', 'Wheels + motor + container. After that the yard earns without you.'], z: ['gebaut:laster', 1], geld: 1000, zeig: 'tab:werkbank', gib: { teile: ['einkaufswagen', 'mopedmotor', 'oelfass'] } },
    { n: ['Erfüll einen Auftrag', 'Complete an order'], x: ['Zahlt mehr als der Markt, hat aber eine Frist.', 'Pays more than the market but has a deadline.'], z: ['auftraege', 1], geld: 1200, zeig: 'tab:handel', frei: ['auftrag'] },
    { n: ['Entdeck ein geheimes Rezept', 'Discover a secret recipe'], x: ['Probier an der Werkbank neue Kombinationen. Tipp: etwas, das saugt, plus etwas, das anzieht.', 'Try new combinations at the workbench. Hint: something that sucks plus something that attracts.'], z: ['entdeckt', 1], geld: 1500, zeig: 'tab:werkbank', gib: { teile: ['staubsauger', 'lautsprecher', 'autobatterie'] } },
    { n: ['Restaurier ein Fundstück', 'Restore a find'], x: ['Unter „Firma“, Museum. Jedes ausgestellte Stück gibt einen Dauerbonus.', 'Under "Company", museum. Every exhibit gives a permanent bonus.'], z: ['restauriert', 1], geld: 2000, zeig: 'tab:firma', frei: ['firma', 'museum'], gib: { fund: 'zwerg64' } },
    { n: ['Kauf Anteile an der Konkurrenz', 'Buy shares of a competitor'], x: ['Unter „Firma“. Je tiefer ihr Kurs, desto billiger.', 'Under "Company". The lower their price, the cheaper.'], z: ['anteile', 1], geld: 5000, zeig: 'tab:firma', frei: ['uebernahme', 'bank'] },
    { n: ['Bau die Startrampe', 'Build the launch pad'], x: ['Eine Rakete aus Schrott öffnet den nächsten Standort. Dein Hof läuft weiter.', 'A rocket made of scrap opens the next site. Your yard keeps running.'], z: ['raketenstufe', 1], geld: 9000, zeig: 'tab:firma', frei: ['rakete'] },
  ];

  /* ---------- Danach: endlose Ziele, die mitwachsen ---------- */
  const ENDLOS = [
    { id: 'zerlegt',       n: ['Zerleg {} Wracks', 'Dismantle {} wrecks'], a: z => 12 + z.stufe * 2 },
    { id: 'umsatz',        n: ['Mach {} Umsatz', 'Make {} in sales'], a: (z, m) => m * 4, art: 'geld' },
    { id: 'getunt',        n: ['Rüste {}-mal auf', 'Upgrade {} times'], a: z => 15 + Math.floor(z.stufe * .8) },
    { id: 'auktion',       n: ['Gewinn {} Auktionen', 'Win {} auctions'], a: () => 2, frei: 'auktion' },
    { id: 'auftraege',     n: ['Erfüll {} Aufträge', 'Complete {} orders'], a: () => 2, frei: 'auftrag' },
    { id: 'tradingPlus',   n: ['Verdien {} mit Trading', 'Earn {} from trading'], a: (z, m) => m * .8, art: 'geld', frei: 'handy' },
    { id: 'verschmolzen',  n: ['Bau {}-mal Teile zusammen', 'Combine parts {} times'], a: () => 3 },
    { id: 'gold',          n: ['Fang {} goldene Schrauben', 'Catch {} golden bolts'], a: () => 3 },
    { id: 'gebautGesamt',  n: ['Bau {} Maschinen', 'Build {} machines'], a: () => 2 },
    { id: 'verarbeitet',   n: ['Verarbeite {} Schrott', 'Process {} of scrap'], a: (z, m, kg) => kg * 60 * 5, art: 'kg' },
  ];

  /* ---------- Erfolge ---------- */
  const ERFOLG = [
    ['hundert', ['Abrissunternehmen', 'Demolition firm'], ['Zerleg 100 Wracks', 'Dismantle 100 wrecks'], z => z.zaehler.zerlegt >= 100],
    ['tausend', ['Kahlschlag', 'Clean sweep'], ['Zerleg 10.000 Wracks', 'Dismantle 10,000 wrecks'], z => z.zaehler.zerlegt >= 1e4],
    ['kunst', ['Das ist Kunst', 'It is art'], ['Verkauf ein Kunstwerk', 'Sell an artwork'], z => (z.zaehler.kunst || 0) >= 1],
    ['feilsch', ['Was letzte Preis?', 'Final price?'], ['Handle 10-mal erfolgreich', 'Haggle successfully 10 times'], z => (z.zaehler.gefeilscht || 0) >= 10],
    ['plaene', ['Notizbuch voll', 'Notebook full'], ['Kenne 12 Baupläne', 'Know 12 blueprints'], z => Object.keys(z.rezepte).length >= 12],
    ['squeeze', ['Den Squeeze überlebt', 'Survived the squeeze'], ['Schließ einen Short während eines Squeeze im Plus', 'Close a short in profit during a squeeze'], z => (z.zaehler.squeezeSieg || 0) >= 1],
    ['margin', ['Lehrgeld', 'Tuition fee'], ['Werde einmal liquidiert', 'Get liquidated once'], z => (z.zaehler.liquidiert || 0) >= 1],
    ['wolf', ['Wolf vom Wertstoffhof', 'Wolf of Waste Street'], ['Gewinn 50 Trades', 'Win 50 trades'], z => (z.zaehler.tradesPlus || 0) >= 50],
    ['uebernahme', ['Feindliche Übernahme', 'Hostile takeover'], ['Übernimm einen Konkurrenten', 'Take over a competitor'], z => z.konkurrent.k >= 1],
    ['monopol', ['Monopol', 'Monopoly'], ['Übernimm 5 Konkurrenten', 'Take over 5 competitors'], z => z.konkurrent.k >= 5],
    ['zwerge', ['Zwergenaufstand', 'Gnome uprising'], ['Produzier 1.000 Gartenzwerge', 'Produce 1,000 gnomes'], z => (z.zaehler['mat:zwerg'] || 0) >= 1000],
    ['million', ['Schrottmillionär', 'Scrap millionaire'], ['Besitz 1 Mio. €', 'Own €1 million'], z => z.geld >= 1e6],
    ['milliarde', ['Schrottmilliardär', 'Scrap billionaire'], ['Besitz 1 Mrd. €', 'Own €1 billion'], z => z.geld >= 1e9],
    ['stufe25', ['Großbetrieb', 'Big business'], ['Erreiche Firmenstufe 25', 'Reach company level 25'], z => z.stufe >= 25],
    ['stufe100', ['Imperium', 'Empire'], ['Erreiche Firmenstufe 100', 'Reach company level 100'], z => z.stufe >= 100],
    ['standort', ['Filialleiter', 'Branch manager'], ['Betreib 2 Standorte', 'Run 2 sites'], z => z.hoefe.length >= 2],
    ['planet', ['Interplanetar', 'Interplanetary'], ['Betreib 5 Standorte', 'Run 5 sites'], z => z.hoefe.length >= 5],
    ['museum', ['Kurator', 'Curator'], ['Stell 10 Fundstücke aus', 'Exhibit 10 finds'], z => Object.keys(z.museum).length >= 10],
  ];

  /* ---------- Kleinanzeigen-Texte ---------- */
  const ANZEIGE = {
    waschmaschine: [['Schleudert noch. Aber durchs ganze Bad.', 'Still spins. Across the whole bathroom.'], ['An Bastler. Socke gratis.', 'For tinkerers. Free sock.'], ['Abholung 5. Stock, kein Aufzug, viel Glück.', 'Pickup 5th floor, no lift, good luck.']],
    kuehlschrank: [['Kühlt nicht, wärmt aber auch nicht.', 'Does not cool, but does not heat either.'], ['Inhalt bitte mitnehmen. Fragen Sie nicht.', 'Please take contents too. Do not ask.']],
    herd: [['Nur Stufe 9 geht. Dafür richtig.', 'Only level 9 works. But properly.'], ['Privatverkauf, keine Rücknahme, keine Schnitzel.', 'Private sale, no returns, no schnitzels.']],
    sperrmuell: [['Alles muss raus. Oma zieht um.', 'Everything must go. Grandma is moving.'], ['Keller voll, Nerven leer. Bitte kompletten Haufen abholen.', 'Basement full, nerves empty. Please take the whole pile.'], ['Irgendwas ist da bestimmt noch gut.', 'Something in there is surely still good.']],
    moped: [['Sprang 2011 noch an.', 'Started just fine in 2011.'], ['Papiere vom Hund gefressen.', 'Dog ate the papers.']],
    einkauf: [['Woher? Vom Supermarkt. Weiter keine Angaben.', 'From where? The supermarket. No further comment.']],
    kleinwagen: [['TÜV neu. Also, neu nötig.', 'New inspection. As in: needed.'], ['Rentnerfahrzeug. Rentner war 24.', 'Driven by a pensioner. Pensioner was 24.'], ['Hat Charakter, vor allem im Unterboden.', 'Has character, mostly in the underbody.']],
    kombi: [['Bodenblech optional.', 'Floor panel optional.'], ['Familienkutsche, klebt innen.', 'Family wagon, sticky inside.']],
    wohnwagen: [['Vorzelt inklusive, Wespennest auch.', 'Awning included, wasp nest too.']],
    spielautomat: [['Schluckt Münzen, gibt nichts zurück. Wie mein Ex.', 'Takes coins, gives nothing back. Like my ex.']],
    transporter: [['Ex-Bäckerei. Riecht nach Brötchen und Rost.', 'Ex-bakery. Smells of rolls and rust.']],
    traktor: [['Läuft. Nur nicht hier.', 'Runs. Just not here.']],
    std: [['Defekt, an Bastler. Keine Garantie, kein Versand.', 'Broken, for tinkerers. No warranty, no shipping.'], ['Nur Selbstabholer. Was letzte Preis? Der da.', 'Pickup only. Final price? That one.'], ['Habe keinen Platz mehr. Meine Frau sagt das.', 'No more space. According to my wife.']],
  };
  const NAMEN = ['Gerd M.', 'Uschi', 'Kevin99', 'Fam. Pohl', 'Torben', 'Oma Hilde', 'Schrauber_82', 'Yusuf', 'Bärbel K.', 'Marcel', 'Frau Lind', 'Dennis_R', 'Hausverwaltung', 'Ewa', 'Mirko'];

  const KUNSTTITEL = [
    ['Ohne Titel (Rost I)', 'Untitled (Rust I)'], ['Dialog zweier Schrauben', 'Dialogue of two screws'], ['Heimat, elektrisch', 'Home, electric'],
    ['Der Nachbar grillt', 'The neighbour is grilling'], ['Fortschritt, gebraucht', 'Progress, second-hand'], ['Montag, 7 Uhr', 'Monday, 7 a.m.'],
    ['Bitte nicht setzen', 'Please do not sit'], ['Selbstbildnis als Toaster', 'Self-portrait as toaster'], ['Stau vor dem Paradies', 'Traffic jam before paradise'], ['Restmüll der Gefühle', 'Residual waste of feelings'],
  ];

  /* ---------- Was ist neu ---------- */
  const VERSION = '1.3.2';
  const NOTIZEN = [
    { v: '1.3.2', d: '01.01.2027', n: ['Schnellere Updates', 'Faster updates'], p: [
      ['Neue Versionen kommen jetzt gleich beim Öffnen an', 'New versions now arrive as soon as you open the game'],
    ] },
    { v: '1.3.1', d: '01.01.2027', n: ['Der Hof bleibt da', 'The yard stays put'], p: [
      ['Nach dem Bau eines Roboters verschwindet der Hof nicht mehr', 'The yard no longer vanishes after you build a robot'],
      ['Verliert dein Gerät das 3D-Bild, holt das Spiel es zurück', 'If your device loses the 3D picture, the game brings it back'],
    ] },
    { v: '1.3', d: '01.01.2027', n: ['Volles Bild und Querformat', 'Full picture and landscape'], p: [
      ['Auf dem iPhone reicht das Bild jetzt bis ganz nach unten', 'On iPhone the picture now reaches the very bottom'],
      ['Mehr vom Hof zu sehen: Der braune Streifen hinter den Knöpfen ist weg', 'See more of your yard: the brown strip behind the buttons is gone'],
      ['Auf dem iPad kannst du auch quer spielen und jederzeit drehen', 'On iPad you can play in landscape and turn at any time'],
      ['Google-Anmeldung, Freunde und Clans sind eingeschaltet', 'Google sign-in, friends and clans are switched on'],
    ] },
    { v: '1.2', d: '01.01.2027', n: ['Spiel als Web-App', 'Game as a web app'], p: [
      ['Anmeldung mit Google, auch Spielen ohne Anmeldung geht', 'Sign in with Google, or play without signing in'],
      ['Eigenes Symbol auf dem Home-Bildschirm', 'Its own icon on your Home Screen'],
      ['Startet auch ohne Internet', 'Starts without internet too'],
    ] },
    { v: '1.1', d: '01.01.2027', n: ['Freunde und Clans', 'Friends and clans'], p: [
      ['Jeder Spieler hat einen Namen und eine einmalige Kennung mit #', 'Every player has a name and a unique ID with #'],
      ['Freunde hinzufügen und ihren Schrottplatz live ansehen', 'Add friends and watch their scrapyard live'],
      ['Clans gründen und gegeneinander um seltene Sonderposten bieten, 3, 8 oder 24 Stunden lang', 'Create clans and bid against each other for rare special lots that stay open for 3, 8 or 24 hours'],
      ['Sechs neue Wracks, zum Beispiel Dampflok und Riesenroboter', 'Six new wrecks, such as a steam locomotive and a giant robot'],
      ['Einführung in alle Funktionen, im Menü unter „So geht’s“', 'An introduction to everything, in the menu under "How to play"'],
      ['Ein Spielstand pro Konto, und jedes Gerät behält seinen eigenen', 'One save per account, and each device keeps its own'],
    ] },
    { v: '1.0', d: '31.12.2026', n: ['Der Hof öffnet', 'The yard opens'], p: [
      ['Endlos wachsen: Hinterhof, Wüste, Mond, Tiefsee und dann ein Planet nach dem anderen', 'Endless growth: backyard, desert, moon, deep sea and then planet after planet'],
      ['16 Maschinen, die du aus Fundteilen selbst zusammenbaust', '16 machines you build yourself from salvaged parts'],
      ['Nebenjob auf dem Handy: Short und Long mit Hebel, Gerüchten, Margin Call und Short Squeeze', 'Side hustle on the phone: shorts and longs with leverage, rumours, margin calls and short squeezes'],
      ['Auktionen, Kleinanzeigen mit Feilschen, Lieferverträge, Aufträge', 'Auctions, classifieds with haggling, supply contracts, orders'],
      ['Bonuskarten bei jeder Firmenstufe, Kredit, Übernahmen, Museum', 'Bonus cards at every company level, loans, takeovers, museum'],
      ['3 Spielstände, Deutsch und Englisch', '3 save slots, German and English'],
    ] },
  ];

  return { MATERIAL, MATLISTE, TAG, SELTEN, TEILE, MACKE, BAU, NACHBAR, WRACK, VERTRAG, STANDORT, standort, FAKTOR, TEURER, GRUND, WETTER, EREIGNIS, KUNDE, FUND, RAKETE, KARTE, KONKURRENT, ZIEL, ENDLOS, ERFOLG, ANZEIGE, NAMEN, KUNSTTITEL, VERSION, NOTIZEN };
})();

if (typeof module !== 'undefined') { module.exports = { Daten, _, setzeSprache }; }
