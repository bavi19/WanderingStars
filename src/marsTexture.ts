import * as THREE from "three";

export function createMarsTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size / 2;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return new THREE.Texture();
  }

  const gradient = ctx.createLinearGradient(0, 0, size, canvas.height);
  gradient.addColorStop(0, "#8d3d24");
  gradient.addColorStop(0.25, "#c26938");
  gradient.addColorStop(0.55, "#7e341f");
  gradient.addColorStop(0.8, "#d18a54");
  gradient.addColorStop(1, "#5d241b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, canvas.height);

  for (let i = 0; i < 5200; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * canvas.height;
    const radius = Math.random() * 2.8;
    const alpha = Math.random() * 0.25;
    ctx.beginPath();
    ctx.fillStyle = Math.random() > 0.5
      ? `rgba(255, 205, 150, ${alpha})`
      : `rgba(45, 16, 12, ${alpha})`;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 42; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * canvas.height;
    const width = 28 + Math.random() * 150;
    const height = 6 + Math.random() * 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((Math.random() - 0.5) * 0.55);
    ctx.fillStyle = `rgba(40, 13, 9, ${0.08 + Math.random() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, width, height, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(246, 210, 178, 0.34)";
  ctx.beginPath();
  ctx.ellipse(size * 0.23, canvas.height * 0.16, 78, 18, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(246, 210, 178, 0.28)";
  ctx.beginPath();
  ctx.ellipse(size * 0.72, canvas.height * 0.84, 88, 19, 0.2, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
