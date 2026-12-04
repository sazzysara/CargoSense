export const DEMO_USERS = {
  'admin@cargosense.io': {
    id: 'u1',
    name: 'Arun Krishnamurthy',
    email: 'admin@cargosense.io',
    role: 'admin',
    avatar: 'AK',
  },
  'fleet@cargosense.io': {
    id: 'u2',
    name: 'Meera Nair',
    email: 'fleet@cargosense.io',
    role: 'fleet_manager',
    avatar: 'MN',
  },
  'driver@cargosense.io': {
    id: 'u3',
    name: 'Rajesh Kumar',
    email: 'driver@cargosense.io',
    role: 'driver',
    avatar: 'RK',
    vehicle: 'TN-01-AB-1234',
  },
  'warehouse@cargosense.io': {
    id: 'u4',
    name: 'Priya Devi',
    email: 'warehouse@cargosense.io',
    role: 'warehouse_operator',
    avatar: 'PD',
  },
  'supervisor@cargosense.io': {
    id: 'u5',
    name: 'Venkat Rao',
    email: 'supervisor@cargosense.io',
    role: 'transport_supervisor',
    avatar: 'VR',
  },
};

export const ROUTES = {
  'TN-01-AB-1234': [
    [13.0827, 80.2707], [13.1, 80.28], [13.12, 80.27], [13.15, 80.29],
    [13.18, 80.31], [13.2, 80.33], [13.22, 80.35], [13.25, 80.37],
    [13.28, 80.39], [13.3, 80.4], [13.32, 80.38], [13.35, 80.36],
  ],
  'TN-02-CD-5678': [
    [12.9716, 80.2209], [12.98, 80.23], [12.99, 80.25], [13.0, 80.27],
    [13.01, 80.29], [13.02, 80.31], [13.03, 80.28], [13.04, 80.26],
    [13.05, 80.24], [13.06, 80.22], [13.07, 80.2], [13.08, 80.18],
  ],
  'KA-03-EF-9012': [
    [12.9716, 77.5946], [12.98, 77.61], [12.99, 77.63], [13.0, 77.65],
    [13.01, 77.67], [13.02, 77.69], [13.03, 77.66], [13.04, 77.63],
    [13.05, 77.6], [13.06, 77.57], [13.07, 77.54], [13.08, 77.51],
  ],
};

export const INITIAL_PALLETS = [
  {
    id: '1',
    description: 'Electronics - Batch A',
    weight: 2400,
    destination: 'Bangalore',
    barcode: 'CS-AB1234',
    position: 'fl',
    status: 'loaded',
  },
  {
    id: '2',
    description: 'FMCG Goods - Cartons',
    weight: 1800,
    destination: 'Chennai',
    barcode: 'CS-CD5678',
    position: 'fr',
    status: 'loaded',
  },
  {
    id: '3',
    description: 'Auto Parts - Heavy',
    weight: 3200,
    destination: 'Pune',
    barcode: 'CS-EF9012',
    position: 'rl',
    status: 'loaded',
  },
];

export const INITIAL_TRIPS = [
  { id: 'T-2847', vehicle: 'TN-01-AB-1234', vId: 'v1', driver: 'Rajesh Kumar', origin: 'Chennai', dest: 'Bangalore', eta: '4h 20m', status: 'active', progress: 65 },
  { id: 'T-2848', vehicle: 'TN-02-CD-5678', vId: 'v2', driver: 'Suresh Patel', origin: 'Chennai', dest: 'Hyderabad', eta: '6h 10m', status: 'active', progress: 32 },
  { id: 'T-2846', vehicle: 'AP-05-IJ-7890', vId: 'v5', driver: 'Ramesh Babu', origin: 'Hyderabad', dest: 'Vijayawada', eta: '1h 45m', status: 'active', progress: 80 },
  { id: 'T-2845', vehicle: 'KA-03-EF-9012', vId: 'v3', driver: 'Anand Singh', origin: 'Bangalore', dest: 'Pune', eta: '—', status: 'idle', progress: 0 },
];

export const MAINTENANCE_SCHEDULE = [
  { vehicle: 'TN-01-AB-1234', type: 'Oil Change', date: '2025-12-15', cost: 3500, status: 'scheduled', technician: 'Service Center Chennai' },
  { vehicle: 'TN-02-CD-5678', type: 'Tyre Rotation', date: '2025-12-20', cost: 1200, status: 'due', technician: 'Mobile Unit' },
  { vehicle: 'MH-04-GH-3456', type: 'Engine Overhaul', date: '2025-12-10', cost: 45000, status: 'in-progress', technician: 'Volvo Service' },
  { vehicle: 'AP-05-IJ-7890', type: 'Brake Inspection', date: '2025-12-28', cost: 2000, status: 'scheduled', technician: 'RTA Authorized' },
];
