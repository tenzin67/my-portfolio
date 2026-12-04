// Four Seasons Glass Configuration — adapted from Waterline WebGL 2 engine
export const config = {
  title: 'Tenzin Palgyal',
  subtitle: 'Full Stack Developer & Systems Engineer · Department of Home (CTA)',
  scene: {
    image: './assets/himalayan-lake.jpg',
    anchor: 0.47,
    waterStart: 0.48,
  },
  initial: 'summer', // summer (rain), winter (frost), spring (mist), autumn (dust)
  enabled: ['spring', 'summer', 'autumn', 'winter'],
  motion: true,
  quality: {
    desktop: { pixelRatio: 1.4, maxPixels: 2_100_000, fieldScale: 0.85, maxField: 1440, drops: 1280 },
    mobile: { pixelRatio: 1.25, maxPixels: 830_000, fieldScale: 0.88, maxField: 850, drops: 520 },
    mobileWidth: 640,
  },
  transition: { seconds: 1.7, meltSeconds: 2.45, washSeconds: 3.25 },
  rain: { density: 0.87, speed: 1, refraction: 1, wipeRadius: 0.066, recoverySeconds: 6.2 },
  frost: { density: 0.96, thawSeconds: 1.28, recoverySeconds: 28 },
  mist: { density: 0.91, recoverySeconds: 18 },
  dust: { density: 0.85 },
};

export const seasons = {
  spring: {
    label: 'Spring',
    surface: 'mist',
    hint: 'Morning mountain mist · Drag to wipe clear paths',
    accent: '#4ADE80',
  },
  summer: {
    label: 'Summer',
    surface: 'rain',
    hint: 'Monsoon rain · Drag to wipe drops aside',
    accent: '#38BDF8',
  },
  autumn: {
    label: 'Autumn',
    surface: 'dust',
    hint: 'Dry autumn haze · Trails stay until reset',
    accent: '#D4AF37',
  },
  winter: {
    label: 'Winter',
    surface: 'frost',
    hint: 'Alpine frost · Press and hold to thaw',
    accent: '#9568F9',
  },
};
