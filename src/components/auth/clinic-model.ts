import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { figure } from "./figurines";

const blue = 0x2360e4, navy = 0x183b69, ice = 0xbcdafc, paper = 0xfffefa;
const mint = 0x2abda2, oak = 0xf2b97e, steel = 0x8ca8c8, glass = 0x89d9f6;
const halfTurn = Math.PI;
const turn = halfTurn / 2;

// All furniture is built facing +Z. Each station has its own local floor coordinates.
export function buildClinic() {
  const building = new T.Group();
  const station = (x: number, z: number, angle = 0) => {
    const room = new T.Group();
    room.position.set(x, 0, z);
    room.rotation.y = angle;
    building.add(room);
    return room;
  };
  const materials = new Map<number, T.MeshLambertMaterial>();
  function shape(room: T.Group, color: number, geometry: T.BufferGeometry, x: number, y: number, z: number) {
    if (!materials.has(color)) materials.set(color, new T.MeshLambertMaterial({ color }));
    const mesh = new T.Mesh(geometry, materials.get(color));
    mesh.position.set(x,y,z);
    room.add(mesh);
    return mesh;
  }
  function block(room: T.Group, color: number, x: number, y: number, z: number, w: number, h: number, d: number, radius = 0) {
    return shape(room, color, radius ? new RoundedBoxGeometry(w,h,d,2,radius) : new T.BoxGeometry(w,h,d), x,y,z);
  }
  function person(room: T.Group, kind: Parameters<typeof figure>[0], x: number, z: number, angle = 0, seated = false) {
    const model = figure(kind, seated);
    model.position.set(x,0,z);
    model.rotation.y = angle;
    room.add(model);
  }
  function cross(room: T.Group, color: number, x: number, y: number, z: number, width: number) {
    block(room,color,x,y,z,width,width*.34,.08,.04);
    block(room,color,x,y,z,width*.34,width,.081,.04);
  }
  function plant(x: number, z: number, scale = 1) {
    const room = station(x,z);
    shape(room,paper,new T.CylinderGeometry(.34,.25,.55,16),0,.28,0);
    shape(room,navy,new T.CylinderGeometry(.30,.3,.02,16),0,.56,0);
    for (let i=0; i<11; i++) {
      const angle = i * 2.4;
      const spread = i < 6 ? .24 : .11;
      const leaf = shape(room,[0x168c73,0x55ca82,0x138274,0x7ad68a][i%4],new T.SphereGeometry(1,9,8),
        Math.sin(angle)*spread, i<6 ? .91 : 1.12, Math.cos(angle)*spread);
      leaf.scale.set(.145,.48,.08);
      leaf.rotation.set(i<6 ? .7 : .28, angle, 0,"YXZ");
    }
    room.scale.setScalar(scale);
  }
  function chair(room: T.Group, x: number, z: number, color: number) {
    block(room,steel,x,.24,z,.14,.47,.15);
    block(room,steel,x,.06,z,.59,.09,.53,.03);
    block(room,color,x,.48,z,.77,.16,.69,.08);
    block(room,color,x,.85,z-.32,.77,.78,.15,.07).rotation.x=-.12;
  }
  function screen(room: T.Group,x: number,y: number,z: number) {
    block(room,navy,x,y+.15,z,.13,.29,.1);
    block(room,navy,x,y+.44,z,.76,.48,.11,.035);
    block(room,steel,x,y+.43,z+.056,.13,.055,.01);
    block(room,navy,x,y+.026,z-.22,.67,.05,.18);
  }
  function desk(room: T.Group, color: number, width: number) {
    block(room,navy,0,.1,0,width-.16,.2,.66);
    block(room,color,0,.53,0,width,.88,.79,.09);
    block(room,paper,0,1,0,width+.12,.12,.95,.054);
    for (let i=0;i<5;i++) block(room,oak,-width/2+.16+i*.106,.53,.4,.054,.81,.038);
    screen(room,.49,1.06,-.08);
    block(room,ice,-.36,1.08,.11,.46,.045,.3);
    block(room,paper,-.35,1.11,.13,.43,.025,.27);
  }

  // Plinth, tile seams and glazed exterior walls.
  block(building,0x2454b7,0,-.38,0,11.22,.46,11.22,.2);
  block(building,paper,0,-.17,0,11.27,.32,11.27,.15);
  for (let n=-5;n<=5;n++) {
    block(building,0xd4e3ec,n,0,0,.013,.005,11);
    block(building,0xd4e3ec,0,0,n,11,.005,.013);
  }
  for (const wall of [station(0,-5.32),station(-5.32,0,turn)]) {
    block(wall,0xf4f9ff,0,1.36,0,11.08,2.74,.29,.08);
    block(wall,blue,0,2.62,0,11.13,.32,.34,.06);
    block(wall,ice,0,.17,.16,10.96,.33,.09);
    for(const x of [-3.85,-2.15,2.15,3.85]) {
      block(wall,glass,x,1.6,.16,1.61,1.24,.04);
      block(wall,paper,x,1.6,.19,.055,1.26,.05);
      block(wall,ice,x,.96,.22,1.72,.085,.19);
    }
  }
  const facade = station(-4.53,-4.53, turn/2);
  block(facade,paper,0,2.78,0,2.14,1.95,.28,.13);
  cross(facade,blue,0,2.82,.18,1.10);
  for(const divider of [station(-3.47,-1.24),station(-1.24,-3.47,turn)]) {
    block(divider,paper,0,.5,0,3.45,1,.16);
    block(divider,glass,-.45,1.5,0,2.5,1.03,.08);
    block(divider,ice,-.45,2.02,0,2.56,.09,.15);
    block(divider,paper,.82,1.5,0,.12,1.1,.17);
  }

  // Exam room.
  const exam = station(-3,-3);
  block(exam,ice,.6,.39,-1.39,1.01,.75,2.45,.1);
  block(exam,blue,.6,.84,-1.39,1.09,.2,2.55,.09);
  block(exam,paper,.6,.97,-1.85,.92,.18,.52,.08);
  person(exam,"doctor",-.52,.19,turn*.82);
  chair(exam,-1.46,-.94,mint);
  plant(-4.74,-2,.86);

  // Observation chair, monitor cart and vital-sign display.
  const triage = station(-3.72,1.63,turn);
  chair(triage,0,0,blue);
  person(triage,"visitor",0,0,0,true);
  person(triage,"nurse",.71,.91,-turn-.5);
  block(triage,ice,-.98,.5,.20,.73,1,.62,.08);
  block(triage,paper,-.98,1.04,.20,.82,.1,.72);
  block(triage,navy,-.98,1.41,.20,.8,.66,.26,.08);
  for (let i=0;i<8;i++) block(triage,0x5cf8c2,-1.25+i*.077,1.39,.34,.043,[.05,.07,.12,.36,.13,.06,.08,.06][i],.02);
  plant(-4.62,4.54,1.45);

  const reception = station(-.46,3.59,turn);
  desk(reception,blue,3.01);
  cross(reception,paper,.48,.56,.41,.56);
  person(reception,"clerk",-.31,-.93,.16);
  person(reception,"visitor",-.3,1.05,halfTurn);
  plant(-2.26,4.77);

  // Pharmacy display with drawers, stocked shelves and dispensing desk.
  const pharmacy = station(2.38,-3.05);
  block(pharmacy,paper,.18,1.2,-1.74,4.08,2.4,.54);
  for (let j=0;j<3;j++) {
    block(pharmacy,oak,.18,.88+j*.47,-1.4,4.1,.09,.36);
    for(let i=0;i<14;i++) {
      const color = [mint,0xffa043,blue,0x70cddc,paper][(i+3*j)%5];
      const x = -1.62+i*.272;
      block(pharmacy,color,x,1.076+j*.47,-1.38,.214,.30,.21);
      block(pharmacy,paper,x,1.105+j*.47,-1.265,.21,.11,.03);
    }
  }
  desk(pharmacy,mint,3.45);
  cross(pharmacy,paper,0,.55,.41,.56);
  person(pharmacy,"nurse",-.23,-.83);
  person(pharmacy,"patient",-.36,1.03,halfTurn);
  plant(4.94,-4.64,1.13);

  const billing = station(3.79,-.27);
  desk(billing,oak,2.46);
  block(billing,navy,-.59,1.165,.12,.31,.15,.39,.05);
  block(billing,glass,-.59,1.25,.05,.25,.02,.13);
  person(billing,"clerk",.11,-.86);
  person(billing,"visitor",-.4,1.1,halfTurn);

  const lounge = station(.12,.26,.78);
  for(const x of [-.86,0,.86]) chair(lounge,x,0,blue);
  person(lounge,"patient",-.86,0,0,true);
  plant(-1.83,-.13,.88);
  const entry = station(3.87,3.87,turn/2);
  for(const side of [-1,1]) {
    block(entry,blue,side*1.34,1,0,.19,2,.25,.06);
    block(entry,glass,side*1.06,.97,0,.45,1.95,.093);
    block(entry,paper,side*.79,.97,0,.075,1.95,.11);
    block(entry,steel,side*.91,1,.08,.052,.48,.05);
  }
  block(entry,blue,0,2,0,2.87,.29,.28,.06);
  person(entry,"patient",0,.55,.1);
  plant(2.23,4.91);
  plant(4.91,2.23,1.17);
  return batch(building);
}

// Bake static transforms once and draw one mesh per color even on small screens.
function batch(building: T.Group) {
  const batches = new Map<string,T.BufferGeometry[]>();
  building.updateMatrixWorld();
  building.traverse((child) => {
    if (!(child instanceof T.Mesh)) return;
    const key = child.material.color.getHexString();
    const geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    geo.applyMatrix4(child.matrixWorld);
    geo.deleteAttribute("uv");
    if (!batches.has(key)) batches.set(key,[]);
    batches.get(key)!.push(geo);
    child.geometry.dispose();
    child.material.dispose();
  });
  const result = new T.Group();
  for(const [color, parts] of batches) {
    const mesh = new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({color: "#" + color}));
    mesh.receiveShadow = mesh.castShadow = true;
    result.add(mesh);
    parts.forEach(part => part.dispose());
  }
  return result;
}
