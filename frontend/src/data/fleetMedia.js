export const FLEET_MEDIA = {
  v1: {
    image: '/images/truck-v1.jpg',
    caption: 'Tata Prima Prime Mover (Tamil Nadu)',
    specBadge: '49T · TATA PRIMA TN',
    axles: '6 Axles · Air Suspension',
    maxCapacity: '30.0 t',
  },
  v2: {
    image: '/images/truck-v2.jpg',
    caption: 'Ashok Leyland Chennai Heavy Lorry',
    specBadge: '35T · ASHOK LEYLAND',
    axles: '4 Axles · Twin Steer',
    maxCapacity: '28.0 t',
  },
  v3: {
    image: '/images/truck-v3.jpg',
    caption: 'BharatBenz Oragadam Multi-Axle Lorry',
    specBadge: '37T · BHARATBENZ',
    axles: '5 Axles · Rigid Chassis',
    maxCapacity: '26.0 t',
  },
  v4: {
    image: '/images/truck-v4.jpg',
    caption: 'Indian National Permit Goods Lorry',
    specBadge: '40T · GOODS CARRIER',
    axles: '4 Axles · Heavy Hauler',
    maxCapacity: '35.0 t',
  },
  v5: {
    image: '/images/truck-v5.jpg',
    caption: 'Tata Signa / Prima Corridor Lorry',
    specBadge: '48T · NH CORRIDOR',
    axles: '5 Axles · Tandem Drive',
    maxCapacity: '32.0 t',
  },
};

export const SCENE_MEDIA = {
  bgDark: '/images/lorry-bg-dark.jpg',
  bgLight: '/images/lorry-bg-light.jpg',
  dashcam: '/images/dashcam-highway.jpg',
  warehouse: '/images/warehouse-bay.jpg',
  driverCabin: '/images/driver-cabin.jpg',
};

export function getVehicleMedia(vehicleId) {
  return FLEET_MEDIA[vehicleId] || FLEET_MEDIA.v1;
}
