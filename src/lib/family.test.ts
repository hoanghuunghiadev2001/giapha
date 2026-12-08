import { describe, expect, it } from 'vitest';
import { demoData } from './data/demo';
import { ancestorLine, buildDescendants, findRoots, indexFamily, relationLabel } from './family';

const idx = indexFamily(demoData);

describe('family', () => {
  it('tìm thủy tổ', () => {
    expect(findRoots(demoData, idx)[0].id).toBe('minh');
  });
  it('con của ông An xếp theo thứ tự, gồm con của cả hai bà', () => {
    expect(idx.children('an').map((p) => p.id)).toEqual(['chinh', 'thu', 'dung']);
    expect(idx.spouses('an').map((s) => s.person.id)).toEqual(['an-w1', 'an-w2']);
  });
  it('cây hậu duệ giới hạn số đời', () => {
    const t = buildDescendants('thanh', idx, 2)!;
    expect(t.children.map((c) => c.person.id)).toEqual(['khiem', 'khai', 'nhan']);
    expect(t.children[0].children).toEqual([]);
    expect(t.children[0].childCount).toBe(2);
  });
  it('dòng tổ tiên theo người trong họ', () => {
    expect(ancestorLine('nghia', idx).map((p) => p.id)).toEqual(['dung', 'an', 'khiem', 'thanh', 'hoa', 'ly', 'minh']);
  });
  it('cách gọi', () => {
    expect(relationLabel('nghia', 'an', idx)).toBe('Ông');
    expect(relationLabel('an', 'nghia', idx)).toBe('Cháu');
    expect(relationLabel('chinh', 'dung', idx)).toBe('Anh/em trai');
  });
});
