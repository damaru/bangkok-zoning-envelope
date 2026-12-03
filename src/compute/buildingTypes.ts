// Per-building-type parameters (spec FR4). Every value lives here; code paths only read them.
// All values are prototype values, not verified against a clause.
export type BuildingTypeId = 'condo' | 'office' | 'hotel' | 'residence' | 'utility';

export interface TypeParam {
  value: number;
  status: 'unverified';
  note: string;
}

export interface BuildingType {
  label: string;
  rules: Partial<{ openSpaceMinShare: TypeParam; floorHeight: TypeParam }>;
  maxHeight?: TypeParam;
  farCap?: TypeParam;
}

const NOTE = 'prototype value, not verified against a clause';
const p = (value: number): TypeParam => ({ value, status: 'unverified', note: NOTE });

export const BUILDING_TYPES: Record<BuildingTypeId, BuildingType> = {
  condo: { label: 'Condo', rules: {} },
  office: { label: 'Office', rules: { openSpaceMinShare: p(0.10) } },
  hotel: { label: 'Hotel', rules: {}, maxHeight: p(40) },
  residence: { label: 'Residence', rules: { floorHeight: p(3.0) } },
  utility: { label: 'Public utility', rules: {}, farCap: p(1.5) },
};
