export const firstLetterCapital = (str: string) => {
  if (str.length) {
    return str[0].toUpperCase() + str.slice(1, str.length);
  } else {
    return '';
  }
}