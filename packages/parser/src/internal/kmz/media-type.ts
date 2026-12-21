/** The media types of the files a KMZ usually holds, by file extension. */
const MEDIA_TYPES: ReadonlyMap<string, string> = new Map([
  ["png", "image/png"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["gif", "image/gif"],
  ["svg", "image/svg+xml"],
  ["webp", "image/webp"],
  ["bmp", "image/bmp"],
  ["tif", "image/tiff"],
  ["tiff", "image/tiff"],
  ["ico", "image/x-icon"],
  ["kml", "application/vnd.google-earth.kml+xml"],
  ["kmz", "application/vnd.google-earth.kmz"],
  ["dae", "model/vnd.collada+xml"],
  ["mp3", "audio/mpeg"],
  ["wav", "audio/wav"],
  ["ogg", "audio/ogg"],
  ["m4a", "audio/mp4"],
  ["mp4", "video/mp4"],
  ["html", "text/html"],
  ["htm", "text/html"],
  ["css", "text/css"],
  ["txt", "text/plain"],
  ["xml", "application/xml"],
  ["json", "application/json"],
]);

const EXTENSION = /\.([^./\\]+)$/;

/** The media type of a file by the extension of its path, and `application/octet-stream` for one not known. */
export function mediaTypeOf(path: string): string {
  const extension = EXTENSION.exec(path)?.[1]?.toLowerCase() ?? "";
  return MEDIA_TYPES.get(extension) ?? "application/octet-stream";
}
