// =====================================================================
//  Fotos reales de las cámaras de Percy (API de imágenes crudas de la NASA)
//  Escogidas a mano el 2026-12-18 entre las últimas 200 de cada cámara:
//  a color, con horizonte, el brazo sobre el suelo o rocas de cerca.
//  Se descartaron cielo vacío, sol, calibración, miniaturas y blanco y negro.
//  Las URL pasan por el proxy /nasa de Vite (la NASA bloquea al navegador).
// =====================================================================

export const CAMARAS = [
  {
    id: "mastcam", pieza: "Mastcam_Z_cams", nombre: "Mastcam-Z",
    queEs: "Los ojos a color de Percy, en lo alto del mástil. Hacen zoom.",
    fotos: [
      { sol: 2065, fecha: "2026-12-11T12:07:56.502Z", texto: "Rocas grandes en el camino de Percy",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02065/ids/edr/browse/zcam/ZL0_2065_0850261311_956EBY_N0930254ZCAM10066_1100LMJ03_1200.jpg" },
      { sol: 2066, fecha: "2026-12-12T12:05:07.189Z", texto: "Un afloramiento de roca, de cerca",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02066/ids/edr/browse/zcam/ZL0_2066_0850347509_910EBY_N0930254ZCAM10068_1100LMJ01_1200.jpg" },
      { sol: 2069, fecha: "2026-12-15T13:58:51.313Z", texto: "Capas de roca gastadas por el viento",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02069/ids/edr/browse/zcam/ZL0_2069_0850613567_832EBY_N0930254ZCAM04511_1100LMJ01_1200.jpg" },
      { sol: 2069, fecha: "2026-12-15T13:58:19.307Z", texto: "La mancha clara es donde Percy raspó la roca",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02069/ids/edr/browse/zcam/ZL0_2069_0850613548_318EBY_N0930254ZCAM10069_1100LMJ01_1200.jpg" },
    ],
  },
  {
    id: "navcam", pieza: "NavCams", nombre: "NavCam",
    queEs: "Cámaras para navegar: ven el camino y el horizonte.",
    fotos: [
      { sol: 2072, fecha: "2026-12-18T15:56:22.011Z", texto: "El horizonte de Marte desde el mástil",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/ncam/NLF_2072_0850879830_784ECM_N0940000NCAM03072_01_195J01_1200.jpg" },
      { sol: 2071, fecha: "2026-12-17T19:31:00.570Z", texto: "El brazo robótico sobre el suelo",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/ncam/NLF_2071_0850806309_897ECM_N0930254NCAM00347_01_195J01_1200.jpg" },
      { sol: 2072, fecha: "2026-12-18T15:51:38.843Z", texto: "Un cerro frente al rover",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/ncam/NLF_2072_0850879548_770ECM_N0940000NCAM03072_04_195J01_1200.jpg" },
      { sol: 2072, fecha: "2026-12-18T16:28:36.624Z", texto: "Rocas al lado del camino",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/ncam/NLF_2072_0850881765_746ECM_N0940000NCAM00709_01_095J01_1200.jpg" },
      { sol: 2072, fecha: "2026-12-18T15:53:56.751Z", texto: "Rocas frente a la rueda (se lee PERSEVERANCE)",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/ncam/NLF_2072_0850879685_755ECM_N0940000NCAM03072_07_195J01_1200.jpg" },
      { sol: 2072, fecha: "2026-12-18T15:53:56.751Z", texto: "Una llanura de rocas planas",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/ncam/NLF_2072_0850879685_755ECM_N0940000NCAM03072_01_195J01_1200.jpg" },
    ],
  },
  {
    id: "hazcam", pieza: "hazcams_front", nombre: "Hazcam delantera",
    queEs: "Ojo de pez junto a las ruedas: vigila peligros y mira el brazo.",
    fotos: [
      { sol: 2071, fecha: "2026-12-17T20:01:01.168Z", texto: "El brazo trabaja sobre una roca",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/fcam/FLF_2071_0850808110_804ECM_N0930254FHAZ00206_01_295J01_1200.jpg" },
      { sol: 2071, fecha: "2026-12-17T19:43:36.731Z", texto: "Rocas y dunas hacia el cerro",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/fcam/FLF_2071_0850807065_489ECM_N0930254FHAZ02008_12_095J01_1200.jpg" },
      { sol: 2067, fecha: "2026-12-13T11:25:57.848Z", texto: "El brazo y su sombra sobre el suelo",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02067/ids/edr/browse/fcam/FLF_2067_0850431610_441ECM_N0930254FHAZ00206_01_295J01_1200.jpg" },
      { sol: 2072, fecha: "2026-12-18T16:33:02.630Z", texto: "Roca justo frente a las ruedas",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/fcam/FLF_2072_0850882031_770ECM_N0940000FHAZ02008_02_095J01_1200.jpg" },
      { sol: 2071, fecha: "2026-12-17T19:43:36.731Z", texto: "Rocas por delante del rover",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/fcam/FLF_2071_0850807065_489ECM_N0930254FHAZ02008_04_095J01_1200.jpg" },
      { sol: 2072, fecha: "2026-12-18T16:33:02.630Z", texto: "El terreno que viene",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02072/ids/edr/browse/fcam/FLF_2072_0850882031_770ECM_N0940000FHAZ02008_04_095J01_1200.jpg" },
    ],
  },
  {
    id: "watson", pieza: "WATSON", nombre: "WATSON",
    queEs: "Una lupa en la punta del brazo: ve granos más finos que un pelo.",
    fotos: [
      { sol: 2071, fecha: "2026-12-17T20:02:43.849Z", texto: "Roca vista con lupa: granos y grietas",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/shrlc/SIF_2071_0850808211_000EBY_N0930254SRLC00539_0000LMJ01_1200.jpg" },
      { sol: 2071, fecha: "2026-12-18T00:17:53.979Z", texto: "Una roca redonda, de muy cerca",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/shrlc/SIF_2071_0850823517_812EBY_N0930254SRLC08057_0000LMJ01_1200.jpg" },
      { sol: 2068, fecha: "2026-12-14T17:20:31.717Z", texto: "Cristales en la roca",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02068/ids/edr/browse/shrlc/SIF_2068_0850539281_312EBY_N0930254SRLC00361_0000LMJ01_1200.jpg" },
      { sol: 2071, fecha: "2026-12-18T00:03:12.961Z", texto: "Roca con vetas de polvo",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02071/ids/edr/browse/shrlc/SIF_2071_0850822636_007EBY_N0930254SRLC08057_0000LMJ01_1200.jpg" },
      { sol: 2066, fecha: "2026-12-12T12:45:14.210Z", texto: "Superficie de roca clara",
        url: "/nasa/mars2020-raw-images/pub/ods/surface/sol/02066/ids/edr/browse/shrlc/SIF_2066_0850349964_679EBY_N0930254SRLC00336_0000LMJ01_1200.jpg" },
    ],
  },
];
