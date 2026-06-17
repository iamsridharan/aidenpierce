/**
 * AIDENPIERCE — Hero 3D Data Network Scene
 * Holographic particle globe with connecting nodes
 */
(function () {
  'use strict';

  const canvas = document.getElementById('heroCanvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let scene, camera, renderer, particles, lines, nodeGroup;
  let mouseX = 0, mouseY = 0;
  let targetRotX = 0, targetRotY = 0;
  let pulseIntensity = 0;
  let animationId = null;
  let isVisible = true;

  const ORANGE = 0xff7a1c;
  const NODE_COUNT = prefersReducedMotion ? 40 : 120;
  const RADIUS = 3.5;

  function init() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 10;

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    createParticleGlobe();
    createConnectionLines();

    window.addEventListener('resize', onResize);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        pulseIntensity = 1;
      });
      searchInput.addEventListener('focus', () => {
        pulseIntensity = 0.6;
      });
    }

    animate();
  }

  function createParticleGlobe() {
    nodeGroup = new THREE.Group();
    const positions = [];
    const colors = [];

    for (let i = 0; i < NODE_COUNT; i++) {
      const phi = Math.acos(-1 + (2 * i) / NODE_COUNT);
      const theta = Math.sqrt(NODE_COUNT * Math.PI) * phi;

      const x = RADIUS * Math.cos(theta) * Math.sin(phi);
      const y = RADIUS * Math.sin(theta) * Math.sin(phi);
      const z = RADIUS * Math.cos(phi);

      positions.push(x, y, z);

      const isAccent = i % 7 === 0;
      const color = new THREE.Color(isAccent ? ORANGE : 0x3a3a4a);
      colors.push(color.r, color.g, color.b);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: prefersReducedMotion ? 0.06 : 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
    });

    particles = new THREE.Points(geometry, material);
    nodeGroup.add(particles);
    scene.add(nodeGroup);
  }

  function createConnectionLines() {
    const linePositions = [];
    const pos = particles.geometry.attributes.position.array;
    const connectionCount = prefersReducedMotion ? 30 : 80;

    for (let i = 0; i < connectionCount; i++) {
      const a = Math.floor(Math.random() * NODE_COUNT);
      let b = Math.floor(Math.random() * NODE_COUNT);
      while (b === a) b = Math.floor(Math.random() * NODE_COUNT);

      const dist = Math.sqrt(
        Math.pow(pos[a * 3] - pos[b * 3], 2) +
        Math.pow(pos[a * 3 + 1] - pos[b * 3 + 1], 2) +
        Math.pow(pos[a * 3 + 2] - pos[b * 3 + 2], 2)
      );

      if (dist < 2.5) {
        linePositions.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
        linePositions.push(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
      }
    }

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));

    const lineMaterial = new THREE.LineBasicMaterial({
      color: ORANGE,
      transparent: true,
      opacity: 0.12,
    });

    lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    nodeGroup.add(lines);
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function onMouseMove(e) {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }

  function onVisibilityChange() {
    isVisible = !document.hidden;
    if (isVisible && !animationId) animate();
  }

  function animate() {
    if (!isVisible) {
      animationId = null;
      return;
    }

    animationId = requestAnimationFrame(animate);

    if (!prefersReducedMotion) {
      targetRotY += (mouseX * 0.3 - targetRotY) * 0.02;
      targetRotX += (mouseY * 0.2 - targetRotX) * 0.02;

      nodeGroup.rotation.y += 0.001 + targetRotY * 0.003;
      nodeGroup.rotation.x = targetRotX * 0.15;

      if (pulseIntensity > 0) {
        const scale = 1 + pulseIntensity * 0.05 * Math.sin(Date.now() * 0.008);
        nodeGroup.scale.setScalar(scale);
        lines.material.opacity = 0.12 + pulseIntensity * 0.15;
        pulseIntensity *= 0.98;
        if (pulseIntensity < 0.01) pulseIntensity = 0;
      }
    }

    renderer.render(scene, camera);
  }

  window.AidenPierce3D = {
    triggerSearchPulse() {
      pulseIntensity = 1.5;
    },
    setLoadingPulse(active) {
      pulseIntensity = active ? 0.8 : 0;
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();