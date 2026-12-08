// Dữ liệu minh họa: dùng khi chưa cấu hình Supabase (chế độ demo, chỉ đọc).
import type { Branch, Clan, ClanData, LifeEvent, ParentChild, Person, Union } from '../types';

const CLAN_ID = 'demo-clan';

export const demoClan: Clan = {
  id: CLAN_ID,
  slug: 'ho-nguyen-phu-xuan',
  name: 'Họ Nguyễn làng Phú Xuân',
  han_name: '阮族富春',
  origin: 'Thôn Phú Xuân',
  intro: 'Thủy tổ Nguyễn Công Minh về khai cơ năm 1712. Con cháu nay sống ở nhiều tỉnh thành trong và ngoài nước.',
  visibility: 'private',
  anniversary_rule: 'death_day',
};

const branches: Branch[] = [
  { id: 'b-truong', clan_id: CLAN_ID, parent_id: null, name: 'Chi Trưởng', founder_id: 'ly', sort_order: 1 },
  { id: 'b-thu', clan_id: CLAN_ID, parent_id: null, name: 'Chi Thứ', founder_id: 'duc', sort_order: 2 },
];

type P = Partial<Person> & { id: string; full_name: string };
const base: Omit<Person, 'id' | 'full_name'> = {
  clan_id: CLAN_ID,
  branch_id: 'b-truong',
  taboo_name: null,
  posthumous_name: null,
  han_name: null,
  gender: 'male',
  generation: null,
  birth_order: null,
  is_living: false,
  is_outside_clan: false,
  natal_family: null,
  birth_year: null,
  birth_month: null,
  birth_day: null,
  birth_calendar: 'solar',
  birth_lunar_leap: false,
  birth_place: null,
  death_year: null,
  death_month: null,
  death_day: null,
  death_calendar: 'lunar',
  death_lunar_leap: false,
  burial_place: null,
  occupation: null,
  biography: null,
  avatar_url: null,
};
const p = (x: P): Person => ({ ...base, ...x });
const wife = (x: P): Person => p({ gender: 'female', is_outside_clan: true, ...x });

