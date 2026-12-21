// Source-space silhouettes on the supplied 1774 × 887 texture. Keep the original
// art intact and cache each moving part once, avoiding per-frame clip paths.
export const WIDTH = 1774
export const HEIGHT = 887
const hero =
  'M940 516V495H945V489H951V483H966V473H991V477H1000V482H1015V477H1034V449H1039V439H1045V434H1050V429H1056V424H1063V420H1092V424H1101V429H1110V436H1120V445H1131V484H1126V495H1119V503H1106V513H1126V526H1139V547H1123V554H1117V577H1128V583H1141V601H1095V586H1091V572H1045V581H1035V591H1025V603H985V585H995V580H1001V572H1008V565H1015V553H1025V548H999V540H975V524H989V516H974V510H964V516Z'
const sword = 'M1128 501H1144L1149 506L1196 476H1214V466H1252V484L1237 504L1160 540V552H1145L1128 501Z'
const goblin =
  'M1296 451V426H1303V416H1325V421H1336V426H1345V447H1340V465H1345V493H1361V476H1352V448H1375V452H1386V445H1394V441H1423V446H1430V451H1453V446H1483V459H1478V470H1471V480H1458V487H1449V492H1468V497H1481V507H1490V518H1496V528H1501V544H1495V549H1487V554H1466V562H1475V569H1483V576H1493V583H1498V601H1457V588H1448V577H1432V580H1423V576H1406V588H1400V601H1350V580H1360V575H1371V563H1379V557H1391V544H1401V533H1369V540H1352V526H1346V521H1329V493H1324V487H1316V474H1306V449Z'
const arm =
  'M560 272V254H566V245H577V239H599V245H604V252H616V261H627V268H634V290H628V297H617V303H612V310H620V327H615V337H607V347H599V357H587L575 346V321L591 311V292H580V287H573V277Z'
const flag =
  'M1234 193H1258V201H1276V205H1292V212H1319V219H1335V224H1350V231H1367V237H1379V252H1329L1340 265H1330L1365 307H1346V302H1332V296H1321V292H1306V286H1289V280H1278V274H1265V268H1251V264H1234Z'

function cutout(image, x, y, w, h, path) {
  const sprite = document.createElement('canvas')
  sprite.width = w
  sprite.height = h
  const c = sprite.getContext('2d')
  c.translate(-x, -y)
  c.clip(new Path2D(path))
  c.drawImage(image, 0, 0)
  return sprite
}

export function makeAtlas(image) {
  return {
    knight: cutout(image, 939, 418, 203, 188, hero),
    helm: cutout(
      image,
      1032,
      418,
      104,
      90,
      'M1034 475V449H1039V439H1045V434H1050V429H1056V424H1063V420H1092V424H1101V429H1110V436H1120V445H1131V484H1126V495H1119V503H1085L1065 485Z'
    ),
    belt: cutout(image, 1036, 520, 61, 40, 'M1042 523L1086 531L1094 552L1069 558L1036 540Z'),
    arm: cutout(
      image,
      1036,
      495,
      104,
      57,
      'M1038 511L1048 499L1074 497L1089 513L1102 514L1102 518L1125 521L1125 526L1139 526L1139 547L1111 550L1100 541L1081 539L1075 532L1056 532L1043 523Z'
    ),
    goblinHead: cutout(
      image,
      1351,
      439,
      136,
      86,
      'M1363 477H1352V448H1375V452H1386V445H1394V441H1423V446H1430V451H1453V446H1483V459H1478V470H1471V480H1458V487H1449V492H1429V511H1421V519H1409V524H1389V519H1378V516H1368V486Z'
    ),
    club: cutout(
      image,
      1296,
      414,
      73,
      128,
      'M1296 451V426H1303V416H1325V421H1336V426H1345V447H1340V465H1345V493L1367 535L1354 540L1331 496H1324V487H1316V474H1306V449Z'
    ),
    smithHammer: cutout(
      image,
      558,
      237,
      78,
      83,
      'M560 272V254H566V245H577V239H599V245H604V252H616V261H627V268H634V290H628V297H617V303H612V310H605V318H601V304H590V293H580V287H573V277Z'
    ),
    blade: cutout(image, 1127, 465, 128, 90, sword),
    goblin: cutout(image, 1295, 415, 207, 190, goblin),
    hammer: cutout(image, 559, 238, 78, 121, arm),
    flag: cutout(image, 1234, 192, 150, 120, flag),
    shield: cutout(
      image,
      788,
      314,
      88,
      86,
      'M793 335L810 318L837 314L857 322L872 340L872 366L858 388L837 395L813 392L794 374Z'
    ),
    chest: cutout(image, 304, 493, 127, 117, 'M306 507L344 492L420 498L430 508V591L397 610H305Z'),
  }
}

// World layers behind the combatants. The road uses low-contrast grassy tussocks
// on the same five-pixel grid as the original composition.
function meadow(c) {
  let seed = 1251
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.save()
  const ground = new Path2D(
    'M932 469H1020V421H1135V445H1169V450H1266V460H1286V410H1349V428H1428V434H1488V489H1507V565H1511V608H1337V583H1325V555H1230V572H1190V583H1173V611H973V556H927Z'
  )
  const grass = c.createLinearGradient(0, 414, 0, 615)
  grass.addColorStop(0, '#344d32')
  grass.addColorStop(0.26, '#4b673f')
  grass.addColorStop(0.65, '#7b853f')
  grass.addColorStop(1, '#919b3c')
  c.fillStyle = grass
  c.fill(ground)
  c.clip(ground)
  for (let i = 0; i < 520; i++) {
    const x = 925 + Math.floor(rand() * 118) * 5
    const y = 420 + Math.floor(rand() * 39) * 5
    c.fillStyle = rand() < 0.45 ? '#d5c85535' : '#343a2a36'
    c.fillRect(x, y, rand() < 0.75 ? 5 : 15, 5)
    if (rand() > 0.72) c.fillRect(x + 5, y - 5, 5, 10)
  }
  c.restore()
}

