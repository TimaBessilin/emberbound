// The caravan uses a shared pixel grid. All coordinates below belong to
// the same grid, including the flue, anvil face and smith's shoulder anchors.
// A plate is a separate silhouette. Outline it before laying the next one on.
const ink = '#100d17'
function bench(c, unit = 5) {
  let paint = new Map()
  let seed = 921
  const rand = n => Math.floor((seed = seed * 16807 % 2147483647) / 2147483647 * n)
  function b(color, x, y, w = 1, h = 1) {
    for (let v = y; v < y + h; v++)
      for (let u = x; u < x + w; u++) paint.set(v * 256 + u, color)
  }
  function line(color, ...xy) {
    for (let i = 2; i < xy.length; i += 2) {
      const x = xy[i-2], y = xy[i-1]
      const dx = xy[i] - x, dy = xy[i+1] - y
      const d = Math.max(1, Math.abs(dx), Math.abs(dy))
      for (let j = 0; j <= d; j++) b(color, x + Math.round(j * dx / d), y + Math.round(j * dy / d))
    }
  }
  function poly(color, ...xy) {
    const ys = xy.filter((_, i) => i % 2)
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs = []
      for (let i = 0, j = xy.length - 2; i < xy.length; j = i, i += 2) {
        const y0 = xy[i+1], y1 = xy[j+1]
        if ((y < y0) !== (y < y1)) xs.push(Math.round(xy[i] + (xy[j] - xy[i]) * (y - y0) / (y1 - y0)))
      }
      xs.sort((a,b) => a-b)
      for (let i = 0; i < xs.length; i += 2) b(color, xs[i], y, xs[i+1] - xs[i])
    }
    line(color, ...xy, xy[0], xy[1])
  }
  function oval(color, x, y, rx, ry = rx) {
    for (let j = -ry; j <= ry; j++) {
      const n = Math.round(rx * Math.sqrt(1 - j*j / ((ry+.35)*(ry+.35))))
      b(color,x-n,y+j,2*n+1)
    }
  }
  function glow(x, y, radius, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, radius)
    light.addColorStop(0, color)
    light.addColorStop(1, '#ff8a1800')
    c.fillStyle = light
    c.globalCompositeOperation = 'source-atop'
    c.fillRect(x-radius,y-radius,radius*2,radius*2)
    c.globalCompositeOperation = 'source-over'
  }
  function plate(border = ink) {
    if (border) {
      c.fillStyle = border
      for (const p of paint.keys()) {
        for (const delta of [-1,1,-256,256]) {
          const q = p + delta
          if (!paint.has(q)) c.fillRect((q & 255) * unit, (q >> 8) * unit, unit, unit)
        }
      }
    }
    for (const [p,color] of paint) {
      c.fillStyle = color
      c.fillRect((p & 255) * unit, (p >> 8) * unit, unit, unit)
    }
    paint.clear()
  }
  return { b, poly, line, oval, plate, rand, glow }
}