const persons: Person[] = [
  p({ id: 'minh', full_name: 'Nguyễn Công Minh', han_name: '阮公明', generation: 1, birth_year: 1712, death_year: 1789, death_day: 10, death_month: 3, branch_id: null, occupation: 'Thủy tổ, người khai cơ', burial_place: 'Lăng Thủy tổ, đồi Phú Xuân' }),
  wife({ id: 'minh-w', full_name: 'Trần Thị Hoa', generation: 1, birth_year: 1716, birth_place: 'Làng Đông Trì', natal_family: 'Con gái ông Trần Văn Khang, làng Đông Trì', biography: 'Bà theo chồng về khai khẩn đất Phú Xuân, cùng ông dựng ngôi nhà thờ đầu tiên của dòng họ. Con cháu đời sau gọi bà là Tổ bà.', death_year: 1795, death_day: 2, death_month: 9, branch_id: null }),
  p({ id: 'ly', full_name: 'Nguyễn Công Lý', generation: 2, birth_order: 1, birth_year: 1738, death_year: 1806, death_day: 14, death_month: 1 }),
  p({ id: 'duc', full_name: 'Nguyễn Công Đức', generation: 2, birth_order: 2, birth_year: 1741, death_year: 1812, death_day: 21, death_month: 6, branch_id: 'b-thu' }),
  p({ id: 'lan', full_name: 'Nguyễn Thị Lan', gender: 'female', generation: 2, birth_order: 3, birth_year: 1745, death_year: 1820, death_day: 5, death_month: 5 }),
  p({ id: 'hoa', full_name: 'Nguyễn Công Hòa', generation: 3, birth_year: 1770, death_year: 1838, death_day: 18, death_month: 7 }),
  p({ id: 'phuc', full_name: 'Nguyễn Công Phúc', generation: 3, birth_year: 1774, death_year: 1840, death_day: 2, death_month: 2, branch_id: 'b-thu' }),
  p({ id: 'thanh', full_name: 'Nguyễn Công Thành', generation: 4, birth_year: 1841, death_year: 1910, death_day: 3, death_month: 12 }),
  wife({ id: 'thanh-w', full_name: 'Phạm Thị Duyên', generation: 4, birth_year: 1845, birth_place: 'Làng Vân Hà', natal_family: 'Con gái thứ ba ông Phạm Đình Tuấn, làng Vân Hà', death_year: 1919, death_day: 27, death_month: 1 }),
  p({ id: 'khiem', full_name: 'Nguyễn Văn Khiêm', generation: 5, birth_order: 1, birth_year: 1868, death_year: 1932, death_day: 6, death_month: 11 }),
  wife({ id: 'khiem-w', full_name: 'Lê Thị Hạnh', generation: 5, birth_year: 1871, birth_place: 'Làng Thượng Cát', natal_family: 'Con gái ông Lê Văn Trực (thầy thuốc) và bà Nguyễn Thị Lựu, làng Thượng Cát', occupation: 'Buôn vải, dệt lụa', burial_place: 'Nghĩa trang dòng họ, hàng 2 mộ 7', biography: 'Bà về làm dâu họ Nguyễn năm 18 tuổi. Bà dệt lụa và buôn vải ở chợ huyện, nuôi các con ăn học khi chồng đi làm ăn xa.\n\nBà nổi tiếng tần tảo, là người đứng ra lo việc giỗ chạp của chi Trưởng suốt hơn ba mươi năm.', death_year: 1940, death_day: 15, death_month: 11 }),
  p({ id: 'khai', full_name: 'Nguyễn Văn Khải', generation: 5, birth_order: 2, birth_year: 1872, death_year: 1940, death_day: 17, death_month: 4 }),
  p({ id: 'nhan', full_name: 'Nguyễn Thị Nhàn', gender: 'female', generation: 5, birth_order: 3, birth_year: 1875, death_year: 1950, death_day: 1, death_month: 6 }),
  p({
    id: 'an', full_name: 'Nguyễn Văn An', han_name: '阮文安', taboo_name: 'Cẩn', posthumous_name: 'Trung Chính Phủ Quân', generation: 6, birth_order: 1,
    birth_year: 1902, birth_place: 'Thôn Phú Xuân', death_year: 1978, death_day: 12, death_month: 3, occupation: 'Thầy giáo, hương sư',
    burial_place: 'Nghĩa trang dòng họ, hàng 3 mộ 12',
    biography: 'Ông sinh năm Nhâm Dần (1902) tại thôn Phú Xuân, là trưởng nam của cụ Nguyễn Văn Khiêm và cụ bà Lê Thị Hạnh.\n\nNăm 1920 ông đỗ Tú tài, về làng mở lớp dạy học. Ông là người chép lại bộ gia phả chữ Hán sang chữ Quốc ngữ, giúp con cháu đời sau đọc được.\n\nÔng có hai đời vợ: bà chính thất Đỗ Thị Mai sinh hai người con, bà kế thất Trần Thị Liên sinh một người con.',
  }),
  wife({ id: 'an-w1', full_name: 'Đỗ Thị Mai', generation: 6, birth_year: 1904, birth_place: 'Làng Phú Diễn', natal_family: 'Con gái ông Đỗ Văn Lâm và bà Phan Thị Nhu, làng Phú Diễn', burial_place: 'Nghĩa trang dòng họ, hàng 3 mộ 11', biography: 'Bà là chính thất của ông Nguyễn Văn An, sinh hai người con là ông Chính và bà Thu. Bà mất sớm năm 1949 khi các con còn nhỏ.', death_year: 1949, death_day: 9, death_month: 8 }),
  wife({ id: 'an-w2', full_name: 'Trần Thị Liên', generation: 6, birth_year: 1912, birth_place: 'Làng Hạ Hiệp', natal_family: 'Con gái ông Trần Văn Cẩm, làng Hạ Hiệp', occupation: 'Giáo viên tiểu học', biography: 'Bà là kế thất của ông Nguyễn Văn An, sinh ông Nguyễn Văn Dũng. Bà thay chị nuôi dạy ông Chính và bà Thu như con đẻ.', death_year: 1995, death_day: 24, death_month: 10 }),
  p({ id: 'binh', full_name: 'Nguyễn Văn Bình', generation: 6, birth_order: 2, birth_year: 1906, death_year: 1971, death_day: 22, death_month: 8 }),
  p({ id: 'cuong', full_name: 'Nguyễn Văn Cường', generation: 6, birth_year: 1899, death_year: 1945, death_day: 20, death_month: 11, occupation: 'Liệt sĩ' }),
  p({ id: 'chinh', full_name: 'Nguyễn Văn Chính', generation: 7, birth_order: 1, birth_year: 1926, death_year: 2001, death_day: 9, death_month: 7 }),
  p({ id: 'thu', full_name: 'Nguyễn Thị Thu', gender: 'female', generation: 7, birth_order: 2, birth_year: 1930, is_living: true }),
  p({ id: 'dung', full_name: 'Nguyễn Văn Dũng', generation: 7, birth_order: 3, birth_year: 1935, is_living: true }),
  wife({ id: 'dung-w', full_name: 'Vũ Thị Hằng', generation: 7, birth_year: 1940, birth_place: 'Nam Định', natal_family: 'Con gái ông Vũ Văn Thịnh, Nam Định', occupation: 'Y sĩ', is_living: true }),
  p({ id: 'dinh', full_name: 'Nguyễn Văn Định', generation: 7, birth_year: 1933, death_year: 2010, death_day: 4, death_month: 2 }),
  p({ id: 'nghia', full_name: 'Nguyễn Hữu Nghĩa', generation: 8, birth_year: 1968, is_living: true }),
];

