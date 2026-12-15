const words = (name: string) => name.normalize("NFC").trim().split(/\s+/).filter(Boolean);
const firstLetter = (word = "") => Array.from(word)[0]?.toUpperCase() ?? "";

// The letter in a person's picture: the first of the given name, which
// Vietnamese names put last ("Trần Thị Mai" is "M").
export const initialOf = (name: string) => firstLetter(words(name).at(-1));

// Two letters, family and given name ("Trần Thu Trang" is "TT"), where the
// name is written beside the picture.
export const initialsOf = (name: string) => {
  const parts = words(name);
  return parts.length > 1
    ? firstLetter(parts[0]) + firstLetter(parts.at(-1))
    : firstLetter(parts[0]);
};
