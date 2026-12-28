// The tunes everybody knows by the fire, in ABC (abc.js). All of them are old enough to be nobody's, but for the last, which is ours. A new one is a text here, and nothing else: its chord symbols are what the chords, the bass and the second voice are made of. Author: wingnut.
"use strict";
const TUNES = [
  `X:1
T:Drunken Sailor
C:Shanty
M:4/4
L:1/8
Q:1/4=168
K:Ddor
|:"Dm"A2AA A2AA|A2D2 F2A2|"C"G2GG G2GG|G2C2 E2G2|
"Dm"A2AA A2AA|A2B2 c2d2|"C"c2A2 G2E2|"Dm"D4 D4:|
|:"Dm"A6 A2|A2D2 F2A2|"C"G6 G2|G2C2 E2G2|
"Dm"A6 A2|A2B2 c2d2|"C"c2A2 G2E2|"Dm"D4 D4:|`,
  `X:2
T:The Swallowtail Jig
C:Traditional
M:6/8
L:1/8
Q:3/8=108
K:Edor
|:"Em"GEE BEE|GEE BAG|"D"FDD ADD|dcd "Bm"AGF|
"Em"GEE BEE|GEE B2c|"D"dcd "Bm"AGF|"Em"GEE E3:|
|:"Em"Bcd e2f|e2f edB|Bcd e2f|"D"edB d3|
"Em"Bcd e2f|e2f edB|"D"dcd "Bm"AGF|"Em"GEE E3:|`,
  `X:3
T:The Kesh Jig
C:Traditional
M:6/8
L:1/8
Q:3/8=112
K:G
|:"G"G3 GAB|"D"A3 ABd|"G"edd gdd|"C"edB "D"dBA|
"G"G3 GAB|"D"A3 ABd|"G"edd gdB|"D"AGF "G"G3:|
|:"G"B2B dBd|"C"ege "G"dBA|"G"B2B dBG|"D"ABA AGA|
"G"B2B dBd|"C"ege "G"dBd|"C"g3 "D"aga|"G"bgg g3:|`,
  `X:4
T:Greensleeves
C:Traditional
M:6/8
L:1/8
Q:3/8=62
K:Am
A|:"Am"c2d e>fe|"G"d2B G>AB|"Am"c2A A>^GA|"E"B2^G E2A|
"Am"c2d e>fe|"G"d2B G>AB|"Am"c>BA "E"^G>^F^G|"Am"A3 A3:|
|:"C"g3 g>fe|"G"d2B G>AB|"Am"c2A A>^GA|"E"B2^G E3|
"C"g3 g>fe|"G"d2B G>AB|"Am"c>BA "E"^G>^F^G|"Am"A3 A3:|`,
  `X:5
T:Auld Lang Syne
C:Traditional
M:4/4
L:1/8
Q:1/4=96
K:F
C2|"F"F3F F2A2|"C"G3F G2A2|"F"F3F A2c2|"Bb"d6 d2|
"F"c3A A2F2|"C"G3F G2A2|"Dm"F3D "Bb"D2C2|"F"F6 d2|
"F"c3A A2F2|"C"G3F G2d2|"F"c3A A2c2|"Bb"d6 f2|
"F"c3A A2F2|"C"G3F G2A2|"Dm"F3D "Bb"D2C2|"F"F6|`,
  `X:6
T:Hearthlight
C:Wingnut
M:3/4
L:1/8
Q:1/4=126
K:D
|:"D"F2 A2 d2|"A"c3B A2|"Bm"B2 d2 f2|"G"e3d B2|
"D"A2 F2 A2|"G"B3A G2|"Em"E2 G2 B2|"A"A4 A2|
"D"F2 A2 d2|"A"c3d e2|"Bm"f2 e2 d2|"G"B4 d2|
"D"A2 d2 F2|"A"E3F G2|"D"F2 D2 E2|D6:|
|:"G"g3f e2|"D"f2 d2 A2|"Em"B2 e2 g2|"A"f3e c2|
"Bm"d2 f2 b2|"G"b3a g2|"D"f2 a2 d2|"A"e4 A2|
"G"g3f e2|"D"f2 d2 A2|"Em"B2 e2 g2|"A"f3e c2|
"Bm"d2 B2 f2|"G"g2 f2 e2|"A"d2 c2 E2|"D"D6:|`,
];
