import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/**
 * The Leanbot's 3D model, ported from the Pythaverse digital-twin build's
 * `src/views/experience/leanbot-core/leanbot-model.mjs` (the drawing code for
 * the wheels, body, sensors, servos and gripper fingers). Geometry, offsets and
 * colours are kept identical so this reads as the same robot the twin renders.
 *
 * Only the loader changed: the twin imports `../../../assets/wheel.glb` through
 * webpack, here the (meshopt-compressed) file lives in `public/models/wheel.glb`.
 */

/** Servo mesh names, set by `buildServo` and read by the twin's gripper code. */
export const SERVO_HAND = { LEFT: "servo-left", RIGHT: "servo-right" } as const;

/** Body red the twin uses (`leanbotColor = 0xEE2222`). */
export const LEANBOT_BODY_COLOR = 0xee2222;

const WHEEL_GLB_URL = "/models/wheel.glb";

/**
 * Wheel mesh loaded from `wheel.glb`. The glb is meshopt-compressed with WebP
 * textures, so the loader needs the meshopt decoder.
 */
class WheelGlb extends THREE.Group {
  constructor(pos: number) {
    super();
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      WHEEL_GLB_URL,
      (gltf) => {
        const model = gltf.scene;
        model.rotateX((90 * Math.PI) / 180);
        model.rotateY((180 * Math.PI) / 180);
        if (pos === -1) {
          // left wheel, invert side
          model.rotateY((180 * Math.PI) / 180);
        }
        this.add(model);
      },
      undefined,
      (error) => {
        console.error(error);
      },
    );
  }
}

function createBox(wx: number, wy: number, wz: number, cc: THREE.ColorRepresentation) {
  const material = new THREE.MeshLambertMaterial({ color: cc });
  const geometry = new THREE.BoxGeometry(wx, wy, wz);
  return new THREE.Mesh(geometry, material);
}

function createCylinder(radius: number, height: number, cc: THREE.ColorRepresentation) {
  const material = new THREE.MeshLambertMaterial({ color: cc });
  const nFace = 24;
  const geometry = new THREE.CylinderGeometry(radius, radius, height, nFace);
  return new THREE.Mesh(geometry, material);
}

function createCylinder2(radius: number, height: number, cc: THREE.ColorRepresentation) {
  const material = new THREE.MeshStandardMaterial({ color: cc });
  const nFace = 12;
  const geometry = new THREE.CylinderGeometry(radius, radius, height, nFace);
  return new THREE.Mesh(geometry, material);
}

function buildWheel(pos: number) {
  const width = 14 + 1;
  const wheelBase = 117;
  const zOffset = (wheelBase - width) / 2;
  const wheel = new WheelGlb(pos);
  wheel.name = "wheel" + pos;

  wheel.rotation.x = (90 * Math.PI) / 180;
  wheel.position.y = 0;
  wheel.position.z = zOffset * pos;

  const motorRR = 28 / 2;
  const motorHH = 19;
  const motorColor = 0x9999aa;
  const motorAxis = 8;
  const motor = createCylinder(motorRR, motorHH, motorColor);
  motor.position.z = -motorAxis;
  motor.position.y = (-pos * (width + motorHH + 1)) / 2;
  wheel.add(motor);

  const capXX = 14.6;
  const capYY = motorHH;
  const capZZ = (17 - 0 - motorRR) * 2;
  const cap = createBox(capXX, capYY, capZZ, 0x004488);
  cap.position.y = -0.1 * pos;
  cap.position.z = -motorRR;
  motor.add(cap);

  return wheel;
}

/**
 * A front panel replaces the cylinder's -Y cap, rather than sitting 0.05 mm
 * above it: coplanar caps flicker at the board-view distance.
 */
