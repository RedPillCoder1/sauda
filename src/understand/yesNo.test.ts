import { describe, expect, it } from 'vitest';
import { classifyYesNo } from './yesNo';

describe('classifyYesNo', () => {
  it.each(['haan', 'Haan ji', 'हाँ', 'हां', 'theek hai', 'ठीक है', 'book karo', 'बुक करो', 'haan, kar do', 'chalega'])(
    '"%s" is yes',
    (text) => expect(classifyYesNo(text)).toBe('yes'),
  );

  it.each(['nahi', 'नहीं', 'mat karo', 'मत करो', 'book mat karo', 'बुक मत करो', 'ruko', 'nahi chalega', 'nahi ji'])(
    '"%s" is no',
    (text) => expect(classifyYesNo(text)).toBe('no'),
  );

  it('lets a clear "mat karo" win over a "haan" in the same breath', () => {
    expect(classifyYesNo('haan, mat karo')).toBe('no');
  });

  it.each(['kya?', 'Nagpur', '', 'haan... nahi'])('"%s" is unclear', (text) => {
    expect(classifyYesNo(text)).toBe('unclear');
  });

  it('does not read a price floor as a refusal', () => {
    expect(classifyYesNo('Haan, Nagpur ka load, kal subah tak, 45 hazaar se kam nahi')).toBe('yes');
    expect(classifyYesNo('हां नागपुर का लोड कल सुबह तक 45000 से कम नहीं')).toBe('yes');
  });
});
