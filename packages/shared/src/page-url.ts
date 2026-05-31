/** Construit un chemin d’URL à partir d’un nom de page lisible (espaces → tirets). */
export function createPageUrl(pageName: string): string {
  return "/" + pageName.replace(/ /g, "-");
}