function timber({ b, poly, line, plate, rand, glow }) {
  // Axle, outriggers and the dark space under the plank floor.
  poly('#10101a',14,71,63,73,88,29,172,27,180,40,179,96,157,103,128,116,96,118,80,112,42,113,13,93)
  for (const [x,y] of [[88,116],[97,119],[108,115],[121,117],[155,107],[173,105]]) {
    b('#50271f',x,y-13,6,14)
    b('#87412a',x+1,y-8,4,9)
    b('#b26439',x+1,y-7,1,7)
  }
  for(let j=0;j<6;j++) {
    b('#6e3621',15+j*8,68,7,25)
    b('#9a512c',16+j*8,72,2,19)
  }
  poly('#351c1b',88,31,109,31,98,44,121,43,124,33,133,26,172,26,178,39,178,94,88,100)
  for(let i=0;i<9;i++) {
    const x=94+i*9, y=i<3?45:39
    b(['#924222','#9d5027','#884121','#77341d','#74361f','#783820','#6f311d','#67301f','#7c3e24'][i],x,y,9,94-y)
    b('#49201c',x,y,1,92-y)
    b('#b3582b',x+1,y,1,rand(25)+15)
    b('#3b1d1b',x,y,9,2)
    for(let j=0;j<14;j++) {
      b(rand(2)?'#71321f':'#964724',x+2+rand(6),y+1+rand(42),1,1+rand(6))
    }
    b('#45201b',x,88,9,5)
    if (i>2) {
      b('#54251c',x,31,8,6)
      b('#68311e',x+1,32,2,4)
    }
  }
  poly('#152532',100,42,111,30,127,29,121,41)
  line('#bd5420',94,43,105,32)
  line('#d66b25',95,43,106,32)
  line('#8c3e23',96,43,107,32)
  poly('#72311e',120,41,125,31,130,30,125,41)
  line('#321c1d',124,40,130,31)
  b('#45201a',95,41,34,5)
  b('#8b3d20',96,42,31,3)
  b('#ad552a',99,44,14)
  for(const x of [53,174]){
    const y=x===53?51:33
    b('#5f271c',x,y,6,97-y)
    b('#ad4c20',x+1,y,4,97-y)
    b('#e78a37',x+1,y,1,96-y)
    b('#ce6726',x+2,y+11,1,53)
    b('#7d351b',x+4,y+rand(24),1,19)
  }
  plate()

  poly('#844025',68,98,93,93,181,92,181,96,112,106,105,110,71,106)
  poly('#cd6b2e',75,98,126,90,181,92,150,96,87,106,75,104)
  poly('#fcad44',74,98,108,95,147,99,104,106,79,104)
  line('#ffe182',75,101,89,104,104,105,145,99)
  line('#ffad53',134,95,164,93,178,93)
  for(let j=0;j<34;j++){
    const x=75+rand(95)
    b(rand(2)?'#b0572a':'#f39c43',x,98-Math.floor((x-86)/13)+rand(3),1+rand(5))
  }
  line('#69311f',91,107,107,109,142,103)
  b('#4e241f',97,106,1,4)
  b('#4e241f',159,96,1,4)
  plate()
  for(let i=0;i<3;i++) {
    const x=113+i*4,y=103+i*5
    poly('#6f3624',x,y,x+29,y-2,x+32,y,x+32,y+5,x+5,y+9,x,y+5)
    poly('#cd7439',x,y,x+29,y-2,x+32,y,x+6,y+4)
    line('#ffb656',x,y+2,x+6,y+4,x+31,y+1)
    line('#934628',x+6,y+6,x+29,y+3)
    b('#53251e',x+6,y+5,1,3)
  }
  plate()
}

function stack({b,poly,line,plate}, journeys) {
  // Stone chimney with alternating joint lines and a cast-iron lip.
  b('#241d2c',68,11,18,50)
  for(let i=0;i<8;i++) {
    const y=14+6*i
    b('#3f3245',69,y,8,5)
    b('#795869',78,y,8,5)
    b('#926d76',78,y,1,5)
    b('#59455a',70+i%3,y+2,3)
    b('#402f41',72+(i%2)*9,y,1,5)
    b('#533947',84,y,2,5)
  }
  poly('#554459',67,8,76,5,87,8,87,12,77,15,67,12)
  poly('#a88895',67,8,76,5,87,8,78,11)
  line('#c6a5a4',67,8,78,10,87,8)
  poly('#15121e',72,8,76,7,82,8,78,9)
  poly('#806070',78,11,87,9,87,12,78,14)
  if(journeys) {
    line('#df7733',68,13,77,15,86,13)
    line('#ffcf70',67,8,78,10,87,8)
    b('#ff8531',74,8,6)
  }
  plate()
}

