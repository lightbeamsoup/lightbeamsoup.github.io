// IDs are persisted in company records and frozen expedition orders.
export const schools={
  mara:{storm:['Stormweaver','reed'],haven:['Riverkeeper','charm'],study:['Arcane scholar']},
  orin:{tow:['Tow master','anchor'],sling:['Span keeper','hook'],study:['Current reader']},
  tess:{shield:['Coil warden','lining'],dial:['Calibrator','gauge'],study:['Lens maker']},
  pip:{pass:['Envoy','seal'],light:['Lamplighter','lantern'],study:['Cartographer']}
};
export const schoolPath=(h,c)=>typeof h==='string'&&Object.hasOwn(schools,h)&&
  typeof c==='string'&&Object.hasOwn(schools[h],c)?schools[h][c]:null;
