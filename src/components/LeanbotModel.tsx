"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ConvexHull } from "three/examples/jsm/math/ConvexHull.js";
import { buildLeanBot } from "@/lib/leanbot-model";

/**
 * Renders the Leanbot 3D model (see `src/lib/leanbot-model.ts`) into a sized
 * container with drag-to-rotate and a slow idle spin. Pure three.js, no R3F:
 * one scene, one camera, one light rig, torn down on unmount.
 */
export function LeanbotModel({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const robot = buildLeanBot();
    scene.add(robot);

    // Frame the robot from its own bounds so the camera never has to be retuned
    // when the geometry in leanbot-model.ts changes.
    const box = new THREE.Box3().setFromObject(robot);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    // Frame by the bounding sphere, not the max dimension: the model spins, so
    // a single axis-aligned box measurement clips corners at some orbit angles.
    // The sphere guarantees every part stays inside the frustum at any angle.
    const radius = box.getBoundingSphere(new THREE.Sphere()).radius;

    const FOV = 34;
    const vFov = THREE.MathUtils.degToRad(FOV);
    const tanV = Math.tan(vFov / 2);

    // Reduce the model's real vertices to their convex hull. The silhouette of a
    // solid under perspective is bounded by its hull vertices, so fitting those —
    // not the loose axis-aligned box corners, whose empty air corners shrink the
    // model — frames the actual shape as tightly as possible while still
    // guaranteeing nothing is clipped at any orbit angle.
    robot.updateMatrixWorld(true);
    const worldPoints: THREE.Vector3[] = [];
    robot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      const geom = mesh.geometry as THREE.BufferGeometry | undefined;
      const position = geom?.getAttribute("position") as
        | THREE.BufferAttribute
        | undefined;
      if (!geom || !position) return;
      for (let i = 0; i < position.count; i += 1) {
        worldPoints.push(
          new THREE.Vector3()
            .fromBufferAttribute(position, i)
            .applyMatrix4(mesh.matrixWorld),
        );
      }
    });
    const hull = new ConvexHull().setFromPoints(worldPoints);
    const fitPoints: THREE.Vector3[] = [];
    if (hull.vertices.length > 0) {
      for (const vertex of hull.vertices) {
        fitPoints.push(vertex.point.clone().sub(center));
      }
    } else {
      for (const x of [box.min.x, box.max.x]) {
        for (const y of [box.min.y, box.max.y]) {
          for (const z of [box.min.z, box.max.z]) {
            fitPoints.push(new THREE.Vector3(x, y, z).sub(center));
          }
        }
      }
    }

    // OrbitControls keeps the camera between these polar angles and sweeps the
    // azimuth continuously, so those are the directions the fit must cover.
    const polarMin = Math.PI * 0.12;
    const polarMax = Math.PI * 0.62;
    const NDC_MARGIN = 0.95; // lift the model off the very edge of the frame

    /**
     * Minimal camera distance at which every hull point stays inside the frustum
     * for every orbit direction at this container aspect. For a point offset `p`
     * and view direction `u`, the distance needed on each screen axis is
     *   p·u + |p·axis| / (margin · tan(halfFov))
     * and the max over points, axes and directions governs the fit.
     */
    const fitDistance = (aspect: number) => {
      const tanH = tanV * aspect;
      const up = new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3();
      const camUp = new THREE.Vector3();
      const dir = new THREE.Vector3();
      const polarSamples = 9;
      const azimuthSamples = 72;
      let needed = 0;

      for (let pi = 0; pi <= polarSamples; pi += 1) {
        const phi = polarMin + ((polarMax - polarMin) * pi) / polarSamples;
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);
        for (let ai = 0; ai < azimuthSamples; ai += 1) {
          const theta = (Math.PI * 2 * ai) / azimuthSamples;
          dir.set(sinPhi * Math.sin(theta), cosPhi, sinPhi * Math.cos(theta));
          right.crossVectors(up, dir).normalize();
          camUp.crossVectors(dir, right).normalize();
          for (const p of fitPoints) {
            const forward = p.dot(dir);
            const needH = Math.abs(p.dot(right)) / (NDC_MARGIN * tanH);
            const needV = Math.abs(p.dot(camUp)) / (NDC_MARGIN * tanV);
            const need = forward + Math.max(needH, needV);
            if (need > needed) needed = need;
          }
        }
      }
      return needed;
    };

    const camera = new THREE.PerspectiveCamera(FOV, 1, radius * 0.01, radius * 100);
    // Leanbot's front (gripper, RGB ring, ultrasonic) faces +X; a 3/4 view from
    // front-right-above shows the front and the drive wheels at once.
    const dir = new THREE.Vector3(1.0, 0.5, 0.82).normalize();
    camera.position.copy(center).addScaledVector(dir, fitDistance(4 / 3));
    camera.lookAt(center);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    host.appendChild(canvas);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xc8c8c8, 2.4);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.copy(center).add(new THREE.Vector3(0.7, 1.2, 0.6).multiplyScalar(maxDim * 2));
    key.target.position.copy(center);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    const shadowCam = key.shadow.camera as THREE.OrthographicCamera;
    const shadowSpan = maxDim * 1.15;
    shadowCam.left = -shadowSpan;
    shadowCam.right = shadowSpan;
    shadowCam.top = shadowSpan;
    shadowCam.bottom = -shadowSpan;
    shadowCam.near = 0.1;
    shadowCam.far = maxDim * 8;
    shadowCam.updateProjectionMatrix();
    scene.add(key);
    scene.add(key.target);

    const fill = new THREE.DirectionalLight(0xffffff, 1.0);
    fill.position.copy(center).add(new THREE.Vector3(-1, 0.5, -0.8).multiplyScalar(maxDim * 2));
    scene.add(fill);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(maxDim * 4, maxDim * 4),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(center.x, box.min.y - 0.01, center.z);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, canvas);
    controls.target.copy(center);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = polarMin;
    controls.maxPolarAngle = polarMax;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 1.6;
    controls.update();

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Keep the current orbit direction; only re-fit the distance when the
      // aspect changes so the sphere still fits without snapping the view back.
      const offset = camera.position
        .clone()
        .sub(controls.target)
        .setLength(fitDistance(camera.aspect));
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(host);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ position: "absolute", inset: 0 }}
      aria-hidden="true"
    />
  );
}