function canopy({b,poly,line,plate,rand},journeys) {
  // The covered wagon's canvas wraps behind the wheel, then curls up over
  // the timber frame. The turquoise ribs catch a strip of hot reflected light.
  poly('#98461c',50,56,52,34,86,27,111,23,166,21,180,29,182,39,171,31,163,29,116,31,89,35,69,40,60,51)
  line('#e47a2d',55,51,69,37,98,31,124,29,163,28,175,32,178,36)
  line('#bc5b25',55,50,69,36,98,30,124,28,163,27,175,31,178,35)
  line('#ff993f',56,50,69,38,81,36)
  plate()
  poly('#306a73',8,72,10,56,15,41,21,34,30,28,40,24,49,21,69,20,76,29,78,29,86,26,86,18,102,14,114,17,132,13,145,11,157,10,167,11,175,15,181,24,185,37,185,46,182,50,181,35,175,27,164,24,141,24,116,25,93,28,74,32,69,31,62,35,55,43,52,54,51,78,40,76,21,72,12,72,10,90,8,88,10,74)
  poly('#1d4452',8,71,14,69,20,71,32,72,45,68,51,60,51,78,31,74,11,71,10,89,8,89,10,77)
  poly('#234d5a',50,49,57,38,69,29,74,29,93,25,112,23,129,23,155,19,173,23,180,29,184,41,183,48,181,32,173,26,165,24,135,24,105,26,74,32,69,31,60,36,54,44,51,61)
  line('#488589',11,63,16,42,21,35,32,28,49,22,68,21)
  line('#245260',17,58,18,54,19,47,21,41,28,34,32,32)
  line('#4a7e80',17,53,18,49,18,46,20,41,23,37,30,31)
  line('#488589',89,18,101,15,114,18,139,12,164,11)
  line('#204855',17,66,18,51,20,41,23,37,30,31)
  line('#214852',37,41,40,34,49,26,53,24)
  line('#285462',131,22,142,18,147,18)
  for(let i=0;i<80;i++) {
    const x=85+rand(85)
    const y=17+Math.round((150-x)/14)+rand(4)
    b(rand(2)?'#2b5b67':'#427a7c',x,y,rand(4)+1)
  }
  line('#fda958',53,21,59,21,67,26,72,30,67,30,60,34,55,39,51,47)
  line('#ffcf81',54,21,59,21,69,27,71,29,66,29,59,34,54,40,51,46)
  line('#eb9d54',104,15,110,16,117,20,119,23)
  line('#ffbc68',105,15,111,16,118,20,120,23)
  line('#ffca79',141,12,145,12,151,17,153,22)
  line('#e19147',143,12,147,12,152,16,154,22)
  line('#ffc16e',164,12,169,13,174,17,177,24,177,30)
  line('#eba04b',165,12,169,13,175,17,178,24,178,30)
  line('#719585',55,42,63,34,69,31,76,31,98,26,114,25)
  plate()
  for(const [x,y] of [[70,32],[120,25],[153,23],[176,32],[16,65],[40,69]]) {
    b('#4d3540',x,y,4,7)
    b('#d9873c',x,y,4,1)
    b('#935436',x+1,y+1,2,5)
    b('#feaa55',x,y+1,1,5)
    b('#e17934',x,y+6,4,1)
    b('#453140',x+2,y+3)
    if (journeys) {
      b('#ffdd83',x+1,y+1,2,2)
      b('#f2b746',x+1,y+5,2)
    }
  }
  plate()
}

function hearth({b,line,poly,plate,rand},journeys) {
  poly('#281b29',59,95,59,63,68,46,88,46,97,57,97,95)
  for(let j=0;j<8;j++){
    const y=47+j*6
    const x=59+Math.max(0,9-3*j)
    const r=Math.min(96,89+3*j)
    const center=77
    b('#473042',x,y,center-x,5)
    b('#775062',center,y,r-center,5)
    b('#8b6370',center,y,r-center,1)
    b('#64465b',x+3,y,center-x-3)
    for(let a=x+3+j%2*5;a<r-1;a+=9) {
      b('#2b1e2b',a,y,1,5)
      b('#97727b',a+2,y+1,rand(4)+1)
    }
  }
  poly('#762712',72,80,72,65,77,60,83,58,89,58,95,62,95,80)
  for(let j=0;j<3;j++){
    b('#923414',76,65+5*j,18,4)
    b('#bf4818',81+4*(j%2),65+j*5,1,4)
  }
  for(const [x,y] of [[69,75],[69,68],[70,62],[73,58],[77,55],[82,54],[87,53],[92,55],[93,63],[93,69],[93,75]]){
    b('#51252b',x,y,5,6)
    b('#bc5a2a',x+1,y,4,5)
    b('#f18b36',x+1,y+1,1,4)
    b('#f8a34c',x+2,y,3)
    b('#ad4a27',x+3,y+3,2,2)
  }
  b('#9e3b14',81,62,2,3)
  b('#591a15',84,62,7,2)
  b('#bf4710',90,65,3,6)
  b('#843016',74,64,2,6)
  b('#bf4514',78,63,1,2)
  b('#531b16',73,79,20,3)
  line('#ffae43',72,82,96,79)
  for(let a=0;a<17;a++){
    const h=rand(7)+4
    b('#ed5613',74+a,79-h,1,h)
    b('#ff9714',74+a,80-Math.floor(h*.8),1,Math.floor(h*.8))
    if(a%2)b('#ffda3a',74+a,79,1,1)
  }
  if(journeys>1) for(const x of [70,94]) {
    b('#ffe5a9',x,68,1,6)
    b('#f28736',x-1,70,3)
    b('#fff4ba',x,70)
  }
  plate()
}

