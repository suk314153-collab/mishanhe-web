const epoch = Date.UTC(1628, 1, 5);
const dayMs = 86400000;
const digits = '零一二三四五六七八九十';
const months = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

// 取相邻朔日的日差，来源和复核见 docs/council/CHONGZHEN_CAMPAIGN_TIMELINE.md。
// leapMonth 表示闰月接在该普通月后，0 表示无闰月。
const years: readonly { leapMonth: number; lengths: readonly number[] }[] = [
  { leapMonth: 0, lengths: [30, 29, 30, 29, 29, 30, 29, 29, 30, 30, 29, 30] }, // 1628
  { leapMonth: 4, lengths: [30, 30, 29, 30, 29, 29, 30, 29, 29, 30, 30, 29, 30] }, // 1629
  { leapMonth: 0, lengths: [30, 30, 29, 30, 29, 29, 30, 29, 29, 30, 29, 30] }, // 1630
  { leapMonth: 11, lengths: [30, 30, 29, 30, 29, 30, 29, 30, 29, 29, 30, 29, 30] }, // 1631
  { leapMonth: 0, lengths: [30, 29, 30, 30, 29, 30, 29, 30, 29, 30, 29, 29] }, // 1632
  { leapMonth: 0, lengths: [30, 29, 30, 30, 29, 30, 29, 30, 30, 29, 30, 29] }, // 1633
  { leapMonth: 8, lengths: [30, 29, 29, 30, 29, 30, 29, 30, 30, 30, 29, 30, 29] }, // 1634
  { leapMonth: 0, lengths: [30, 29, 29, 30, 29, 30, 29, 30, 30, 29, 30, 30] }, // 1635
  { leapMonth: 0, lengths: [29, 30, 29, 29, 30, 29, 29, 30, 30, 29, 30, 30] }, // 1636
  { leapMonth: 4, lengths: [30, 29, 30, 29, 29, 30, 29, 29, 30, 29, 30, 30, 30] }, // 1637
  { leapMonth: 0, lengths: [30, 29, 30, 29, 29, 30, 29, 29, 30, 29, 30, 30] }, // 1638
  { leapMonth: 0, lengths: [30, 29, 30, 29, 30, 29, 30, 29, 29, 30, 29, 30] }, // 1639
  { leapMonth: 1, lengths: [30, 29, 30, 30, 29, 30, 29, 30, 29, 29, 30, 29, 30] }, // 1640
  { leapMonth: 0, lengths: [29, 30, 30, 29, 30, 30, 29, 30, 29, 30, 29, 29] }, // 1641
  { leapMonth: 11, lengths: [30, 29, 30, 29, 30, 30, 29, 30, 30, 29, 30, 29, 30] }, // 1642
  { leapMonth: 0, lengths: [29, 29, 30, 29, 30, 29, 30, 30, 29, 30, 30, 29] }, // 1643
  { leapMonth: 0, lengths: [30, 29, 29, 30, 29, 29, 30, 30, 29, 30, 30, 30] }, // 1644
];
const fallbackYear = [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29];

export function toGregorianIso(day: number): string {
  if (!Number.isSafeInteger(day)) throw new RangeError('纪日须为整数');
  const iso = new Date(epoch + day * dayMs).toISOString().split('T')[0];
  if (iso.length !== 10) throw new RangeError('超出四位公历年范围');
  return iso;
}

export function fromGregorianIso(iso: string): number {
  const date = iso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError('公历须用 YYYY-MM-DD');
  const day = (Date.parse(date + 'T00:00:00Z') - epoch) / dayMs;
  if (!Number.isInteger(day) || toGregorianIso(day) !== date) throw new RangeError('无此公历日期');
  return day;
}

function lunarDate(day: number) {
  if (!Number.isSafeInteger(day) || day < 0) throw new RangeError('崇祯纪日须为非负整数');
  let remaining = day;
  let year = 1;
  for (const { lengths } of years) {
    const total = lengths.reduce((sum, n) => sum + n, 0);
    if (remaining < total) break;
    remaining -= total;
    year++;
  }
  if (year > years.length) {
    year += Math.floor(remaining / 354);
    remaining %= 354;
  }
  const row = years[year - 1];
  const lengths = row?.lengths ?? fallbackYear;
  let index = 0;
  while (remaining >= lengths[index]) remaining -= lengths[index++];
  const leapMonth = row?.leapMonth ?? 0;
  const isLeap = leapMonth > 0 && index === leapMonth;
  const month = months[leapMonth > 0 && index >= leapMonth ? index - 1 : index];
  const d = remaining + 1;
  const label = d <= 10 ? '初' + digits[d] : d < 20 ? '十' + digits[d - 10]
    : d === 20 ? '二十' : d < 30 ? '廿' + digits[d - 20] : '三十';
  return { year, short: (isLeap ? '闰' : '') + month + label, index, remaining, leapMonth, lengths };
}

export function startOfMingQuarter(day: number): number {
  const { index, remaining, leapMonth, lengths } = lunarDate(day);
  const month = leapMonth > 0 && index >= leapMonth ? index - 1 : index;
  const firstMonth = Math.floor(month / 3) * 3;
  const firstIndex = leapMonth > 0 && firstMonth >= leapMonth ? firstMonth + 1 : firstMonth;
  return day - remaining - lengths.slice(firstIndex, index).reduce((sum, days) => sum + days, 0);
}

export function formatMingShort(day: number): string {
  return lunarDate(day).short;
}

export function formatMingDate(day: number, withRiSuffix = true): string {
  const { year, short } = lunarDate(day);
  const reign = year === 1 ? '元' : year <= 10 ? digits[year] : year < 20 ? '十' + digits[year - 10] : year;
  return `崇祯${reign}年${short}${withRiSuffix ? '日' : ''}`;
}

