// What people type is not always what was hashed. The page, the command line and the honest tree
// share these rules.

// The rule for names: no spaces around them, lower case, Unicode NFC (é is one character, not two).
// Letters that only look alike stay different, such as the Arabic ي and the Persian ی.
export function typedName(text) {
  return text.trim().toLowerCase().normalize('NFC');
}

// Persian and Arabic digits become 0 to 9. A comma is dropped only where it groups thousands, as in 1,000.
export function typedNumber(text) {
  const number = westernDigits(text.trim());
  return /^[0-9]{1,3}([,٬][0-9]{3})+$/.test(number) ? number.replace(/[,٬]/g, '') : number;
}

export function typedDate(text) {
  return westernDigits(text.trim());
}

function westernDigits(text) {
  const digitAfter = (zero) => (digit) => String(digit.codePointAt(0) - zero.codePointAt(0));
  return text.replace(/[۰-۹]/g, digitAfter('۰')).replace(/[٠-٩]/g, digitAfter('٠'));
}