const unions: Union[] = (
  [
    ['minh', 'minh-w', 1, 1735], ['thanh', 'thanh-w', 1, 1864], ['khiem', 'khiem-w', 1, 1889],
    ['an', 'an-w1', 1, 1924], ['an', 'an-w2', 2, 1951], ['dung', 'dung-w', 1, 1962],
  ] as const
).map(([a, b, o, y], i) => ({ id: `u${i}`, clan_id: CLAN_ID, partner_a: a, partner_b: b, kind: o === 1 ? 'primary' : 'secondary', sort_order: o, married_year: y }));

const pc: [string, string][] = [
  ['minh', 'ly'], ['minh-w', 'ly'], ['minh', 'duc'], ['minh-w', 'duc'], ['minh', 'lan'], ['minh-w', 'lan'],
  ['ly', 'hoa'], ['duc', 'phuc'], ['hoa', 'thanh'],
  ['thanh', 'khiem'], ['thanh-w', 'khiem'], ['thanh', 'khai'], ['thanh-w', 'khai'], ['thanh', 'nhan'], ['thanh-w', 'nhan'],
  ['khiem', 'an'], ['khiem-w', 'an'], ['khiem', 'binh'], ['khiem-w', 'binh'], ['khai', 'cuong'],
  ['an', 'chinh'], ['an-w1', 'chinh'], ['an', 'thu'], ['an-w1', 'thu'], ['an', 'dung'], ['an-w2', 'dung'],
  ['binh', 'dinh'], ['dung', 'nghia'], ['dung-w', 'nghia'],
];
const links: ParentChild[] = pc.map(([parent_id, child_id]) => ({ clan_id: CLAN_ID, parent_id, child_id, kind: 'biological' }));

export const demoData: ClanData = { clan: demoClan, branches, persons, unions, links };

export const demoEvents: LifeEvent[] = [
  { id: 'e1', person_id: 'an', kind: 'education', title: 'Đỗ Tú tài', year: 1920, month: null, day: null, calendar: 'solar', place: null, description: null, source: 'Bằng gốc' },
  { id: 'e2', person_id: 'an', kind: 'work', title: 'Chép gia phả chữ Hán sang Quốc ngữ', year: 1962, month: null, day: null, calendar: 'solar', place: 'Nhà thờ họ', description: null, source: 'Bản chép tay 1962' },
  { id: 'e4', person_id: 'khiem-w', kind: 'work', title: 'Mở sạp vải ở chợ huyện', year: 1895, month: null, day: null, calendar: 'solar', place: 'Chợ huyện', description: null, source: 'Lời kể của bà Nguyễn Thị Thu' },
  { id: 'e5', person_id: 'khiem-w', kind: 'award', title: 'Được làng tặng biển "Tiết hạnh khả phong"', year: 1925, month: null, day: null, calendar: 'solar', place: 'Đình Phú Xuân', description: null, source: null },
  { id: 'e6', person_id: 'an-w2', kind: 'work', title: 'Dạy học ở trường tiểu học xã', year: 1936, month: null, day: null, calendar: 'solar', place: 'Trường xã Phú Xuân', description: null, source: null },
  { id: 'e3', person_id: 'an', kind: 'reburial', title: 'Cải táng về nghĩa trang dòng họ', year: 1981, month: null, day: null, calendar: 'solar', place: 'Hàng 3, mộ số 12', description: null, source: null },
];
