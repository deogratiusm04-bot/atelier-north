import type { Product } from '../types';

/** The silhouette family each catalog piece is modelled with in 3D. */
export type GarmentForm =
  | 'coat'
  | 'trench'
  | 'blazer'
  | 'sweater'
  | 'tank'
  | 'shirt'
  | 'polo'
  | 'trouser'
  | 'jeans'
  | 'skirt'
  | 'loafer'
  | 'sandal'
  | 'bag'
  | 'beanie'
  | 'belt';

/** Material families drive roughness and sheen so wool, silk and leather read differently. */
export type FabricKind = 'wool' | 'cotton' | 'knit' | 'silk' | 'denim' | 'leather';

type FormSpec = { form: GarmentForm; fabric: FabricKind };

const specs: Record<string, FormSpec> = {
  'forma-wool-coat': { form: 'coat', fabric: 'wool' },
  'studio-trench': { form: 'trench', fabric: 'cotton' },
  'longline-blazer': { form: 'blazer', fabric: 'wool' },
  'everyday-cashmere': { form: 'sweater', fabric: 'knit' },
  'sculpted-tank': { form: 'tank', fabric: 'knit' },
  'silk-button-down': { form: 'shirt', fabric: 'silk' },
  'cashmere-polo': { form: 'polo', fabric: 'knit' },
  'wide-leg-trouser': { form: 'trouser', fabric: 'wool' },
  'relaxed-denim': { form: 'jeans', fabric: 'denim' },
  'column-skirt': { form: 'skirt', fabric: 'wool' },
  'minimal-leather-loafer': { form: 'loafer', fabric: 'leather' },
  'everyday-sandal': { form: 'sandal', fabric: 'leather' },
  'leather-crossbody': { form: 'bag', fabric: 'leather' },
  'ribbed-beanie': { form: 'beanie', fabric: 'knit' },
  'sculptural-belt': { form: 'belt', fabric: 'leather' },
};

const fallbackByCategory: Record<Product['category'], FormSpec> = {
  Outerwear: { form: 'coat', fabric: 'wool' },
  Tops: { form: 'sweater', fabric: 'knit' },
  Bottoms: { form: 'trouser', fabric: 'wool' },
  Footwear: { form: 'loafer', fabric: 'leather' },
  Accessories: { form: 'bag', fabric: 'leather' },
};

export function specFor(product: Product): FormSpec {
  return specs[product.id] ?? fallbackByCategory[product.category];
}

/** Pieces that sit on a plinth below the rail instead of hanging from it. */
export function isStanding(form: GarmentForm) {
  return form === 'loafer' || form === 'sandal' || form === 'bag' || form === 'beanie' || form === 'belt';
}

export const fabricFinish: Record<FabricKind, { roughness: number; sheen: number; sheenRoughness: number; bump: number; repeat: number }> = {
  wool: { roughness: 0.92, sheen: 0.6, sheenRoughness: 0.8, bump: 0.6, repeat: 6 },
  cotton: { roughness: 0.78, sheen: 0.3, sheenRoughness: 0.6, bump: 0.35, repeat: 8 },
  knit: { roughness: 0.95, sheen: 0.8, sheenRoughness: 0.9, bump: 1, repeat: 5 },
  silk: { roughness: 0.38, sheen: 1, sheenRoughness: 0.25, bump: 0.12, repeat: 12 },
  denim: { roughness: 0.85, sheen: 0.2, sheenRoughness: 0.7, bump: 0.7, repeat: 9 },
  leather: { roughness: 0.48, sheen: 0, sheenRoughness: 0.5, bump: 0.18, repeat: 3 },
};

export const fabricLabel: Record<FabricKind, string> = {
  wool: 'Brushed wool',
  cotton: 'Cotton twill',
  knit: 'Fine-gauge knit',
  silk: 'Washed silk',
  denim: 'Rigid denim',
  leather: 'Vegetable-tanned leather',
};
