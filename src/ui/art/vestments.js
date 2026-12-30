// Six steps each for the shell, lining, trim and the cut edge of a jewel.
// Bastion wears blued plate, Kestrel wears hide and silk, Vesper wears old ivory.
const materials = {
  heavy: [
    ['#30344e #475375 #697da2 #98b5d0 #d8e7ef #fffae0', '#321c49 #54286b #803982 #b34e90 #ed87b4 #ffd6c9'],
    ['#27263f #414377 #56699f #72acd9 #b3e8ff #f6ffff', '#461631 #802536 #c13a36 #fd6632 #ffb547 #fff6a0']
  ],
  light: [
    ['#4a2932 #763b30 #a65331 #d88244 #fbb968 #fff4bb', '#102942 #095068 #087884 #0aa59f #38d9c3 #95ffe1'],
    ['#352439 #593651 #94423a #d76736 #ffc272 #fff0c8', '#112748 #104569 #127a90 #05bea9 #65f87d #fffda5']
  ],
  death: [
    ['#47364b #796379 #a88c91 #d3b49c #eed9b5 #fff5d6', '#261c43 #462264 #743993 #a357cd #ce8ff2 #f7d9ff'],
    ['#37233e #663c65 #a2608e #cf99a0 #eacdac #fffce4', '#231545 #37227a #6936bd #b84bda #ff82e1 #ffdfed']
  ]
}
const trim = [
  '#452531 #6c4136 #9d603f #c48553 #edb174 #ffe4ab',
  '#693039 #a25432 #db8436 #ffb94c #ffe584 #fff7ae'
]
const gems = {
  heavy: ['#f14d26 #ffcb3c #fffcb8', '#fa4c1a #ffb323 #fffa98'],
  light: ['#02aea0 #49ffd7 #eaffff', '#42d472 #b0ff3e #ffffb7'],
  death: ['#12bc9a #6dfbbc #e9ffd8', '#02cdd6 #64ffff #f2ffff']
}

function palette(kind, relic, rank) {
  const [metal, cloth] = materials[kind][+relic]
  const colors = [metal, cloth, trim[+(rank >= 2)], gems[kind][+relic]].join(' ').split(' ')
  const ink = { '#': '#100f20', k: '#201a32' }
  const swatches = 'dmsciW123456btogyYeE*'
  for (let i = 0; i < swatches.length; i++) ink[swatches[i]] = colors[i]
  return ink
}

// Stamps carry their own single-pixel keyline. Transparent notches inside
// the larger stamps let underlayers show through, e.g. the split tabard.
function canvas(c, ink) {
  const pixels = new Array(24 * 24)
  function stamp(x, y, rows, flip = false, outline = true) {
    const width = Math.max(...rows.map(row => row.length))
    const horizontal = i => x + (flip ? width - i - 1 : i)
    function dot(x, y, paint) {
      if (x >= 0 && x < 24 && y >= 0 && y < 24) pixels[y * 24 + x] = paint
    }
    if (outline) rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue
        const px = horizontal(i), py = y + j
        dot(px - 1, py, '#')
        dot(px + 1, py, '#')
        dot(px, py - 1, '#')
        dot(px, py + 1, '#')
      }
    })
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') dot(horizontal(i), y + j, row[i])
      }
    })
  }
  const mark = (x, y, rows, flip) => stamp(x, y, rows, flip, false)
  function finish() {
    for (let y = 0; y < 24; y++) {
      for (let x = 0; x < 24;) {
        const index = y * 24 + x
        const paint = pixels[index]
        let width = 1
        while (x + width < 24 && pixels[index + width] === paint) width++
        if (paint) {
          c.fillStyle = ink[paint]
          c.fillRect(x, y, width, 1)
        }
        x += width
      }
    }
  }
  return { stamp, mark, finish }
}

function crest(p, kind, x, y) {
  if (kind === 'heavy') p(x, y, ['..y', '.yWg', 'yWEgo', '.got', '..t'])
  if (kind === 'light') p(x, y, ['...*E', '..*Ee', '.yEe', '.ge', 'o'])
  if (kind === 'death') p(x, y, ['.iic', 'iWWic', 's#s#s', '.c#s', '.msm'])
}

