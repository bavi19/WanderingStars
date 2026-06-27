import * as THREE from "three";

export const MARS_RADIUS = 2;
export const ALTITUDE_SCALE = 0.00115;

export function missionRadius(altitudeKm: number) {
  return MARS_RADIUS + Math.max(altitudeKm, 12) * ALTITUDE_SCALE;
}

export function latLonToVector3(lat: number, lon: number, radius = MARS_RADIUS) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);

  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}
