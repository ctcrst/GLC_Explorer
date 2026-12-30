import references from './sources.json' with { type: 'json' };
export { references };

// Lengths in mm; power in kW at rpm; torque in N·m across the stated rpm band.
export const vehicle = {
  dimensions: [4661, 1898, 1664], wheelbase: 2873, track: [1617, 1613],
  tyre: [255, 45, 20], engine: 'M274.920', displacement: 1991,
  power: [180, 5500], torque: [370, 1300, 4000], bore: 83, stroke: 92,
  firing: [1, 3, 4, 2], split: [45, 55],
};

// Autohome 32236 and 32237 only. A dash in the catalogue is not proof of absence on a particular vehicle.
export const trims=[
  {id:'runflat',name:'缺气保用轮胎',sport:'标配',luxury:'标配'},
  {id:'lift-motor',name:'电动后备厢',sport:'标配',luxury:'标配'},
  {id:'kick',name:'感应后备厢',sport:'选装',luxury:'标配'},
  {id:'dsr',name:'陡坡缓降',sport:'未列装',luxury:'标配'},
];