function helmet({ stamp: p, mark: m }, kind, r, b) {
  const heavy = kind === 'heavy', light = kind === 'light'
  // Rear silhouettes taper into a coif, a scarf or Vesper's cowl.
  if (r >= 1) p(4, 13, light ? [
    '..3222221', '..4332221', '.5433221', '54332221', '33211', '21'
  ] : [
    '...skdmdkd', '..msmsmsmd', '..dmdmdmdmd', '.msmsmsmdmd',
    '.dmdmdmdmdmd', 'msmsmsmdmdmd', 'dddkdkdkdkk'
  ])
  if (r >= 3 || b) p(3, r >= 3 ? 2 : 4, b ? [
    '...6544', '.65443332', '5433212332', '32..1..332', '2.......32'
  ] : ['....544433', '..543322233', '.43221...32', '321......23'])
  p(heavy ? 4 : 5, 6, heavy ? [
    '....iWWiic', '..iWiiccccss', '.iicccsssmmms', 'iccsssmmmmddds',
    'cssmmmdddddddm', 'smmddkkkkkkkkk', 'smdk##########', 'mmdk##########',
    'mmdkdmmskk', 'dmdkkdmdk', 'dmdkkddk', '.ddkkdk', '..ddkk'
  ] : light ? [
    '......Wii', '....Wiiiccsm', '..iicccsmmmds', '.icsssmmsscccW',
    '.ssmmmcsciWiy', 'mmmsciWigyot', 'mmsggoot##kk', 'mdto###keEE',
    'mddk#kekke', 'dmdkkkmd', 'dmdkkmd', '.ddkd', '..dk'
  ] : [
    '.....554433', '...554433322', '..54432221222', '.5443221112344',
    '44332112345iccc', '43321245iicmdkk', '4324iicmdk####', '324ismk###keE',
    '24ismk##kEe#', '2ismk##ke##k', 'ismk#k####kk', 'smkk##kk11k',
    'mk##kk11kk', '2k112211', '332211', '211'
  ])
  if (heavy) {
    m(13, 6, ['yg', 'go', 'go', 'ot', 'ot', 'to', 'gy', 'to', 'to', 'bt'])
    p(5, 10, ['.yiiicciiygggs', 'ggoooogygggoot'])
    if (r > 0 || b) m(12, 12, ['....eEE', '...ee'])
  }
  if (r === 1) {
    p(7, 14, [
      'iisc', 'cmcmd', 'msmssm', 'smsmsmsm', 'mdmdmdmdmd', 'smsmsmsmdm', 'mdmdmdmd'
    ])
    m(6, 9, ['.o', 'oy', 'to', '.o', '.t'])
  }
  if (r >= 2) {
    if (heavy) p(9, 14, [
      'cisciWicsss', 'ms#s#ic#m#m', 'ds#m#cs#m#d', '.m#d#sm#d#d', '.dmdmmddms', '..ddkdddm', '....ddd'
    ])
    else if (light) p(10, 14, ['.......ii', '....ciWcs', '..iccsmm', 'msmmddd', '.dddd', '..dd'])
    else p(10, 15, ['.......i', '...iWWcs', '.icmdmcm', 'cmkskck', '.mksks'])
  }
  if (r >= 3) p(9, 4, ['y...Y...g', 'yg.yYg.go', '.gyggogg', '.ooogott'])
  if (r === 4) {
    m(7, 11, ['gggyYWEyygg', '...#gEo#', '....gt', '....ot', '....to'])
    p(10, 9, ['..y', '.y*g', 'g*EEo', '.gEt', '..o'])
  }
  const wing = heavy ? ['Y', 'yyg', '.yggg', '.gggoo', 'g.oot', 'ygggo', '.got', '..t']
    : light ? ['W', 'iic', '.icsc', '..csci', '55.mss', '.55443', '..432', '...2']
      : ['i', 'ic..W', 'cc..i', 'cs.ic', '.scic', '.cssm', '..sm', '...d']
  if (b || r >= 3) p(1, b ? 6 : 7, wing)
  if (r === 4) p(17, 3, wing, true)
  if (r >= 2) crest(p, kind, 4, 12)
  if (b) {
    p(3, 17, ['..54', '.543', '431', '2.1', '..1'])
    if (r >= 3) p(2, 1, ['6', '55', '.5544', '..54443', '44..4332', '.443322'])
  }
}

