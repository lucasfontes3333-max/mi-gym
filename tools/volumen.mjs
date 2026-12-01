// Cuenta las series semanales por grupo muscular que tiene la rutina de index.html.
// Sirve para ver de un saque si un grupo quedó corto o de más, que es muy difícil
// de ver leyendo las listas de los días: el bíceps y el tríceps se acumulan sin
// que se note, porque cada jalón y cada press les suma de costado.
//
//   node tools/volumen.mjs
//
// Directo = 1 serie, secundario = 0,5 (conteo fraccional).
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const lista = (n) => {
  const i = html.indexOf(`const ${n}=[`);
  if (i < 0) throw new Error("no encontré la lista " + n);
  const j = html.indexOf("];", i);
  return JSON.parse(html.slice(i + `const ${n}=`.length, j + 1).replace(/×/g, "x"));
};

const DIAS = { PIERNAS_1: "Lun", PECHO: "Mar", PIERNAS_2: "Jue", ESPALDA: "Vie" };

/* Qué músculo trabaja cada ejercicio. Lo de 0,5 es carga indirecta real:
   el press carga tríceps aunque no sea un ejercicio de tríceps. */
const M = {
  banca: { pecho: 1, "delt ant": 0.5, triceps: 0.5 },
  inclinado: { pecho: 1, "delt ant": 0.5, triceps: 0.5 },
  pressplano: { pecho: 1, "delt ant": 0.5, triceps: 0.5 },
  aperturas: { pecho: 1 },
  cruce: { pecho: 1 },
  hombro: { "delt ant": 1, "delt lat": 0.5, triceps: 0.5 },
  arnold: { "delt ant": 1, "delt lat": 0.5, triceps: 0.5 },
  laterales: { "delt lat": 1 },
  latpolea: { "delt lat": 1 },
  facepull: { "delt post": 1, trapecio: 0.5 },
  cruceinv: { "delt post": 1 },
  pushdown: { triceps: 1 },
  overhead: { triceps: 1 },
  cuerda: { triceps: 1 },
  frances: { triceps: 1 },
  jalon: { espalda: 1, biceps: 0.5 },
  jalon1: { espalda: 1, biceps: 0.5 },
  pullover: { espalda: 1 },
  remo: { espalda: 1, biceps: 0.5, "delt post": 0.5 },
  remo1: { espalda: 1, biceps: 0.5, "delt post": 0.5 },
  curlinc: { biceps: 1 },
  predicador: { biceps: 1 },
  martillo: { biceps: 1 },
  curlpolea: { biceps: 1 },
  concentrado: { biceps: 1 },
  martillocuerda: { biceps: 1 },
  /* El aductor mayor es extensor de cadera: trabaja de verdad en sentadillas,
     zancadas y rumano, no solo en ejercicios dedicados. Por eso lleva 0.5 acá. */
  goblet: { cuadriceps: 1, gluteo: 0.5, aductores: 0.5 },
  sentadillamanc: { cuadriceps: 1, gluteo: 0.5 },
  zancadas: { cuadriceps: 1, gluteo: 0.5, aductores: 0.5 },
  zancadaestatica: { cuadriceps: 1, gluteo: 0.5 },
  stepup: { cuadriceps: 1, gluteo: 0.5, aductores: 0.5 },
  jumpsquat: { cuadriceps: 1 },
  rumano: { "isquio cadera": 1, gluteo: 0.5 },
  rumano1: { "isquio cadera": 1, gluteo: 0.5 },
  rumanobarra: { "isquio cadera": 1, gluteo: 0.5, aductores: 0.5 },
  gemelos: { gemelos: 1 },
  gemelo1: { gemelos: 1 },
  encogimientos: { trapecio: 1 },
  elevaciones: { core: 1 },
  plancha: { core: 1 },
  crunchpolea: { core: 1 },
};

