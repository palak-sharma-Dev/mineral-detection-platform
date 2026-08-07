import fs from "fs";
import exifParser from "exif-parser";

export interface ExifLocation {
  latitude: number;
  longitude: number;
}

export function extractExifLocation(
  filePath: string
): ExifLocation | null {
  try {
    const buffer = fs.readFileSync(filePath);

    const parser = exifParser.create(buffer);
    const result = parser.parse();

    const latitude = result.tags.GPSLatitude;
    const longitude = result.tags.GPSLongitude;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number"
    ) {
      return null;
    }

    return {
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
    };
  } catch {
    return null;
  }
}