function breastplate({ stamp: p, mark: m }, kind, r, b) {
  const heavy = kind === 'heavy', light = kind === 'light'
  if (r >= 2 || b) p(5, 14, b ? [
    '...34322212', '..4322322122', '..32213221122', '.431.13211.22', '32..13221...2', '2...2321', '....321', '....2'
  ] : [
    '.43332222211', '.43213332112', '4321233221122', '43..233221.12', '2...232211..1', '....22111'
  ])
  p(5, 4, [
    '.ics......smm', 'ciWcs2111mcsmm', 'sssiicmmscsmdm', '.mmmicccsmdmd',
    '.cscsmddmmsmd', '.csccsmmscsmd', '.sssmcsmsmddd', '..mdmmsmdddk',
    '..cmddmddmmd', '..ssmmdmddmd', '..dmdmddmdkd', '..mdddddddkd',
    '.msdmddddmddd', '.mdmdmddmdmdd', '.ddkkkddkkkdk'
  ])
  if (r === 0) m(7, 9, ['cmssm#ssmd','mcsmd#msdm','smcmd#dmdm','mmsmd#dddm','msmmd#mdmd'])
  if (r === 1) m(7, 9, ['cscscsmsmd', 'mdmdmdmdmd', 'scscsmsmsm', 'dmdmdmdmdm', 'smsmsmsmdm'])
  if (r >= 2) m(6, 8, [
    'ciWiccscicss', 'icssssscsmmm', 'ssmmmdsmmdmd', 'mdddmdsmdmdk', '.mmscmssmmd', '.mdmmmmdddk'
  ])
  if (r === 3) m(7, 9, ['iccicciicc', 'msdmsdmmdm', 'dsccsccscc', 'dmmdmmdmmd', 'cmmscmmscm'])
  if (r === 4) m(6, 8, ['Yyiicccciiyg', 'sgyyciicggom', 'mtoogyggootd', '.dyyggggoom', '..dggooot', '...doto'])
  if (light || b) p(6, 6, [
    '...........o', '..........yg', '.........go', '.......ogo', '......ygt', '....ygot', '...got', '..ygo', '.oot', 'ot'
  ])
  p(7, 14, ['oggoogygoot', 'ttttbygbttt'])
  if (r >= 3) m(10, 14, ['gyygo', 'g#E#o', '.ogo'])
  if (heavy) p(7, 4, ['5443..2332', '.54433332', '..332221', '....21'])
  if (light) p(8, 4, ['54....43', '.54..43', '..5433', '...32', '...2'])
  if (kind === 'death') p(8, 3, ['i......c', 'ci....cs', '.cc..cs', '.msccsm', '..dssd'])
  const shoulder = r < 2 ?
    ['..iccs', '.iicsmm', '.smmdd', 'msddk'] : [
      '..iWWc', '.iccccs', 'icssmmd', 'csmmdd', 'smdddk', 'dddkk'
    ]
  const large = heavy ?
    ['..ygYYg', '.yWiiccg', 'giicssmo', 'gcsmmddt', 'osmmddk', 'tddkkog', '.oggo'] : light ?
    ['....55', '..55443', '.54332', '543321', '321...g', '1..ygo', '.ygo'] :
    ['W...i', 'ic.icc', 'cciiccs', '.ssccsm', '.ci#s#s', '..sc#s', '...mdm']
  if (b && r < 2) p(2, 4, ['5', '54', '5432', '.43222', '.32211', '..21'])
  else if (b || r >= 3) p(1, b ? 3 : 4, large)
  else p(2, 5, shoulder)
  if (r >= 3 && !b) p(23 - Math.max(...large.map(line => line.length)), 4, large, true)
  else p(15, 5, shoulder, true)
  if (b) p(16, 3, ['....6', '...54', '.5543', '4432', '32'])
  if (r === 4) p(9, 2, ['Y....g', 'yy..go', '.yggo', '..go'])
  if (r === 1) {
    p(5, 16, ['scscsmsmsmsmsm', 'msmsmsmsmsmsmd', '.smsmsmsmsmdm', '.mdmdmdmdmdmd'])
    m(7, 15, ['g..g....g'])
  }
  if (r >= 2) crest(p, kind, 10, 8)
  if (b && r >= 3) {
    p(2, 11, ['i.c', 'iicm', '.cs', '..s'])
    p(17, 10, ['...5', '..54', '.543', '.32', '21'])
  }
}

