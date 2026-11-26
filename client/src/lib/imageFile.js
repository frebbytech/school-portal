// Checks a chosen image before it is uploaded, so people get the reason on the spot
// instead of a failed request. Returns an error message, or "" when the file is fine.
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const imageProblem = (file, { maxBytes, label = "image" } = {}) => {
  if (!file) return "";
  if (!IMAGE_TYPES.includes(file.type)) {
    return `The ${label} must be a PNG, JPG or WEBP image.`;
  }
  if (maxBytes && file.size > maxBytes) {
    const kb = Math.round(maxBytes / 1024);
    return `The ${label} is too large. Choose one under ${
      kb >= 1024 ? `${Math.round(kb / 1024)} MB` : `${kb} KB`
    }.`;
  }
  return "";
};
