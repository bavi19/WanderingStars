export type MissionType = "rover" | "orbiter";

export type Mission = {
  name: string;
  type: MissionType;
  agency: string;
  status: string;
  locationName: string;
  summary: string;
  lat: number;
  lon: number;
  altitudeKm: number;
};

export const missions: Mission[] = [
  {
    name: "Perseverance",
    type: "rover",
    agency: "NASA / JPL",
    status: "Active",
    locationName: "Jezero Crater",
    summary:
      "Roving Jezero Crater to study ancient habitable environments, cache rock samples, and investigate signs of past microbial life.",
    lat: 18.4447,
    lon: 77.4508,
    altitudeKm: 0,
  },
  {
    name: "Curiosity",
    type: "rover",
    agency: "NASA / JPL",
    status: "Active",
    locationName: "Gale Crater / Mount Sharp",
    summary:
      "Exploring sedimentary layers on Mount Sharp to reconstruct how Mars shifted from wetter conditions to the cold desert seen today.",
    lat: -4.5895,
    lon: 137.4417,
    altitudeKm: 0,
  },
  {
    name: "Mars Reconnaissance Orbiter",
    type: "orbiter",
    agency: "NASA / JPL",
    status: "Active",
    locationName: "Low Mars orbit",
    summary:
      "High-resolution imaging, climate monitoring, subsurface radar science, and relay support for surface missions.",
    lat: 0,
    lon: -48,
    altitudeKm: 300,
  },
  {
    name: "Mars Odyssey",
    type: "orbiter",
    agency: "NASA / JPL",
    status: "Active",
    locationName: "Polar mapping orbit",
    summary:
      "Long-running mapper and communications relay studying minerals, radiation, and thermal patterns across Mars.",
    lat: 0,
    lon: 16,
    altitudeKm: 400,
  },
  {
    name: "Mars Express",
    type: "orbiter",
    agency: "ESA",
    status: "Active",
    locationName: "Elliptical Mars orbit",
    summary:
      "ESA orbiter mapping the surface and atmosphere while probing subsurface structure with radar observations.",
    lat: 0,
    lon: 82,
    altitudeKm: 330,
  },
  {
    name: "ExoMars Trace Gas Orbiter",
    type: "orbiter",
    agency: "ESA",
    status: "Active",
    locationName: "Circular science orbit",
    summary:
      "Atmospheric observatory focused on trace gases, water vapor, surface imaging, and relay operations.",
    lat: 0,
    lon: 146,
    altitudeKm: 400,
  },
  {
    name: "Tianwen-1 Orbiter",
    type: "orbiter",
    agency: "CNSA",
    status: "Active",
    locationName: "Mars science orbit",
    summary:
      "China's Mars orbiter studying global morphology, geology, soil, ionosphere, atmosphere, and space environment.",
    lat: 0,
    lon: -118,
    altitudeKm: 265,
  },
];