/* DOS columnas de objetivo, no una, porque la rutina está en fase de arranque.
   Lucas volvió el 30/11/2026 después de un mes entero parado, así que el plan
   empieza deliberadamente por debajo de lo óptimo: si arranca al techo no le
   queda margen para crecer, y la idea es sumar una serie por grupo cada 3 o 4
   semanas hasta llegar al DESTINO alrededor del mes 3.
   Si un grupo cae por debajo del ARRANQUE, ahí sí hay un problema: significa que
   quedó por debajo de mantenimiento y hay que sacarle series a otro lado.
   Los brazos tienen el destino alto porque son prioridad suya (se define como
   flaco de brazos) y porque el conteo fraccional engaña: les suma media serie por
   cada press y cada jalón, así que el número parece cubierto aunque el trabajo
   DIRECTO —que es el que se ve— sea poco.
   "isquio rodilla" tiene piso 0 y es la excepción: el nórdico y el Copenhagen los
   rechazó, el gimnasio no tiene máquina de femoral, la mancuerna entre los pies
   resultó impracticable y los deslizamientos de talón necesitan piso que resbale.
   El rumano a una pierna carga el isquio estirado, que es el mecanismo que
   protege, pero no dobla la rodilla. Cuando aparezca fecha de pretemporada hay
   que resolverlo. */
const ARRANQUE = {
  pecho: 7, espalda: 8, "delt lat": 5, "delt post": 5, "delt ant": 3,
  triceps: 7, biceps: 7, trapecio: 1, cuadriceps: 10, "isquio cadera": 5,
  "isquio rodilla": 0, gluteo: 6, gemelos: 5, aductores: 4, core: 3,
};
const OBJ = {
  pecho: [12, 16], espalda: [12, 18], "delt lat": [9, 16], "delt post": [8, 12],
  "delt ant": [6, 8], triceps: [12, 18], biceps: [12, 18], trapecio: [1, 6],
  cuadriceps: [12, 18], "isquio cadera": [6, 10], "isquio rodilla": [0, 4],
  gluteo: [6, 12], gemelos: [6, 10], aductores: [4, 10], core: [4, 8],
};
/* "isquio rodilla" tiene piso 0 y es la única excepción a la regla de arriba.
   El curl nórdico y el Copenhagen los rechazó, la máquina no existe y el curl
   femoral con mancuerna entre los pies lo probó y es impracticable. El rumano
   cubre el isquio desde la CADERA, que es la función más grande, pero no desde
   la rodilla. Mientras no corra está bien así; si arranca la pretemporada que
   mencionó, esto vuelve a ser un agujero real y hay que buscarle algo. */
/* "isquio rodilla" queda en rojo a propósito y no le bajo el objetivo: el nórdico
   era lo único que doblaba la rodilla contra resistencia y Lucas lo sacó. El rumano
   cubre el isquio desde la cadera, no desde la rodilla. Es un agujero real para
   alguien que corre, así que el script tiene que seguir avisando hasta que entre
   algún reemplazo (curl femoral si la máquina existe, o deslizamientos de talón). */

const tot = {}, porDia = {}, faltan = [];
for (const [n, dia] of Object.entries(DIAS)) {
  let s = 0;
  for (const [k, pre] of lista(n)) {
    const ser = parseInt(pre) || 1;
    s += ser;
    if (!M[k] && !faltan.includes(k)) faltan.push(k);
    for (const [m, peso] of Object.entries(M[k] || {})) tot[m] = (tot[m] || 0) + ser * peso;
  }
  porDia[dia] = s;
}

console.log("Series por sesión: " + Object.entries(porDia).map(([d, s]) => `${d} ${s}`).join("   "));
console.log("(más de 20 por sesión es sesión de dos horas)\n");
console.log("grupo              tenés   mínimo   destino mes 3");
for (const g of Object.keys(OBJ)) {
  const v = tot[g] || 0, [a, b] = OBJ[g], min = ARRANQUE[g];
  const estado = v < min ? "BAJO EL MÍNIMO" : v > b ? "DE MÁS" : v < a ? "creciendo" : "en destino";
  console.log(g.padEnd(18), String(v).padStart(5), String(min).padStart(8), `  ${a}-${b}`.padEnd(11), estado);
}
if (faltan.length) console.log("\nSin mapear (no cuentan): " + faltan.join(", "));
