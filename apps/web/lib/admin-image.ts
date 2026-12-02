export function isPreviewImage(value: string) {
  return (
    value.length <= 720000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value)
  );
}

/** Store a bounded raster in the local preview journal, never a temporary blob URL. */
export async function readPreviewImage(
  file: File,
  logo = false,
  maxDimension = logo ? 256 : 1000,
): Promise<string> {
  const allowed = logo
    ? ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]
    : ["image/png", "image/jpeg", "image/webp"];
  if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024 || !file.size)
    throw new Error(
      "Choose a PNG, JPG or WebP image up to 5 MB." +
        (logo ? " SVG logos are also supported." : ""),
    );
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (
      !image.naturalWidth ||
      !image.naturalHeight ||
      image.naturalWidth * image.naturalHeight > 40000000
    )
      throw new Error("Choose an image under 40 megapixels.");
    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot prepare images. Try another browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.78);
    if (!isPreviewImage(result))
      throw new Error("This image is too detailed for preview storage. Choose a smaller image.");
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}