function boots({ stamp: p, mark: m }, kind, r, b) {
  // The far boot is planted higher, with the toe breaking the front shin.
  p(11, 4, [
    'ggggooo', 'csmmsmd', '.msmdmd', '.msmddd', '.msdkdd', '.mdkkdd',
    '.dmdmdmd', '.mdkddsms', '.dmdddmsccs', '.msmmddmmms', '.dddddddddd'
  ])
  p(10, 3, ['444333222', '432221111'])
  if (r >= 2) p(13, 6, ['icccsm','csmmd','smmdd','mdddk','dddk'])
  if (r >= 3) p(16, 2, ['....gY', '...gy', '.ggo', 'oot'])
  p(5, 7, [
    'icccssmm', '.smmddmd', '.smsmdmd', '.csmddmd', '..smddmd', '..smddmd',
    '..mmdkdm', '..dmmdmms', '..mmdddmmsm', '..mdkddmssccs', '.mdmddddmssmms', '.mmdddmdmmdmmm', '.ddddkkkdddddd'
  ])
  p(6, 20, ['booo.tttooooot', 'tbbt...ttttttt'])
  if (r === 1 || (kind === 'light' && r > 1)) {
    m(7, 10, ['.o..gt', '.goo', 'ot.go', 'ogo.ot', 't...gt'])
    p(7, 15, ['gboggyg', 'btbttoo'])
  }
  if (r >= 2) {
    p(7, 9, ['.iiWics', 'cicccsm', 'cssmsmd', '.smmsmd', '.mmdmmd', '..dmds', '...dd'])
    p(13, 16, ['.iciic', 'ssccics', 'mmssmms', 'ddddddd'])
  }
  if (r >= 3) m(8, 10, ['y...go', 'gy..gt', 'og..o', '.oygo', '..gt', '...t'])
  if (r === 4) m(13, 16, ['.gYgyi', '.otgyiW', '.btoggo', '...ttoo'])
  const cuff = kind === 'heavy' ?
    ['.ciWicsssm', 'iccsssmmmd', '.msmmdddk', '..mdk'] : kind === 'light' ?
    ['.55443332', '543322221', '33221211', '21..1', '1'] :
    ['i.ic..i..c', 'ciicccsccs', '.csmsmsmd', '..d.sm.d', '....m']
  p(4, 6, cuff)
  if (b) {
    p(1, 4, ['6', '54', '454', '.34432', '.233323', '43.222', '.4321', '..321'])
    p(2, 13, ['54', '.5432', '..3321', '43.22', '.3321'])
    if (r >= 2) m(12, 18, ['E*eEeeE', '.ee..e'])
  }
  if (r >= 3) p(2, 2, ['Y', 'yy', 'yggo', '.oggg', '..oot', 'y..tb', '.ggo', '..ot'])
  if (r === 4) p(3, 11, ['*', 'Ee', '.Ee', '..E'])
  if (r >= 2) crest(p, kind, 5, 8)
  if (r === 1) p(5, 7, ['yyogggogo', 'gobttotot', 'yyott'])
  if (r === 4) p(17, 12, ['....*', '...Ee', '..Ee', 'eEe', 'Ee'])
}

function coat({ stamp: p, mark: m }, kind, r, b) {
  const left = b ? [
    '............54', '...........543', '..........5443', '..........5432',
    '........554332', '......55443321', '...55443333211', '..543322222112',
    '.43211..122123', '32....22322354', '....2332235433', '..233123543322',
    '.331.254433221', '.2..24333221', '...2433211', '..2321', '..21'
  ] : [
    '..........54', '.........544', '........5443', '.......55443',
    '.......54332', '......544332', '.....5433321', '....54333221',
    '....54332221', '...543322123', '..5433221233', '.54332212332',
    '543322123322', '43221233221', '..2123321', '...2321'
  ]
  p(b ? 1 : 3, 5, left)
  p(11, 6, [
    '..333222', '..432211', '..432112', '..432112', '.54321123', '.43221123',
    '.43221123', '.432211232', '.332211232', '4332111232', '43221112322',
    '43221112222', '43221111.12', '3221111...1', '32111', '211'
  ])
  if (r === 1) m(6, 15, ['.o..o', '.t...o..o', '.....t..t', 'o'])
  if (r >= 2) {
    m(13, 8, ['....g', '....o', '....o', '....o', '....ot', '....ot', '....ot', '....to', '....to', '....to', '...ot', '.oot', 'ot'])
    if (b) m(3, 13, ['........g', '.......go', '.....go', '....go', '...go', '..go', '.ot', 'ot'])
    else m(3, 10, ['......y', '.....go', '....go', '....g', '...go', '..go', '.go', 'go', 't'])
  }
  if (r === 3) m(13, 13, ['..y', '.og', 'go', 'o'])
  if (r === 4) m(13, 11, ['...*', '..*E', '.EE', 'E*Ee', '..E', '.E', 'e'])
  if (b) p(2, 5, ['..6544', '.5433322', '43...23332', '2......221'])
  if (kind === 'heavy') p(9, 4, [
    '..iic...cs', '.iWcccsssms', 'icccssmmddm', 'csmmmdddkk', 'omddkkkto', '.oggggo'
  ])
  if (kind === 'light') p(9, 4, [
    '...55444', '.554322222', '54321###112', '44321####11', '35443211.1', '.34443321', '..33221'
  ])
  if (kind === 'death') p(9, 3, [
    '...554433', '.554332223', '543221ciicc', '4321icd##ms', '321cs#####m', '213ismk#Ee', '21ismk#e', '.2smdk'
  ])
  if (r >= 3 || b) p(7, 3, ['i', 'ic...i', 'cic.ic', '.csccs', '..csm', '...sd'])
  if (r === 4) p(16, 2, ['Y...Y', 'yg.gy', '.ogo', '..t'])
  if (r > 0) crest(p, kind, 12, 8)
  if (r === 1) p(6, 12, ['.ooo', 'ogggt', 'ggYot', 'tottt'])
  if (r === 3) p(18, 6, ['...y', '..yg', '.gg', 'oo'])
  if (r === 4) p(6, 13, ['..*', '.E', '*EE', '..Ee', '.Ee', 'e'])
}

