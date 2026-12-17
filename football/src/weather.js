export const MATCH_WEATHER = {
  summer: { label: "Summer · clear", groundDrag: 0.7 },
  rain: { label: "Rain · wet pitch", groundDrag: 0.52 },
  winter: { label: "Winter · snow", groundDrag: 0.95 },
};
export function matchWeather(value = "summer") {
  if (!Object.hasOwn(MATCH_WEATHER, value))
    throw Error("Invalid match weather");
  return value;
}