function createCylinderWithFace(
  radius: number,
  height: number,
  color: THREE.ColorRepresentation,
  faceRadius: number,
  faceColor: THREE.ColorRepresentation,
  holes: THREE.Mesh[] = [],
) {
  const cylinder = createCylinder(radius, height, color);
  const geometry = cylinder.geometry;
  const frontCap = geometry.groups.find((group) => group.materialIndex === 2)!;
  // CylinderGeometry emits side, +Y cap, then -Y cap. Keep side and back.
  geometry.setIndex(Array.from((geometry.index as THREE.BufferAttribute).array.slice(0, frontCap.start)));
  geometry.clearGroups();

  const face = new THREE.Group();
  face.name = "cylinder-face";
  face.position.y = -height / 2;
  cylinder.add(face);

  const rim = new THREE.Mesh(new THREE.RingGeometry(faceRadius, radius, 24), cylinder.material);
  rim.rotation.x = Math.PI / 2; // outward normal -Y, i.e. +X after assembly
  face.add(rim);

  const outline = new THREE.Shape();
  // Same 24-sided perimeter as the ring, so the two regions meet exactly.
  for (let i = 0; i < 24; i++) {
    const angle = (i * 2 * Math.PI) / 24;
    const x = faceRadius * Math.cos(angle);
    const y = faceRadius * Math.sin(angle);
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();

  for (const led of holes) {
    const hole = new THREE.Path();
    const ledGeom = led.geometry as THREE.CylinderGeometry;
    const { radiusBottom, radialSegments } = ledGeom.parameters;
    // Match the LED cylinder where it passes through the front panel.
    for (let i = 0; i < radialSegments; i++) {
      const angle = (i * 2 * Math.PI) / radialSegments;
      const x = led.position.x + radiusBottom * Math.sin(angle);
      const y = led.position.z + radiusBottom * Math.cos(angle);
      if (i === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
    hole.closePath();
    outline.holes.push(hole);
  }

  const panel = new THREE.Mesh(
    new THREE.ShapeGeometry(outline),
    new THREE.MeshLambertMaterial({ color: faceColor }),
  );
  panel.name = "front-panel";
  panel.rotation.x = Math.PI / 2;
  face.add(panel);

  holes.forEach((led) => face.add(led));
  return cylinder;
}

function buildLed(rr: number, aa: number, color: THREE.ColorRepresentation) {
  const ledRR = 5.5 / 2;
  const led = createCylinder2(ledRR, 1 + 1, color);
  led.position.x = rr * Math.sin(aa);
  led.position.z = -rr * Math.cos(aa);
  return led;
}

function buildRGB7() {
  const rgbRR = (25 - 2) / 2;
  const rgbHH = 5 + 1; // 1 = frontWidth/2
  const rgbYPos = 3;
  const ledGap = 8 - 0.5;
  const angle = (60 * Math.PI) / 180;
  const green = 0x22ff22;
  const off = 0x777777;

  const led0 = buildLed(0, 0, off);
  led0.name = "led-0";
  const led1 = buildLed(ledGap, 3 * angle, green);
  led1.name = "led-1";
  const led2 = buildLed(ledGap, 4 * angle, green);
  led2.name = "led-2";
  const led3 = buildLed(ledGap, 5 * angle, green);
  led3.name = "led-3";
  const led4 = buildLed(ledGap, 0 * angle, green);
  led4.name = "led-4";
  const led5 = buildLed(ledGap, 1 * angle, off);
  led5.name = "led-5";
  const led6 = buildLed(ledGap, 2 * angle, off);
  led6.name = "led-6";

  const rgb = createCylinderWithFace(rgbRR, rgbHH, 0x333333, rgbRR - 0.1, 0x888888, [
    led0,
    led1,
    led2,
    led3,
    led4,
    led5,
    led6,
  ]);
  rgb.rotation.z = Math.PI / 2;
  rgb.position.x = rgbHH / 2;
  rgb.position.y = rgbYPos;
  return rgb;
}

function buildRpr220(yy: number, xx: number, aa: number) {
  const rprWW = 4.9;
  const rprLL = 6.5;
  const rprHH = 6.4;
  const rpr = createBox(rprHH, rprLL, rprWW, 0x202020);
  rpr.rotation.x = (aa * Math.PI) / 180;
  rpr.position.y = yy;
  rpr.position.z = xx;
  return rpr;
}

function buildServo(dir: number) {
  const servoWW = 11.8;
  const servoHH = 22.5;
  const servoLL = 22.7 + 1; // 1 = frontWidth/2
  const servoOfs = 48 / 2 + servoWW / 2;

  const servoGroup = new THREE.Group();
  servoGroup.position.x = servoLL / 2;
  servoGroup.position.z = servoOfs * dir;

  const servo = createBox(servoLL, servoHH, servoWW, 0x004488);
  servoGroup.add(servo);

  const shaftRR = 7 / 2;
  const shaftHH = 9.5;
  const shaftYY = servoHH / 2 - 5.9;
  const shaftXX = servoLL / 2 + shaftHH / 2;
  const shaft = createCylinder(shaftRR, shaftHH, 0x9999ee);

  const vXX = 24;
  const vYY = 6 + 1;
  const vZZ = 12;

  const shaftGroup = new THREE.Group();
  shaftGroup.rotation.z = (90 * Math.PI) / 180;
  shaftGroup.position.y = shaftYY;
  shaftGroup.position.x = shaftXX;
  shaftGroup.rotation.x = (0 * dir * Math.PI) / 180;
  shaftGroup.name = "shaft";
  shaftGroup.add(shaft);
  servoGroup.add(shaftGroup);

  const va = createBox(vXX, vYY, vZZ, 0x663300);
  va.rotation.z = ((-90 / 4) * Math.PI) / 180;
  va.position.x = -vXX / 2;
  shaftGroup.add(va);

  const vb = createBox(vXX, vYY, vZZ, 0x663300);
  vb.rotation.z = ((90 / 4) * Math.PI) / 180;
  vb.position.x = -vXX / 2;
  vb.position.y = -8.5;
  shaftGroup.add(vb);

  return servoGroup;
}

function buildFront(bodyColor: THREE.ColorRepresentation) {
  const frontWidth = 2;
  const frontLength = 96;
  const frontHeight = 34;

  const frontGroup = new THREE.Group();
  frontGroup.position.y = -frontHeight / 2;
  frontGroup.position.x = -frontWidth / 2;

  const front = createBox(frontWidth, frontHeight, frontLength, bodyColor);

  const rprLL = 6.5;
  const rprWW = 4.9;
  const rprBottom = -frontHeight / 2 + rprLL / 2 - 0.1;
  front.add(buildRpr220(rprBottom, +6 * 2.54, 0));
  front.add(buildRpr220(rprBottom, +2 * 2.54, 0));
  front.add(buildRpr220(rprBottom, -2 * 2.54, 0));
  front.add(buildRpr220(rprBottom, -6 * 2.54, 0));
  const rprSide = frontLength / 2 - rprLL / 2 + 0.1;
  const rprSideHH = frontHeight / 2 - 2 * 2.54 - rprWW / 2;
  front.add(buildRpr220(rprSideHH, +rprSide, -90));
  front.add(buildRpr220(rprSideHH, -rprSide, +90));
  const rprCorner = 1.2 * 2.54;
  const rprCornerY = rprBottom + rprCorner;
  const rprCornerX = rprSide - rprCorner;
  front.add(buildRpr220(rprCornerY, +rprCornerX, -45));
  front.add(buildRpr220(rprCornerY, -rprCornerX, +45));
  front.add(buildRGB7());

  const servoLeft = buildServo(+1);
  servoLeft.name = SERVO_HAND.RIGHT;
  frontGroup.add(servoLeft);
  const servoRight = buildServo(-1);
  servoRight.name = SERVO_HAND.LEFT;
  frontGroup.add(servoRight);

  frontGroup.add(front);
  return frontGroup;
}

function buildHC04() {
  const jumpXX = 6 * 2.54;
  const jumpZZ = 6 * 2.54;
  const jumpYY = 8;
  const jumpGap = 13;

  const jump = createBox(jumpXX, jumpYY, jumpZZ, 0x202020);
  jump.position.y = jumpYY / 2;
  jump.position.x = -jumpGap - jumpXX / 2;

  const pcbXX = 1.6;
  const pcbYY = 20;
  const pcbZZ = 45;
  const pcb = createBox(pcbXX, pcbYY, pcbZZ, 0x006699);
  pcb.position.y = jumpYY / 2 + pcbYY / 2;
  pcb.position.x = -2.54 / 2;

  const eyeRR = 16 / 2;
  const eyeHH = 12;
  const eyeOfs = pcbZZ / 2 - 1.0 - eyeRR;
  const eye1 = createCylinderWithFace(eyeRR, eyeHH, 0xaaaaaa, eyeRR - 1.8, 0x444444);
  eye1.rotation.z = (90 * Math.PI) / 180;
  eye1.position.x = eyeHH / 2 + pcbXX / 2;
  eye1.position.z = +eyeOfs;
  const eye2 = createCylinderWithFace(eyeRR, eyeHH, 0xaaaaaa, eyeRR - 1.8, 0x444444);
  eye2.rotation.z = (90 * Math.PI) / 180;
  eye2.position.x = eyeHH / 2 + pcbXX / 2;
  eye2.position.z = -eyeOfs;
  pcb.add(eye1);
  pcb.add(eye2);

  jump.add(pcb);
  return jump;
}

function buildLbStepper() {
  const jumpXX = 10 * 2.54;
  const jumpZZ = 17 * 2.54;
  const jumpYY = 8 + 2.5;
  const jumpGap = 13 + 7 * 2.54;

  const jump = createBox(jumpXX, jumpYY, jumpZZ, 0x202020);
  jump.position.y = jumpYY / 2;
  jump.position.x = -jumpGap - jumpXX / 2;

  const pcbM = 0.5 * 2;
  const pcbYY = 1.6;
  const pcb = createBox(jumpXX + pcbM, pcbYY, jumpZZ + pcbM, 0xa00000);
  pcb.position.y = jumpYY / 2 + pcbYY / 2;
  jump.add(pcb);

  const connXX = 15;
  const connZZ = 10;
  const connYY = 5.5;
  const conn1 = createBox(connXX, connYY, connZZ, 0xaaaaaa);
  conn1.position.y = connYY / 2 + pcbYY / 2;
  conn1.position.z = +(jumpZZ / 2 - connZZ / 2 - pcbM);
  pcb.add(conn1);
  const conn2 = createBox(connXX, connYY, connZZ, 0xaaaaaa);
  conn2.position.y = connYY / 2 + pcbYY / 2;
  conn2.position.z = -(jumpZZ / 2 - connZZ / 2 - pcbM);
  pcb.add(conn2);

  return jump;
}

function buildArduino() {
  const jumpXX = 17 * 2.54;
  const jumpZZ = 7 * 2.54;
  const jumpYY = 8 + 2.5;
  const jumpGap = 13 + (7 + 11) * 2.54;

  const jump = createBox(jumpXX, jumpYY, jumpZZ, 0x202020);
  jump.position.y = jumpYY / 2;
  jump.position.x = -jumpGap - jumpXX / 2;

  const pcbM = 0.5 * 2;
  const pcbYY = 1.6;
  const pcb = createBox(jumpXX + pcbM, pcbYY, jumpZZ + pcbM, 0x006699);
  pcb.position.y = jumpYY / 2 + pcbYY / 2;
  jump.add(pcb);

  const connXX = 9;
  const connZZ = 7;
  const connYY = 3.5;
  const connHangover = 1.8;
  const conn = createBox(connXX, connYY, connZZ, 0xaaaaaa);
  conn.position.y = connYY / 2 + pcbYY / 2;
  conn.position.x = -jumpXX / 2 + connXX / 2 - connHangover;
  pcb.add(conn);

  const icXZ = 7.5;
  const icYY = 1;
  const ic = createBox(icXZ, icYY, icXZ, 0x333333);
  ic.rotation.y = (45 * Math.PI) / 180;
  ic.position.y = icYY / 2 + pcbYY / 2;
  ic.position.x = -2.54 * 1.5;
  pcb.add(ic);

  return jump;
}

function buildJDY33() {
  const pcbXX = 6 * 2.54;
  const pcbZZ = 31;
  const pcbYY = 1.6;
  const pcbBottom = 5.5;
  const pcbColor = 0x006699;
  const pcbGap = 13 + (7 + 11 + 18 + 2) * 2.54;

  const material = [
    new THREE.MeshBasicMaterial({ color: pcbColor }),
    new THREE.MeshBasicMaterial({ color: pcbColor }),
    new THREE.MeshLambertMaterial({ color: pcbColor }),
    new THREE.MeshBasicMaterial({ color: pcbColor }),
    new THREE.MeshBasicMaterial({ color: pcbColor }),
    new THREE.MeshBasicMaterial({ color: pcbColor }),
  ];
  const geometry = new THREE.BoxGeometry(pcbXX, pcbYY, pcbZZ);
  const pcb = new THREE.Mesh(geometry, material);
  pcb.position.y = pcbBottom + pcbYY / 2;
  pcb.position.x = -pcbGap - pcbXX / 2;

  const jumpXX = 6 * 2.54;
  const jumpZZ = 1 * 2.54;
  const jumpYY = pcbBottom;
  const jump = createBox(jumpXX, jumpYY, jumpZZ, 0x202020);
  jump.position.z = pcbZZ / 2 - jumpZZ / 2;
  jump.position.y = -pcbYY / 2 - jumpYY / 2;
  pcb.add(jump);

  const jump2X = 8 * 2.54;
  const jump2Y = 1 * 2.54;
  const jump2Z = 8;
  const jump2 = createBox(jump2X, jump2Y, jump2Z, 0x202020);
  jump2.position.z = pcbZZ / 2 + jump2Z / 2;
  jump2.position.y = -pcbBottom - pcbYY / 2 + jump2Y / 2;
  pcb.add(jump2);

  return pcb;
}

function buildTouchFinger(
  name: string,
  touchX: number,
  touchZ: number,
  bodyColor: THREE.ColorRepresentation,
) {
  const fingerRadius = 15.0 / 2;
  const fingerLength = 40;
  const cBody = new THREE.Color(bodyColor);
  const cGray = new THREE.Color(0xa0a0a0);
  const fingerColor = new THREE.Color().lerpColors(cBody, cGray, 0.5);

  const finger = createCylinder(fingerRadius, fingerLength, fingerColor);
  finger.position.x = touchX;
  finger.position.z = touchZ;
  finger.position.y = fingerLength / 2;
  finger.rotation.x = (Math.sign(touchZ) * 15 * Math.PI) / 180;
  finger.visible = false;
  finger.name = "RobotTB" + name.toUpperCase();
  return finger;
}

function buildAllFingers(bodyFaceW: number, bodyColor: THREE.ColorRepresentation) {
  const fingers = new THREE.Group();
  const fingerOffsetX = 25.0;
  const fingerOffsetZ = bodyFaceW / 2;
  fingers.add(buildTouchFinger("1A", +fingerOffsetX, -fingerOffsetZ, bodyColor));
  fingers.add(buildTouchFinger("1B", +fingerOffsetX, +fingerOffsetZ, bodyColor));
  fingers.add(buildTouchFinger("2A", -fingerOffsetX, -fingerOffsetZ, bodyColor));
  fingers.add(buildTouchFinger("2B", -fingerOffsetX, +fingerOffsetZ, bodyColor));

  const jumpXX = 10 * 2.54;
  const jumpGap = 13 + 7 * 2.54;
  fingers.position.x = -jumpGap - jumpXX / 2;
  return fingers;
}

function buildBody(bodyColor: THREE.ColorRepresentation, leanbotId: number) {
  const wheelRadius = 30 / 2;
  const bodyTop = 37;
  const bodyFront = 13 + 7 * 2.54 + 5 * 2.54;
  const bodyLength = 128;
  const bodyHeight = 30 - 3;

  const body = new THREE.Group(); // local origin at top front
  body.position.y = bodyTop - wheelRadius;
  body.position.x = bodyFront;

  const bodyFaceT = 1.6 + 0.4;
  const bodyFaceW = 57;
  const bodyWidth = bodyFaceW - 2 * (2.54 * 2);

  const box = createBox(bodyLength, bodyHeight, bodyWidth, bodyColor);
  box.position.y = -bodyHeight / 2;
  box.position.x = -bodyLength / 2;

  const face = createBox(bodyLength, bodyFaceT, bodyFaceW, bodyColor);
  face.position.y = bodyHeight / 2 - bodyFaceT / 2;
  box.add(face);

  body.add(box);
  body.add(buildFront(bodyColor));
  body.add(buildHC04());
  body.add(buildLbStepper());
  body.add(buildArduino());
  body.add(buildJDY33());
  body.add(buildAllFingers(bodyFaceW, bodyColor));

  void leanbotId; // kept for parity with the twin's per-robot signature
  return body;
}

/**
 * Builds the Leanbot as a `THREE.Group`, ready to add to a scene. `bodyColor`
 * tints the chassis (the twin uses {@link LEANBOT_BODY_COLOR}).
 */
export function buildLeanBot(
  bodyColor: THREE.ColorRepresentation = LEANBOT_BODY_COLOR,
  leanbotId = 0,
): THREE.Group {
  const wheelRadius = 30 / 2;
  const leanAngle = 4.0;

  const robot = new THREE.Group();

  const lean = new THREE.Group();
  lean.add(buildWheel(+1));
  lean.add(buildWheel(-1));
  lean.add(buildBody(bodyColor, leanbotId));

  lean.rotation.z = (leanAngle * Math.PI) / 180;
  lean.position.y = wheelRadius;
  robot.add(lean);

  return robot;
}
