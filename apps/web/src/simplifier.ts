/** Sans majuscules ni accents : « lucia » trouve « Lucía ». */
export const simplifier = (texte: string) =>
  texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
