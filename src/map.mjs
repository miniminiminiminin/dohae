// 오프라인 GeoJSON 지도. 작은 지역 다각형을 D3 구면 링 관례에 맞춘 사본으로 그린다.
import { geoArea, geoBounds, geoEquirectangular, geoMercator, geoPath } from 'd3-geo';

const fail = message => { throw new Error(`도해 지도: ${message}`); };
const clone = value => JSON.parse(JSON.stringify(value));
const TYPES = new Set(['Point', 'MultiPoint', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon']);
const finitePoint = p => Array.isArray(p) && p.length >= 2 && p.length <= 3 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
function coordinates(g) {
  const depth = { Point: 0, MultiPoint: 1, LineString: 1, MultiLineString: 2, Polygon: 2, MultiPolygon: 3 }[g.type];
  return depth === 0 ? [g.coordinates] : g.coordinates.flat(depth - 1);
}
function readLocal(file) {
  if (/^[a-z]+:\/\//i.test(file) || /^(?:\\\\|\/\/)/.test(file)) fail('자료 파일은 원격 URL·네트워크 공유가 아닌 로컬 경로여야 한다');
  const fs = globalThis.process?.getBuiltinModule?.('node:fs'), path = globalThis.process?.getBuiltinModule?.('node:path');
  if (!fs) fail('자료 파일은 Node에서만 읽는다. 브라우저에서는 자료 아래 GeoJSON을 붙인다');
  try { return fs.readFileSync(path.resolve(globalThis.process.env.BOOK_DIR || globalThis.process.cwd(), file), 'utf8'); }
  catch (error) { fail(`자료 파일을 읽을 수 없다: ${file} (${error.code || error.message})`); }
}

export function parseMap(lines) {
  const doc = { kind: 'map', pro: 'map', theme: null, projection: 'equirectangular', notes: [], geojson: null };
  let data = null;
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i].trim();
    if (!text || text.startsWith('%%')) continue;
    let m;
    if (text === '자료') { if (data !== null) fail('자료를 두 번 지정했다'); data = lines.slice(i + 1).join('\n'); break; }
    if ((m = /^자료 파일\s+(.+)$/.exec(text))) { if (data !== null) fail('자료를 두 번 지정했다'); data = readLocal(m[1].trim()); continue; }
    if ((m = /^투영\s+(\S+)$/.exec(text))) { if (!['equirectangular', 'mercator'].includes(m[1])) fail(`지원하지 않는 투영: ${m[1]}`); doc.projection = m[1]; continue; }
    if ((m = /^테마\s+(책|발표)$/.exec(text))) { doc.theme = m[1]; continue; }
    if ((m = /^(출처|주)\s+(.+)$/.exec(text))) { doc.notes.push(`${m[1]}: ${m[2]}`); continue; }
    fail(`지원하지 않는 구문: ${text}`);
  }
  if (data === null) fail('자료 아래 FeatureCollection GeoJSON 또는 자료 파일 경로가 필요하다');
  try { doc.geojson = JSON.parse(data.replace(/^\uFEFF/, '')); } catch (error) { fail(`GeoJSON JSON 구문 오류: ${error.message}`); }
  validate(doc.geojson, doc.projection);
  return doc;
}

function validate(data, projection) {
  if (!data || data.type !== 'FeatureCollection' || !Array.isArray(data.features) || !data.features.length) fail('빈 자료가 아닌 FeatureCollection이 필요하다');
  if ('crs' in data) fail('CRS 지정은 지원하지 않는다. RFC7946 WGS84 경도·위도만 받는다');
  const line = (points, ring = false) => {
    if (!Array.isArray(points) || points.length < (ring ? 4 : 2)) fail(`${ring ? '링' : '선'}의 점 수가 부족하다`);
    if (!points.every(finitePoint)) fail('좌표는 유한한 [경도 -180~180, 위도 -90~90]이어야 한다');
    if (ring && (points[0].length !== points.at(-1).length || points[0].some((v, i) => v !== points.at(-1)[i]))) fail('다각형 링이 닫히지 않았다');
    if (ring && new Set(points.slice(0, -1).map(p => `${p[0]},${p[1]}`)).size < 3) fail('링에는 서로 다른 점이 셋 이상 필요하다');
    for (let i = 1; i < points.length; i++) if (Math.abs(points[i][0] - points[i - 1][0]) > 180) fail('날짜변경선을 가로지르는 선·링은 현재 지원하지 않는다. 자료를 경계에서 나눈다');
  };
  const polygon = rings => {
    if (!Array.isArray(rings) || !rings.length) fail('다각형 링이 비었다');
    rings.forEach(ring => line(ring, true));
    for (const ring of rings) {
      const area = geoArea({ type: 'Polygon', coordinates: [ring] });
      if (Math.min(area, 4 * Math.PI - area) < 1e-12) fail('면적이 0인 다각형 링이다');
    }
  };
  for (const [i, feature] of data.features.entries()) {
    if (!feature || feature.type !== 'Feature' || !feature.geometry) fail(`${i + 1}번 Feature에 geometry가 필요하다`);
    if ('crs' in feature || 'crs' in feature.geometry) fail('Feature/geometry CRS 지정은 지원하지 않는다');
    const g = feature.geometry;
    if (!TYPES.has(g.type)) fail(`지원하지 않는 geometry: ${g.type}`);
    if (!Array.isArray(g.coordinates) || !g.coordinates.length) fail(`${g.type} 좌표가 비었다`);
    if (g.type === 'LineString') line(g.coordinates);
    if (g.type === 'MultiLineString') g.coordinates.forEach(p => line(p));
    if (g.type === 'Polygon') polygon(g.coordinates);
    if (g.type === 'MultiPolygon') g.coordinates.forEach(polygon);
    let points;
    try { points = coordinates(g); } catch { fail(`${g.type} 좌표 중첩 구조가 잘못되었다`); }
    if (!points.length || !points.every(finitePoint)) fail('좌표는 유한한 [경도 -180~180, 위도 -90~90]이어야 한다');
    if (projection === 'mercator' && points.some(p => Math.abs(p[1]) === 90)) fail('mercator 투영은 극점(위도 ±90도)을 지원하지 않는다');
  }
}

function normalize(data) {
  const copy = clone(data), rings = [];
  copy.features.forEach((feature, featureIndex) => {
    const g = feature.geometry;
    const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    polygons.forEach((polygon, polygonIndex) => polygon.forEach((ring, ringIndex) => {
      const before = geoArea({ type: 'Polygon', coordinates: [ring] });
      const reverse = ringIndex === 0 ? before > 2 * Math.PI : before < 2 * Math.PI;
      if (reverse) ring.reverse();
      rings.push({ featureIndex, polygonIndex, ringIndex, role: ringIndex ? 'hole' : 'outer', reversed: reverse, areaBefore: before, areaAfter: geoArea({ type: 'Polygon', coordinates: [ring] }) });
    }));
  });
  return { copy, rings };
}

export function layoutMap(doc, T, H) {
  validate(doc.geojson, doc.projection);
  const { copy, rings } = normalize(doc.geojson);
  const W = Math.round(T.maxWidth || 506), fs = Math.max(10, T.subSize || 11), margin = 18;
  if (W < 120) fail('지도 폭은 120px 이상이어야 한다');
  const plot = { x: margin, y: margin, w: W - 2 * margin, h: Math.round((W - 2 * margin) * 0.65) };
  const projection = doc.projection === 'mercator' ? geoMercator() : geoEquirectangular();
  let fitData = copy;
  const all = copy.features.flatMap(f => coordinates(f.geometry));
  const lon = all.map(p => p[0]), lat = all.map(p => p[1]);
  // fitExtent on one point is singular. A one-degree local viewing window is explicit.
  const singleLocation = Math.max(...lon) === Math.min(...lon) && Math.max(...lat) === Math.min(...lat);
  if (singleLocation) {
    const [x, y] = all[0];
    fitData = { type: 'MultiPoint', coordinates: [[Math.max(-180, x - .5), Math.max(-89.9, y - .5)], [Math.min(180, x + .5), Math.min(89.9, y + .5)]] };
  }
  projection.fitExtent([[plot.x + 5, plot.y + 5], [plot.x + plot.w - 5, plot.y + plot.h - 5]], fitData);
  const path = geoPath(projection).pointRadius(3.5), texts = [], shapes = [];
  copy.features.forEach((feature, featureIndex) => {
    shapes.push({ featureIndex, type: feature.geometry.type, d: path(feature), bounds: path.bounds(feature), area: path.area(feature),
      coordinates: coordinates(feature.geometry).map(input => ({ input: [...input], projected: projection(input) })) });
    const label = feature.properties?.label;
    if (typeof label === 'string' && label.trim()) {
      const [x, y] = path.centroid(feature), w = H.textWidth(label, fs);
      const tx = Math.max(plot.x + 2, Math.min(x + 7, plot.x + plot.w - w - 2)), ty = Math.max(plot.y + fs, Math.min(y - 7, plot.y + plot.h - 2));
      texts.push({ s: label, x: tx, y: ty, size: fs, role: 'label', featureIndex, box: { x: tx, y: ty - fs * .82, w, h: fs * 1.05 } });
    }
  });
  let bottom = plot.y + plot.h + 8;
  for (const note of doc.notes) for (const s of H.wrap(note, fs, W - 2 * margin)) {
    bottom += fs * 1.4;
    texts.push({ s, x: margin, y: bottom, size: fs, role: 'note', box: { x: margin, y: bottom - fs * .82, w: H.textWidth(s, fs), h: fs * 1.05 } });
  }
  return { doc, T, pro: 'map', W, H: Math.ceil(bottom + margin), plot, normalized: copy, rings, projection, shapes, texts,
    projectionInfo: { name: doc.projection, scale: projection.scale(), translate: projection.translate(), center: projection.center(), rotate: projection.rotate(), singleLocationWindow: singleLocation, geographicBounds: geoBounds(copy), projectedBounds: path.bounds(copy) },
    boxes: new Map(), edges: [], clusters: [], X: [], Y: [], colW: [], rowH: [] };
}

export function renderMap(L, H) {
  const esc = H.esc, r = H.r1;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" role="img"><title>GeoJSON 지도 (${L.doc.projection})</title><rect width="${L.W}" height="${L.H}" fill="#fff"/>`;
  svg += `<rect x="${L.plot.x}" y="${L.plot.y}" width="${L.plot.w}" height="${L.plot.h}" fill="#f6f6f6" stroke="#b5b5b5" stroke-width=".6"/>`;
  // Areas first, lines second, points last so data order never hides a point under land.
  const rank = type => /Polygon/.test(type) ? 0 : /Line/.test(type) ? 1 : 2;
  for (const s of [...L.shapes].sort((a, b) => rank(a.type) - rank(b.type))) svg += `<path d="${esc(s.d || '')}" fill="${rank(s.type) === 0 ? '#dedede' : rank(s.type) === 2 ? '#202020' : 'none'}" fill-rule="nonzero" stroke="#303030" stroke-width="${rank(s.type) === 1 ? 1.4 : .8}"/>`;
  for (const t of L.texts) svg += `<text x="${r(t.x)}" y="${r(t.y)}" font-size="${t.size}" font-family="${esc(L.T.font || L.T.fontFamily || 'sans-serif')}" fill="#222"${t.role === 'label' ? ' stroke="#fff" stroke-width="2.5" paint-order="stroke"' : ''}>${esc(t.s)}</text>`;
  return svg + '</svg>';
}

export function checkMap(L, H) {
  let nonFinite = 0, geometryMismatch = 0, clipped = 0, labelOverlap = 0;
  const outside = (x, y) => x < L.plot.x - .1 || y < L.plot.y - .1 || x > L.plot.x + L.plot.w + .1 || y > L.plot.y + L.plot.h + .1;
  for (const s of L.shapes) {
    if (!s.d || /NaN|Infinity/.test(s.d)) nonFinite++;
    const flat = s.bounds.flat();
    if (!flat.every(Number.isFinite)) nonFinite++;
    else if (outside(...s.bounds[0]) || outside(...s.bounds[1])) clipped++;
    for (const p of s.coordinates) {
      if (!p.projected.every(Number.isFinite)) { nonFinite++; continue; }
      const inv = L.projection.invert(p.projected);
      if (!inv || Math.abs(inv[0] - p.input[0]) > 1e-6 || Math.abs(inv[1] - p.input[1]) > 1e-6) geometryMismatch++;
    }
  }
  for (let i = 0; i < L.texts.length; i++) {
    const a = L.texts[i].box;
    if (![a.x, a.y, a.w, a.h].every(Number.isFinite)) nonFinite++;
    if (a.x < 0 || a.y < 0 || a.x + a.w > L.W || a.y + a.h > L.H) clipped++;
    for (let j = i + 1; j < L.texts.length; j++) if (H.rectHit(a, L.texts[j].box)) labelOverlap++;
  }
  return { nonFinite, geometryMismatch, labelOverlap, clipped, defects: nonFinite + geometryMismatch + labelOverlap + clipped };
}

export function geometryMap(L) {
  return { kind: 'map', pro: 'map', width: L.W, height: L.H, plot: L.plot, projection: L.projectionInfo, rings: L.rings,
    normalizedGeoJSON: L.normalized, shapes: L.shapes, texts: L.texts,
    limitations: ['WGS84 longitude/latitude only; no CRS conversion or remote tiles.', 'Polygon interiors are the smaller spherical region; hemisphere complements and antimeridian-crossing segments are unsupported.', 'Labels use properties.label; no authoritative geographic boundary is supplied.'] };
}
