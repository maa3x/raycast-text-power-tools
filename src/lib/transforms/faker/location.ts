import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { Continent } from "../../continents";
import { normalizeCount } from "../../params";
import { joinLines } from "../../types";
import { generateRandomCoordinates } from "../generateCoordinates";

export type FakeLocationField =
  | "continent"
  | "country"
  | "countryCode"
  | "state"
  | "city"
  | "district"
  | "address"
  | "zipCode"
  | "phoneNumber"
  | "coordinatesGlobal"
  | "coordinatesAfrica"
  | "coordinatesAsia"
  | "coordinatesEurope"
  | "coordinatesNorthAmerica"
  | "coordinatesSouthAmerica";

const COORDINATE_FIELD_TO_CONTINENT: Partial<Record<FakeLocationField, Continent | undefined>> = {
  coordinatesGlobal: undefined,
  coordinatesAfrica: "Africa",
  coordinatesAsia: "Asia",
  coordinatesEurope: "Europe",
  coordinatesNorthAmerica: "NorthAmerica",
  coordinatesSouthAmerica: "SouthAmerica",
};

export function generateFakeLocation(field: FakeLocationField, count: number): string {
  if (field in COORDINATE_FIELD_TO_CONTINENT) {
    return generateRandomCoordinates(COORDINATE_FIELD_TO_CONTINENT[field], count);
  }
  const n = normalizeCount(count);
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "continent":
          return fakerEN.location.continent();
        case "country":
          return fakerEN.location.country();
        case "countryCode":
          return fakerEN.location.countryCode();
        case "state":
          return fakerEN.location.state();
        case "city":
          return fakerEN.location.city();
        case "district":
          return fakerEN.location.county();
        case "address":
          return fakerEN.location.streetAddress();
        case "zipCode":
          return fakerEN.location.zipCode();
        case "phoneNumber":
          return fakerEN.phone.number();
        default:
          throw new Error(`Unknown location field: "${String(field)}".`);
      }
    }),
  );
}