function wheel({b,line,poly,oval,plate},journeys) {
  oval('#9b502c',37,100,17,21)
  oval('#e18b45',38,100,16,20)
  oval('#723a25',37,101,16,20)
  oval('#483345',34,101,16,21)
  oval('#766073',34,101,15,20)
  oval('#15121a',34,101,13,17)
  line('#ab8791',19,97,21,89,26,82,30,80,37,80)
  line('#ab8791',41,82,46,87,49,95)
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4,dx=Math.round(13*Math.cos(a)),dy=Math.round(17*Math.sin(a))
    for(let u=0;u<3;u++) {
      const x=34+(dy===0?0:u-1),y=101+(dy===0?u-1:0)
      line(['#b26331','#8a4322','#71351d'][u],x,y,x+dx,y+dy)
    }
  }
  for (const x of [16,40]) {
    poly('#8e4523',x,69,x+3,69,x+2,79,x-1,80)
    b('#ce7532',x,72,1,6)
  }
  oval('#281d29',35,101,5)
  oval(journeys?'#da812d':'#635167',34,101,4)
  b(journeys?'#ffe28a':'#a78b92',32,98,4,2)
  b('#3c3347',34,101,2,3)
  if (journeys) {
    for(let j=0;j<12;j++) {
      const a=j*Math.PI/6
      const x=34+Math.round(Math.cos(a)*15),y=101+Math.round(Math.sin(a)*19)
      b('#d47b2d',x-1,y-1,2,2); b('#ffdc84',x-1,y-1)
    }
  }
  plate()
}

function chests({b,line,plate}) {
  for(const [x,y,w,h] of [[58,86,22,15],[56,100,28,20]]) {
    b('#603126',x,y,w,h)
    b('#8c4728',x+5,y+1,w-5,h-1)
    for(let i=0;i<w;i+=5) {
      b('#542626',x+i,y+1,1,h-1)
      b('#a25835',x+i+1,y+1,1,h-2)
    }
    b('#341b1c',x,y+6,w)
    for(const i of [x+4,x+w-7]) {
      b('#301d23',i,y,3,h)
      b('#725057',i+1,y+1,1,h-4)
      b('#bb7853',i+1,y+2,1,2)
    }
    b('#c2773c',x,y,w,2)
    b('#ffbd66',x+5,y,w-6)
    b('#ffcf76',x+11,y+1,6)
    b('#38212a',x+w-7,y+4,3,9)
    b('#806574',x+w-6,y+5,2,7)
    b('#cda484',x+w-6,y+6)
    plate()
  }
  line('#361f20',56,110,60,112,67,112)
  line('#75606b',56,109,60,111,68,111)
  plate()
  for(let i=0;i<4;i++) {
    line(['#885028','#e5a052','#ffdb8c','#ae6634'][i],58+i,99,58+i,96,61+i,95,64+i,96,64+i,103,62+i,107,60+i,107,58+i,103,58+i,99)
  }
  line('#744124',60,101,61,104,64,104,65,100,66,98,70,99)
  line('#ffe099',60,100,61,103,64,103,65,99,66,97,70,98)
  plate()
}

export { bench, timber, stack, canopy, hearth, wheel, chests }
