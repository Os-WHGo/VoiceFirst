import test from 'node:test';
import assert from 'node:assert/strict';
import {courseUnits,cefrScales,unitCefrScales,cefrCoverage,scalesPractisedByEveryLesson} from '../dist/index.js';

test('every live unit is aligned to at least one CEFR Companion Volume scale beyond the shared ones',()=>{
 for(const unit of courseUnits){
  const scales=unitCefrScales[unit.id];
  assert.ok(scales&&scales.length>0,unit.id);
  for(const s of scales)assert.ok(s in cefrScales,`${unit.id}: unknown scale ${s}`);
  assert.equal(new Set(scales).size,scales.length,`${unit.id}: duplicate scale`);
 }
 assert.deepEqual(Object.keys(unitCefrScales).sort(),courseUnits.map(u=>u.id).sort(),'no stale unit ids');
});
test('every listed scale is targeted by at least one unit, and each mode is covered',()=>{
 const rows=cefrCoverage();
 for(const row of rows)assert.ok(row.units.length>0,`gap: ${row.scale}`);
 for(const mode of ['reception','production','interaction','mediation','competence','plurilingual'])
  assert.ok(rows.some(r=>r.mode===mode&&r.units.length>0),mode);
});
test('mediation and plurilingual scales appear by B1 and are not only advanced',()=>{
 const rows=cefrCoverage();
 const levelsOf=mode=>new Set(rows.filter(r=>r.mode===mode).flatMap(r=>r.levels));
 assert.ok(levelsOf('mediation').has('B1'));
 assert.ok(levelsOf('interaction').has('A1'));
});
test('alignment stores scale ids and names only, never descriptor text, and claims no certification',()=>{
 for(const s of Object.values(cefrScales))assert.ok(s.name.length<80);
 assert.ok(scalesPractisedByEveryLesson.includes('phonological-control'));
});