const palettes = [
  null,
  ['#0b3b5b', '#0a795e', '#82ffc4'],
  ['#101643', '#413889', '#89bafa'],
  ['#572135', '#ad4135', '#ffbe82'],
  ['#260b45', '#792c81', '#e596ff'],
]

function backdrop(c, zone) {
  const colors = palettes[zone]
  if (!colors) return
  c.save()
  const skyMask = new Path2D(
    'M825 0V60H866V72H879V83H893V100H905V123H919V149H924V176H928V193H933V239H925V258H914V289H924V303H930V331H916V367H926V384H945V374H954V370H960V382H977V399H992V413H1031V404H1045V397H1056V389H1075V381H1084V371H1106V379H1111V395H1121V403H1128V412H1153V401H1164V384H1173V366H1188V358H1199V395H1225V365H1236V352H1268V340H1296V359H1306V374H1316V384H1338V372H1358V381H1390V370H1404V357H1427V351H1446V344H1460V326H1479V310H1443V318H1425V310H1382V303H1398V295H1410V276H1421V261H1432V243H1450V224H1466V203H1480V190H1451V177H1450V170H1466V159H1480V143H1496V130H1510V113H1472V96H1491V78H1503V61H1517V31H1540V0Z'
  )
  c.clip(skyMask)
  const sky = c.createLinearGradient(0, 0, 0, 402)
  sky.addColorStop(0, '#0b1323')
  sky.addColorStop(0.75, colors[0])
  sky.addColorStop(1, colors[1])
  c.fillStyle = sky
  c.fillRect(810, 0, 750, 425)
  // Forest, caverns, broken watchtowers, and finally a dark eclipse.
  if (zone === 2) {
    for (const [x, rows] of [
      [936, 21],
      [996, 14],
      [1056, 27],
      [1116, 18],
      [1176, 16],
      [1236, 11],
      [1296, 24],
      [1356, 17],
      [1416, 14],
      [1476, 20],
    ]) {
      for (let j = 0; j < rows; j++) {
        const w = Math.ceil((1 - j / rows) * 8) * 5
        c.fillStyle = '#091122'
        c.fillRect(x - w, j * 8, w * 2, 8)
        c.fillStyle = j > rows * 0.63 ? '#283a60' : '#111e37'
        c.fillRect(x + w - 5, j * 8, 5, 8)
      }
    }
  } else {
    for (let y = -8; y <= 8; y++) {
      const w = Math.round(Math.sqrt(68 - y * y))
      c.fillStyle = colors[2]
      c.fillRect(1088 - w * 6, 163 + y * 6, w * 12, 6)
      if (zone === 4 && Math.abs(y) < 8) {
        const r = Math.round(Math.sqrt(51 - y * y))
        c.fillStyle = '#130f24'
        c.fillRect(1088 - r * 6, 163 + y * 6, r * 12, 6)
      }
    }
  }
  for (const [x, h] of [
    [950, 152],
    [1030, 105],
    [1080, 77],
    [1142, 138],
    [1340, 70],
    [1410, 115],
  ]) {
    c.fillStyle = '#09142999'
    if (zone === 1) {
      for (let i = 0; i < 16; i++) {
        const w = i * 4 - (i > 5 ? 8 : 0) - (i > 11 ? 9 : 0)
        c.fillRect(x - w, 410 - h + Math.round((h * i) / 16), 2 * w, Math.ceil(h / 16))
      }
    } else if (zone === 3) {
      c.fillRect(x, 410 - h, 48, h)
      for (let i = 0; i < 3; i++) c.fillRect(x + 18 * i, 398 - h, 12, 12)
      c.fillStyle = '#feac5888'
      c.fillRect(x + 19, 437 - h, 8, 21)
    } else {
      for (let i = 0; i < 14; i++) {
        const w = i * (zone === 2 ? 2 : 4)
        const y = 410 - h + Math.round((h * i) / 14)
        c.fillStyle = '#091429'
        c.fillRect(x - w, y, 2 * w, Math.ceil(h / 14))
        if (zone === 2) {
          c.fillStyle = '#2b5390'
          c.fillRect(x - w, y, w, Math.ceil(h / 14))
          c.fillStyle = '#6fbfef'
          c.fillRect(x - w, y, 4, Math.ceil(h / 14))
        }
      }
    }
  }
  c.restore()
}

export function landscape(image, zone) {
  const field = document.createElement('canvas')
  field.width = WIDTH
  field.height = HEIGHT
  const c = field.getContext('2d')
  c.drawImage(image, 0, 0)
  meadow(c)
  // The empty wall behind the raised hammer and the sky behind the banner.
  for (const [path, color, width] of [
    [arm, '#813a1b', 8],
    [flag, '#0b1323', 14],
  ]) {
    const shape = new Path2D(path)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(shape)
    c.fillStyle = color
    c.fill(shape)
  }
  c.fillStyle = '#5d2415'
  c.fillRect(591, 230, 5, 78)
  c.fillStyle = '#a85422'
  c.fillRect(596, 230, 3, 78)
  c.fillRect(568, 263, 9, 26)
  backdrop(c, zone)
  // Preserve the staff where the sky meets the standard.
  c.drawImage(image, 1200, 170, 36, 270, 1200, 170, 36, 270)
  if (zone > 0) {
    const colors = palettes[zone]
    c.fillStyle = colors[1] + '33'
    c.fillRect(0, 0, WIDTH, HEIGHT)
  }
  return field
}
