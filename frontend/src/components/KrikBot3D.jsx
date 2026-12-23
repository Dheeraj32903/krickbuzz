import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export default function KrikBot3D({ thinking = false, size = 56, className = '' }) {
  const mountRef = useRef(null);
  const thinkingRef = useRef(thinking);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    thinkingRef.current = thinking;
  }, [thinking]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    let frameId;
    let disposed = false;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0.08, 4.45);

    // Studio lighting: crisp front key + cool steel-blue rim + soft sky fill
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(2.4, 3.2, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rimLight.position.set(-2.8, 1.2, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.7);
    fillLight.position.set(2.6, -1.4, -0.5);
    scene.add(fillLight);

    // Materials matching the matte slate-blue robot mascot
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e354d,
      metalness: 0.45,
      roughness: 0.36,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x111a26,
      metalness: 0.35,
      roughness: 0.42,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x05070b,
      metalness: 0.25,
      roughness: 0.1,
    });
    const faceMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const root = new THREE.Group();
    scene.add(root);

    // Head group (tracks pointer gently)
    const head = new THREE.Group();
    head.position.set(0, 0.46, 0);
    root.add(head);

    const headShell = new THREE.Mesh(new RoundedBoxGeometry(1.52, 1.06, 0.96, 6, 0.34), bodyMat);
    head.add(headShell);

    const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.82, 0.22, 5, 0.26), darkTrimMat);
    bezel.position.set(0, 0, 0.41);
    head.add(bezel);

    const visor = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.68, 0.12, 5, 0.22), visorMat);
    visor.position.set(0, 0, 0.49);
    head.add(visor);

    // Cute white semicircle eyes + straight line mouth (matches uploaded mascot)
    const leftEye = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 24, 0, Math.PI),
      faceMat
    );
    leftEye.position.set(-0.28, 0.02, 0.562);
    head.add(leftEye);

    const rightEye = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 24, 0, Math.PI),
      faceMat
    );
    rightEye.position.set(0.28, 0.02, 0.562);
    head.add(rightEye);

    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.042), faceMat);
    mouth.position.set(0, 0.02, 0.561);
    head.add(mouth);

    // Ear discs + side antenna fins
    const earGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24);
    const leftEar = new THREE.Mesh(earGeo, darkTrimMat);
    leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-0.78, 0.02, -0.02);
    head.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, darkTrimMat);
    rightEar.rotation.z = Math.PI / 2;
    rightEar.position.set(0.78, 0.02, -0.02);
    head.add(rightEar);

    const finGeo = new RoundedBoxGeometry(0.1, 0.56, 0.18, 3, 0.05);
    const rightFin = new THREE.Mesh(finGeo, bodyMat);
    rightFin.position.set(0.84, 0.22, -0.02);
    rightFin.rotation.z = -0.28;
    head.add(rightFin);

    const leftFin = new THREE.Mesh(finGeo, bodyMat);
    leftFin.position.set(-0.84, 0.22, -0.02);
    leftFin.rotation.z = 0.28;
    head.add(leftFin);

    // Torso
    const torso = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.78, 0.72, 5, 0.28), bodyMat);
    torso.position.set(0, -0.44, 0);
    root.add(torso);

    // Subtle chest seam line
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.62, 0.04), darkTrimMat);
    seam.position.set(0, -0.44, 0.35);
    root.add(seam);

    // Stubby arms
    const armGeo = new THREE.CapsuleGeometry(0.16, 0.28, 6, 12);
    const leftArm = new THREE.Mesh(armGeo, bodyMat);
    leftArm.position.set(-0.56, -0.44, 0.02);
    leftArm.rotation.z = 0.42;
    root.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, bodyMat);
    rightArm.position.set(0.56, -0.44, 0.02);
    rightArm.rotation.z = -0.42;
    root.add(rightArm);

    // Legs
    const legGeo = new THREE.CapsuleGeometry(0.18, 0.18, 6, 12);
    const leftLeg = new THREE.Mesh(legGeo, bodyMat);
    leftLeg.position.set(-0.24, -0.92, 0);
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, bodyMat);
    rightLeg.position.set(0.24, -0.92, 0);
    root.add(rightLeg);

    // Subtle mouse tracking across the page
    const target = { x: 0.18, y: -0.06 };
    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      target.x = Math.max(-0.42, Math.min(0.42, nx * 0.42));
      target.y = Math.max(-0.22, Math.min(0.26, ny * 0.22));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const startTime = performance.now();
    const animate = () => {
      if (disposed) return;
      const t = (performance.now() - startTime) * 0.001;
      const isThinking = thinkingRef.current;

      const bobSpeed = isThinking ? 6.2 : 2.1;
      const bobAmp = isThinking ? 0.09 : 0.045;
      root.position.y = Math.sin(t * bobSpeed) * bobAmp + 0.08;
      root.rotation.y += (target.x * 0.45 - root.rotation.y) * 0.06;

      head.rotation.y += (target.x * 0.65 - head.rotation.y) * 0.09;
      head.rotation.x += (target.y * 0.45 - head.rotation.x) * 0.09;
      head.rotation.z = isThinking ? Math.sin(t * 5) * 0.08 : -0.06 + Math.sin(t * 1.4) * 0.03;

      // Subtle blink every ~4 seconds when idle
      const blink = !isThinking && Math.sin(t * 1.55) > 0.985 ? 0.15 : 1;
      leftEye.scale.y = blink;
      rightEye.scale.y = blink;

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    frameId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [size]);

  if (webglFailed) {
    return (
      <img
        src="/krik-bot.png"
        alt="Krik Bot assistant"
        width={size}
        height={size}
        className={`object-contain ${className}`}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
