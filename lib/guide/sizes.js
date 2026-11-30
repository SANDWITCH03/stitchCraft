// StitchCraft standard size chart for fitted blouses (body measurements, cm).
// The numbers follow common ready-to-wear blouse grading: 5 cm between sizes at
// the bust and under-bust, 1 cm at the shoulder. Ease is added by the draft,
// so these are measurements of the body, not of the finished garment.

export const SIZES = [
  { key: 'XS', frontWaistLength: 40, backWaistLength: 38, waistToFloor: 101, hip: 88, waistToKnee: 56, shortsLength: 38, crotchDepth: 25, thigh: 52, label: 'XS (32)', bust: 81.5, underBust: 68.5, waist: 66, shoulder: 34, armhole: 38, bicep: 26, sleeveLength: 24, sleeveHem: 25, blouseLength: 36, apexLength: 22, apexToApex: 17, frontNeckDepth: 15 },
  { key: 'S', frontWaistLength: 41, backWaistLength: 39, waistToFloor: 102, hip: 93, waistToKnee: 57, shortsLength: 39, crotchDepth: 26, thigh: 55, label: 'S (34)', bust: 86.5, underBust: 73.5, waist: 71, shoulder: 35, armhole: 40, bicep: 28, sleeveLength: 24.5, sleeveHem: 26.5, blouseLength: 37, apexLength: 23, apexToApex: 18, frontNeckDepth: 15.5 },
  { key: 'M', frontWaistLength: 42, backWaistLength: 40, waistToFloor: 103, hip: 98, waistToKnee: 58, shortsLength: 40, crotchDepth: 27, thigh: 58, label: 'M (36)', bust: 91.5, underBust: 78.5, waist: 76, shoulder: 36, armhole: 42, bicep: 30, sleeveLength: 25, sleeveHem: 28, blouseLength: 38, apexLength: 24, apexToApex: 19, frontNeckDepth: 16 },
  { key: 'L', frontWaistLength: 43, backWaistLength: 41, waistToFloor: 104, hip: 103, waistToKnee: 59, shortsLength: 41, crotchDepth: 28, thigh: 61, label: 'L (38)', bust: 96.5, underBust: 83.5, waist: 81, shoulder: 37, armhole: 44, bicep: 32, sleeveLength: 25.5, sleeveHem: 29.5, blouseLength: 39, apexLength: 25, apexToApex: 20, frontNeckDepth: 16.5 },
  { key: 'XL', frontWaistLength: 44, backWaistLength: 42, waistToFloor: 105, hip: 108, waistToKnee: 60, shortsLength: 42, crotchDepth: 29, thigh: 64, label: 'XL (40)', bust: 101.5, underBust: 88.5, waist: 86, shoulder: 38, armhole: 46, bicep: 34, sleeveLength: 26, sleeveHem: 31, blouseLength: 40, apexLength: 26, apexToApex: 21, frontNeckDepth: 17 },
  { key: 'XXL', frontWaistLength: 45, backWaistLength: 43, waistToFloor: 106, hip: 113, waistToKnee: 61, shortsLength: 43, crotchDepth: 30, thigh: 67, label: 'XXL (42)', bust: 106.5, underBust: 93.5, waist: 91, shoulder: 39, armhole: 48, bicep: 36, sleeveLength: 26.5, sleeveHem: 32.5, blouseLength: 41, apexLength: 27, apexToApex: 22, frontNeckDepth: 17.5 },
];

export const MEASURES = [
  ['bust', 'Bust', 'Around the fullest part of the bust, tape level all the way round.'],
  ['underBust', 'Under-bust', 'Around the ribcage just below the bust, where the band sits.'],
  ['waist', 'Waist', 'Around the narrowest part of the waist (used for the waist ties).'],
  ['shoulder', 'Shoulder width', 'Across the back, from one shoulder tip to the other.'],
  ['armhole', 'Armhole round', 'Around the arm where it joins the body, over the shoulder tip.'],
  ['bicep', 'Upper arm', 'Around the fullest part of the upper arm.'],
  ['sleeveLength', 'Sleeve length', 'From the shoulder tip down the arm to where the sleeve ends.'],
  ['sleeveHem', 'Sleeve hem round', 'Around the arm at the sleeve length.'],
  ['blouseLength', 'Blouse length', 'From the top of the shoulder, over the bust, to the bottom of the band at the side.'],
  ['apexLength', 'Shoulder to bust point', 'From the top of the shoulder near the neck to the bust point.'],
  ['apexToApex', 'Bust point to bust point', 'Straight across between the two bust points.'],
  ['frontNeckDepth', 'Front neck depth', 'From the shoulder line straight down to where the V of the neckline should sit.'],
  ['frontWaistLength', 'Front waist length', 'From the top of the shoulder near the neck, over the bust point, down to the waist.'],
  ['backWaistLength', 'Back waist length', 'From the bone at the back of the neck straight down the spine to the waist.'],
  ['waistToFloor', 'Waist to floor', 'Down the side from the waist to the floor, standing barefoot.'],
  ['hip', 'Hip', 'Around the fullest part of the hips and bottom, feet together.'],
  ['waistToKnee', 'Waist to knee', 'Down the side from the waist to the middle of the knee.'],
  ['shortsLength', 'Shorts length', 'Down the side from the waist to where the shorts should end.'],
  ['crotchDepth', 'Crotch depth', 'Sit on a hard chair and measure down the side from the waist to the seat.'],
  ['thigh', 'Thigh', 'Around the fullest part of one thigh.'],
];
export const BLOUSE_MEASURES = ['bust', 'underBust', 'waist', 'shoulder', 'armhole', 'bicep', 'sleeveLength', 'sleeveHem', 'blouseLength', 'apexLength', 'apexToApex', 'frontNeckDepth'];

export const DEFAULT_SIZE = 'M';
export const sizeByKey = (k) => SIZES.find((s) => s.key === k) || SIZES.find((s) => s.key === DEFAULT_SIZE);

export const toIn = (cm) => {
  const q = Math.round((cm / 2.54) * 4) / 4;
  const whole = Math.floor(q), frac = q - whole;
  const f = frac === 0.25 ? '¼' : frac === 0.5 ? '½' : frac === 0.75 ? '¾' : '';
  return (whole || !f ? whole : '') + f + ' in';
};
export const cm = (v) => (Math.round(v * 10) / 10).toString() + ' cm';
export const both = (v) => `${cm(v)} (${toIn(v)})`;
