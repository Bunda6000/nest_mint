import { describe, expect, it } from 'vitest';
import { readBillText } from './billText';

describe('readBillText on a noisy fiscal receipt', () => {
  // What on-device OCR actually returned for a photo of a Macedonian fiscal receipt: tax lines with
  // garbled letters, a misread "ВКУПЕН ПРОМЕТ", and the total only readable on the card line.
  const text = `SX
5 ШИСКАЛНА СМЕТКА
ЕЕ; “ HO100
TTT ВЕДЕНА- И YB03-3808 Д.О.О...
mg 34 3U-WWHAEH
ЖЕ ПОДРЧННИЦА БРОЈ 8 THOT LOM ГАПАКСИ т
og ФРАЊО KAY3 7-2/1-СКОПЈЕ
А ДАН.БРОЈ: 4030001418318 |
4 AB БРОЈ: МкцО30881418318 |
3 1 x 350,00
48 ЗАБ. ИГРА ПОГОДИ КОЈ - АВ 350,00 A §
Se 1x 15,08
3 КАРТОЛИНИ - РОД. 128/1 15,08 4 5:
та 1Х598,08 Е
е" CET (МИНА - КДЕР-Е YH, 599,00 A E.
=f ee mmm meme mmm =m 8
з. ПРОМЕТ ОД МАКЕДОНСКИ TP. 6,08 &
1 ВКУПНО AIR A=18,08% 0,00 5
RKYHO ДДВ B= 5,005 0,08,
ЧО ДДВ B-10,00% 0,00:
SKIHO ДДВ = 8,885 0,08:
4 ВКЈНО DIB 8,08 |
~J BIE [POET 5,8
4 ВКУПНО ДДВ 145,08
- BKYHO [IB A=18,00% 145,68
“4 BKYHO JIB B= 5,005 8,08
8 вкупно ДДВ B-18,00% 8,0
4 BKYHO JIB I= 8,085 8,08
СО КАРТИЧКА паци 955,08
$i е“
е ќ
ке .
| =
ии се
ЧАС 17:33:2
З1821

`;

  it('takes the total from the card line, not from a garbled tax line', () => {
    expect(readBillText(text).amount).toBe(955);
  });

  it('does not take a card amount from a line that merely mentions cards', () => {
    const read = readBillText('SHOP\nTotal 120,00\nPay by card up to 100.000 MKD');
    expect(read.amount).toBe(120);
  });
});
