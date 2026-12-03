// lng/lat <-> UTM 47N (EPSG:32647) so areas and distances are in metres (plan req 7).
import proj4 from 'proj4';

const UTM47N = '+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
const toUtm = proj4('EPSG:4326', UTM47N);

export function lngLatToMetric(p: [number, number]): [number, number] {
  const [x, y] = toUtm.forward(p);
  return [x, y];
}

export function metricToLngLat(p: [number, number]): [number, number] {
  const [lng, lat] = toUtm.inverse(p);
  return [lng, lat];
}
