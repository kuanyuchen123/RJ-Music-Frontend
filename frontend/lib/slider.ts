/** Base UI sliders report a number or a list, depending on how many handles they have. */
export function firstValue(value: number | readonly number[]) {
  return typeof value === "number" ? value : value[0];
}
