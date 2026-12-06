// Search for the student list. Every word typed must match the surname, first name, other
// name, index number or phone number (so "ama mensah" finds Ama Mensah in either order).
// Text is escaped, so a search can never be used as a pattern, and it is kept short.
const MAX_WORDS = 5;
const MAX_WORD_LENGTH = 50;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const searchFilter = (text) => {
  if (typeof text !== "string") return null;
  const words = text.trim().split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);
  if (!words.length) return null;
  return {
    $and: words.map((word) => {
      const re = new RegExp(escapeRegex(word.slice(0, MAX_WORD_LENGTH)), "i");
      return { $or: ["surname", "firstname", "othername", "indexnumber", "phonenumber"].map((field) => ({ [field]: re })) };
    }),
  };
};

module.exports = { searchFilter, escapeRegex };
