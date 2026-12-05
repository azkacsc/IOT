"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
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
    const fitDist = radius / Math.sin(THREE.MathUtils.degToRad(FOV / 2)) * 0.82;

    const camera = new THREE.PerspectiveCamera(FOV, 1, fitDist / 100, fitDist * 100);
    // Leanbot's front (gripper, RGB ring, ultrasonic) faces +X; a 3/4 view from
    // front-right-above shows the front and the drive wheels at once.
    const dir = new THREE.Vector3(1.0, 0.5, 0.82).normalize();
    camera.position.copy(center).addScaledVector(dir, fitDist);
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
    controls.minPolarAngle = Math.PI * 0.12;
    controls.maxPolarAngle = Math.PI * 0.62;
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
