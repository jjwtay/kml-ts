/** The property with the names of the folders that a feature is in. */

/** The name of the property, or `undefined` for none. */
export function folderProperty(option: boolean | string = true): string | undefined {
  return typeof option === "string" ? option : option ? "folders" : undefined;
}