function crown({ stamp: p, mark: m }, b) {
  p(3, 9, ['....mmmmssssss', '.mdddddkkkkkkdm', 'dkkk#########kkdd', 'kk#############kkk', 'kk#############kkk', 'kk#############kkk'])
  if (b) {
    p(7, 2, ['...E', '...*E..E', '..E*Ee.E', '.EE**eEe', '.E**EEe', 'E*EEeeE', '.EeeeE', '..eeE'])
    p(1, 4, ['W', 'ic', 'ic.c', 'ci.ic', 'sc.icm', '.sciic', '.msccs', '..msc', '...sm', '...md'])
    p(16, 4, ['W', 'ic', 'ic.c', 'ci.ic', 'sc.icm', '.sciic', '.msccs', '..msc', '...sm', '...md'], true)
  }
  p(2, 5, [
    '.........Y', '........yYg', 'Y...y...yggo...y...y', 'yy..gg..goot..gg..go',
    'yg..og..g.ot..go..go', 'ggo.ogggg.ot.go..ogt', '.ygog.ogo..togogogt', '.gyg...gg..tgo..ggo',
    '.ggg...gggggo...got', '..yYggyyYyyggggggt', '..oggooottttooooob', '..botttooggotttttb',
    '...oggyyYYYygggoo', '....toogggoooott'
  ])
  if (b) {
    p(8, 12, ['..iWWi', '.iWWiic', 'iWWiiics','ci##c##m', '.sEEmEE', '.cc#mss', '..s#s#s', '..m.m.m'])
    m(4, 15, ['*Ee.........eeEe'])
  } else {
    p(9, 12, ['..Y', '.yYg', 'Yy55go', 'y5643o', 'g5432t', '.o32t', '..ot'])
    m(4, 14, ['Y5gy........y5go', 'g3ot........g3ot'])
  }
}

function thornmail({ stamp: p, mark: m }, b) {
  breastplate({ stamp: p, mark: m }, 'heavy', 2, b)
  const spikes = ['.....W', '..i..ic', '..ic.ic', 'W.iiccs', 'ci.ciccc', '.ccicssm', '.scsmmdd', 'i.mmdkd', 'sccmdd', '..smd', '...m']
  p(1, 2, spikes)
  p(15, 2, spikes, true)
  p(8, 7, b ?
    ['.E....E', '.Ee..Ee', 'E.EeeE.E', 'Ee.EE.Ee', '.E*EE*E', '..EeeE', '.ee..ee', 'e..Ee..e', '..eEe', '...e']
    : ['i.....i', 'ci...ic', '.ci.ic', 'i.iii.i', '.ciWic', '..cic', 'ci.c.ic', '.ccsc', '..cs', '...m'])
  if (b) m(2, 6, ['E.Ei............iE.E', '.EE..............EE', '..Ee............eE'])
}

const shapes = { helmet, bodyArmor: breastplate, boots, coat }

export function drawVestments(c, item, variant) {
  const relic = variant === 'B'
  const isCrown = item.unique === 'crown'
  const isThornmail = item.unique === 'thornmail'
  const kind = isCrown ? 'death' : isThornmail ? 'heavy' : item.armorType || 'heavy'
  const rank = isCrown || isThornmail ? 4 : 'DCBAS'.indexOf(item.tier)
  const brush = canvas(c, palette(kind, relic, rank))
  if (isCrown) crown(brush, relic)
  else if (isThornmail) thornmail(brush, relic)
  else shapes[item.type](brush, kind, rank, relic)
  brush.finish()
}
