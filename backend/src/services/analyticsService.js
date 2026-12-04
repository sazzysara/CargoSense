import { MAINTENANCE_SCHEDULE } from '../data/seedData.js';

const ALERT_DISTRIBUTION = [
  { name: 'Overload', value: 28, color: '#ef4444' },
  { name: 'High Speed', value: 22, color: '#f59e0b' },
  { name: 'Rollover Risk', value: 18, color: '#0284c7' },
  { name: 'Cargo Shift', value: 15, color: '#3b82f6' },
  { name: 'Engine Fault', value: 10, color: '#22c55e' },
  { name: 'Battery', value: 7, color: '#06b6d4' },
];

let userSettings = {
  notifications: {
    critical: true,
    warnings: true,
    maintenance: true,
    gps: false,
    email: true,
    sms: false,
  },
  units: {
    weight: 'kg',
    speed: 'kmh',
    temp: 'celsius',
    distance: 'km',
  },
  language: {
    ui: 'English',
    voice: 'English',
  },
};

export function getAnalyticsData(period = 'Weekly') {
  const labels =
    period === 'Daily'
      ? ['00', '04', '08', '12', '16', '20', '24']
      : period === 'Weekly'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const series = labels.map((label, idx) => ({
    label,
    risk: Math.round(24 + ((idx * 13) % 45)),
    load: Math.round(62 + ((idx * 9) % 28)),
    fuel: Math.round(58 + ((idx * 11) % 32)),
    trips: Math.round(4 + ((idx * 5) % 11)),
    downtime: (idx * 3) % 4,
    maintenance: (idx * 2) % 3,
  }));

  return {
    period,
    series,
    alertDistribution: ALERT_DISTRIBUTION,
  };
}

export function getMaintenanceSchedule() {
  return MAINTENANCE_SCHEDULE;
}

export function buildReportCsv(type, vehicles) {
  if (type === 'trip') {
    const rows = [
      'Trip ID,Vehicle,Driver,Origin,Destination,Distance (km),Duration,Avg Speed,Fuel Used,Risk Events,Status',
    ];
    vehicles.forEach((vs, i) => {
      rows.push(
        `T-${2840 + i},${vs.vehicle.plateNumber},${vs.vehicle.driver},Chennai,Bangalore,${(
          150 +
          i * 38
        ).toFixed(0)},${3 + (i % 4)}h ${(i * 17) % 60}m,${(54 + i * 5).toFixed(0)} km/h,${(
          42 +
          i * 6.5
        ).toFixed(1)} L,${i % 4},Completed`
      );
    });
    return rows.join('\n');
  }

  if (type === 'risk') {
    const rows = [
      'Vehicle,Driver,Avg Risk,Max Risk,Rollover Events,Overload Events,Speed Violations,Risk Level',
    ];
    vehicles.forEach((vs) => {
      rows.push(
        `${vs.vehicle.plateNumber},${vs.vehicle.driver},${vs.risk.overall}%,${Math.min(
          vs.risk.overall + 20,
          100
        )}%,${Math.floor(vs.risk.rollover / 25)},${Math.floor(
          vs.risk.overload / 30
        )},${Math.floor(vs.risk.speedCompliance / 20)},${vs.risk.level.toUpperCase()}`
      );
    });
    return rows.join('\n');
  }

  const rows = [
    'Vehicle,Driver,Engine Temp,Battery,Fuel,RPM,DTC Codes,Next Service,Status',
  ];
  vehicles.forEach((vs) => {
    rows.push(
      `${vs.vehicle.plateNumber},${vs.vehicle.driver},${vs.obd.engineTemp.toFixed(
        1
      )}°C,${vs.obd.batteryVoltage.toFixed(2)}V,${Math.round(vs.vehicle.fuel)}%,${Math.round(
        vs.obd.rpm
      )} rpm,${vs.obd.dtcCodes.join(';') || 'None'},30 days,${vs.vehicle.status}`
    );
  });
  return rows.join('\n');
}

export function getSettings() {
  return userSettings;
}

export function updateSettings(patch) {
  userSettings = {
    ...userSettings,
    ...patch,
    notifications: { ...userSettings.notifications, ...(patch.notifications || {}) },
    units: { ...userSettings.units, ...(patch.units || {}) },
    language: { ...userSettings.language, ...(patch.language || {}) },
  };
  return userSettings;
}
