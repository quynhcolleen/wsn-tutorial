const electronics = 5e-8;
const freeSpace = 1e-11;
const multipath = 1.3e-15;
export const crossover = Math.sqrt(freeSpace / multipath);
export const receiveEnergy = (bits) => bits * electronics * 1e6;
export function transmitEnergy(bits, meters) {
  const amplifier = meters < crossover ? freeSpace * meters ** 2 : multipath * meters ** 4;
  return bits * (electronics + amplifier) * 1e6;
}

export const gardenRange = 25;
export const gardenHop = (meters) => meters <= gardenRange;

const batteryTransfers = [
  { from: 'A', to: 'R', reading: 28, action: 'Gửi 28 °C tới máy giữa' },
  { from: 'R', to: 'H', reading: 28, action: 'Chuyển 28 °C về nhà' },
  { from: 'B', to: 'R', reading: 26, action: 'Gửi 26 °C tới máy giữa' },
  { from: 'R', to: 'H', reading: 26, action: 'Chuyển 26 °C về nhà' }
];
/** @typedef {{charge: Record<string, number>, house: number | null, transfer: typeof batteryTransfers[number] | null}} BatteryFrame */
/** @type {BatteryFrame[]} */
export const batterySteps = [{ charge: { A: 4, B: 4, R: 4 }, house: null, transfer: null }];
for (const transfer of batteryTransfers) {
  const previous = batterySteps[batterySteps.length - 1];
  const charge = { ...previous.charge };
  charge[transfer.from] -= 1;
  if (transfer.to !== 'H') charge[transfer.to] -= 1;
  batterySteps.push({ charge, house: transfer.to === 'H' ? transfer.reading : previous.house, transfer });
}

export const routeNodes = { A: [0, 0], B: [20, -7], C: [8, 18], D: [29, 19], H: [42, 0] };
export const paths = [['A', 'B', 'H'], ['A', 'C', 'D', 'H']];
const initialCharge = { A: 1000, B: 240, C: 900, D: 950 };
export const distanceBetween = (a, b) => Math.hypot(routeNodes[a][0] - routeNodes[b][0], routeNodes[a][1] - routeNodes[b][1]);
export function pathCost(path) {
  return path.slice(1).reduce((sum, node, index) =>
    sum + transmitEnergy(4000, distanceBetween(path[index], node)) + receiveEnergy(4000), 0);
}
export function gearScore(node, alpha) {
  return alpha * distanceBetween(node, 'H') / distanceBetween('A', 'H')
    + (1 - alpha) * (1 - initialCharge[node] / 1000);
}

/** @typedef {{from: string, to: string, charge: Record<string, number>}} RouteHop */
/** @typedef {{hops: RouteHop[], deaths: string[], holder: string, delivered: boolean, traveled: string[]}} RouteResult */
/** @typedef {{charge: Record<string, number>, cached: string[] | null, log: RouteResult[]}} RouteState */
/** @returns {RouteState} */
export const createRoute = () => ({ charge: { ...initialCharge }, cached: null, log: [] });
/** @param {RouteState} state @param {string[]} path */
export const usable = (state, path) => path.slice(0, -1).every(node => state.charge[node] > 0);
/** @param {RouteState} state @param {string} strategy @param {number} alpha */
export function choosePath(state, strategy, alpha) {
  const available = paths.filter(path => usable(state, path));
  if (available.length < 2) return available[0];
  if (strategy === 'gear') return gearScore('B', alpha) <= gearScore('C', alpha) ? paths[0] : paths[1];
  if (strategy === 'mte') return pathCost(paths[0]) <= pathCost(paths[1]) ? paths[0] : paths[1];
  if (strategy === 'aodv' && state.cached && usable(state, state.cached)) return state.cached;
  return available[0];
}

/** @param {RouteState} state @param {string[] | undefined} path @param {string} strategy @returns {RouteState} */
export function sendRoute(state, path, strategy) {
  if (!path || state.log.length >= 2 || !usable(state, path)) return state;
  const charge = { ...state.charge };
  const deaths = [];
  const hops = [];
  const traveled = [path[0]];
  function spend(node, amount) {
    if (node === 'H') return;
    charge[node] = Math.max(0, charge[node] - amount);
    if (!charge[node] && !deaths.includes(node)) deaths.push(node);
  }
  for (let index = 1; index < path.length; index++) {
    const from = path[index - 1];
    const to = path[index];
    spend(from, transmitEnergy(4000, distanceBetween(from, to)));
    spend(to, receiveEnergy(4000));
    traveled.push(to);
    hops.push({ from, to, charge: { ...charge } });
    if (charge[to] === 0) break;
  }
  const holder = traveled[traveled.length - 1];
  return {
    charge,
    cached: strategy === 'aodv' ? path : state.cached,
    log: [...state.log, { traveled, holder, delivered: holder === 'H', deaths, hops }]
  };
}

/** @param {string} situation */
export function clockEvents(situation) {
  const ttl = situation === 'ttl' ? 1 : 2;
  const send = Math.round(transmitEnergy(4000, 20));
  const receive = Math.round(receiveEnergy(4000));
  const firstHop = send + receive;
  const arrived = { time: 24, ttl: ttl - 1, energy: firstHop, holder: 'B' };
  const events = [
    { time: 0, ttl, energy: 0, holder: 'A', description: 'Gói vừa được tạo tại A. A đăng ký dùng radio và xếp hàng.', title: 'Tạo gói' },
    { time: 8, ttl, energy: 0, holder: 'A', description: 'A đã chờ 8 ms. Radio rảnh, A bắt đầu phát.', title: 'A bắt đầu phát' },
    { ...arrived, description: `B nhận xong sau 16 ms truyền. A chi ${send} µJ để phát, B chi ${receive} µJ để thu.`, title: 'B nhận gói' }
  ];
  if (situation === 'dead') return [...events, { ...arrived, description: 'B vừa dùng 200 µJ cuối để nhận gói. Nhà chưa nhận được số đo.', title: 'B cạn pin ở thời điểm 24 ms' }];
  if (situation === 'ttl') return [...events, { ...arrived, description: 'B đã nhận gói, nhưng hết số chặng được phép. B hủy gói trước khi phát về nhà.', title: 'Hết số chặng cho phép' }];
  return [...events,
    { ...arrived, description: 'Radio của B đang rảnh. B bắt đầu phát ngay ở cùng mốc 24 ms.', title: 'B bắt đầu phát' },
    { time: 40, ttl: ttl - 2, energy: firstHop + send, holder: 'H', description: `B chi thêm ${send} µJ để phát. Có 8 ms chờ và hai lần phát, mỗi lần 16 ms. Nhà dùng điện lưới.`, title: 'Gói đến nhà sau 40 ms' }
  ];
}

export const topologyNodes = { A: 0, B: 15, C: 35, H: 55 };
export const edges = ['AB', 'AC', 'AH', 'BC', 'BH', 'CH'].map(id => {
  const [from, to] = id;
  return { id, from, to, distance: Math.abs(topologyNodes[from] - topologyNodes[to]) };
});
export const validEdges = edges.filter(edge => edge.distance <= 20).map(edge => edge.id);
export const format = (number, digits = 2) => number.toLocaleString('vi-VN', { maximumFractionDigits: digits });
