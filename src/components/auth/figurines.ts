import {
  BoxGeometry, CapsuleGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry, Vector3,
  type BufferGeometry,
} from "three";

const uniforms = {
  nurse:   { skin: 0xd88b63, hair: 0x302136, shirt: 0x21c5ac, pants: 0x117e86 },
  doctor:  { skin: 0xf3b28b, hair: 0x202639, shirt: 0xfffefa, pants: 0x295386 },
  visitor: { skin: 0xa96245, hair: 0x241c29, shirt: 0xffae45, pants: 0x274570 },
  clerk:   { skin: 0xe9a173, hair: 0x462939, shirt: 0x92caff, pants: 0x18335b },
  patient: { skin: 0xffc39b, hair: 0x40232c, shirt: 0xff7257, pants: 0x2a5476 },
};

type Point = [number, number, number];

// Local +Z faces the counter. Keep the feet on the floor in both poses.
export function figure(kind: keyof typeof uniforms, seated = false): Group {
  const { skin, hair, shirt, pants } = uniforms[kind];
  const navy = 0x18335b;
  const white = 0xfffdf6;
  const clinical = kind === "doctor" || kind === "nurse";
  const person = new Group();
  const upper = new Group();
  const paints = new Map<number, MeshLambertMaterial>();
  person.add(upper);
  upper.position.y = seated ? -.065 : 0;

  function part(geometry: BufferGeometry, color: number, position: Point, group = upper) {
    if (!paints.has(color)) paints.set(color, new MeshLambertMaterial({ color }));
    const mesh = new Mesh(geometry, paints.get(color));
    mesh.position.set(...position);
    group.add(mesh);
    return mesh;
  }

  function oval(color: number, center: Point, radii: Point, group = upper) {
    const detail = Math.max(...radii) > .18 ? 16 : 10;
    const mesh = part(new SphereGeometry(1, detail, detail / 2), color, center, group);
    mesh.scale.set(...radii);
    return mesh;
  }

  function segment(color: number, radius: number, start: Point, end: Point, group = upper) {
    const a = new Vector3(...start);
    const b = new Vector3(...end);
    const shape = new CapsuleGeometry(radius, a.distanceTo(b), 3, 10);
    const mesh = part(shape, color, a.clone().lerp(b, .5).toArray(), group);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
    return mesh;
  }

  const torso = part(new CapsuleGeometry(.5, 1, 4, 16), shirt, [0, .79, 0]);
  torso.scale.set(.465, .225, .31);
  oval(skin, [0, 1.01, 0], [.106, .115, .105]);
  oval(skin, [0, 1.267, .008], [.275, .26, .25]);
  oval(skin, [0, 1.227, .253], [.027, .025, .025]);
  oval(hair, [0, 1.317, -.052], [.295, .248, .259]);
  const sweep = kind === "doctor" || kind === "visitor" ? 1 : -1;
  oval(hair, [.085 * sweep, 1.45, .134], [.215, .104, .116]).rotation.z = -.37 * sweep;
  oval(hair, [-.171 * sweep, 1.412, .107], [.126, .09, .11]).rotation.z = .7 * sweep;

  for (const side of [-1, 1]) {
    const x = side * .102;
    const ankle = seated ? .36 : side * .027;
    const knee: Point = [x, seated ? .559 : .62, seated ? .36 : 0];
    segment(pants, .085, [x, .115, ankle], knee, person);
    if (seated) segment(pants, .085, [x, .559, -.01], knee, person);
    oval(clinical ? white : navy, [x, .07, ankle + .042], [.095, .07, .145], person);

    const elbow: Point = [side * .255, .77, .044];
    const hand: Point = clinical ? [side * .162, .824, .275]
      : seated ? [side * .154, .72, .228] : [side * .24, .573, .103];
    segment(shirt, .083, [side * .173, .918, 0], elbow);
    segment(kind === "doctor" ? white : skin, .055, elbow, hand);
    oval(skin, hand, [.064, .07, .069]);
    oval(skin, [side * .265, 1.236, 0], [.041, .055, .042]);
    oval(hair, [side * .249, 1.349, .045], [.04, .114, .091]);
    oval(0x211b2a, [side * .104, 1.267, .24], [.02, .029, .016]);
  }

  if (kind === "nurse") {
    oval(hair, [0, 1.406, -.286], [.153, .141, .146]);
    part(new BoxGeometry(.12, .081, .018), white, [.083, .82, .149]);
    part(new BoxGeometry(.08, .022, .02), navy, [.083, .831, .153]);
  } else if (kind === "doctor") {
    const tube = new TorusGeometry(.108, .017, 6, 14, Math.PI);
    part(tube, navy, [0, .869, .16]).rotation.z = Math.PI;
    for (const side of [-1, 1]) segment(navy, .017, [side * .108, .87, .16], [side * .11, .998, 0]);
    oval(0x429bc3, [0, .744, .171], [.045, .045, .022]);
  } else if (kind === "clerk") {
    oval(hair, [0, 1.154, -.224], [.115, .231, .11]).rotation.x = .28;
    for (const side of [-1, 1]) segment(0x154cd3, .019, [side * .133, .984, .044], [0, .75, .178]);
    part(new BoxGeometry(.103, .131, .023), white, [0, .71, .17]);
    part(new BoxGeometry(.105, .033, .025), navy, [0, .745, .174]);
  } else if (kind === "visitor" && !seated) {
    oval(navy, [0, .785, -.17], [.217, .225, .13]);
    oval(0x4372aa, [0, .737, -.255], [.16, .12, .064]);
    for (const side of [-1, 1]) segment(navy, .026, [side * .14, .99, 0], [side * .19, .699, .091]);
  } else if (kind === "patient") {
    oval(hair, [0, 1.164, -.134], [.293, .204, .162]);
  }

  return person;
}
