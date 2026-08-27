import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';

describe('timetable conflict i18n', () => {
  it('has uk and en strings including the local-check disclaimer', () => {
    expect(i18n.t('conflicts.disclaimer', { lng: 'uk' })).toMatch(/Локальна/);
    expect(i18n.t('conflicts.disclaimer', { lng: 'en' })).toMatch(/Local checks/);
    expect(i18n.t('timetable.undo', { lng: 'uk' })).toBe('Скасувати');
    expect(i18n.t('timetable.undo', { lng: 'en' })).toBe('Undo');
    expect(i18n.t('conflicts.teacherOverlap', { lng: 'uk' })).toBe(
      'Накладання вчителя',
    );
    expect(i18n.t('conflicts.teacherOverlap', { lng: 'en' })).toBe(
      'Teacher overlap',
    );
  });
});
