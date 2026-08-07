"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractExifLocation = extractExifLocation;
const fs_1 = __importDefault(require("fs"));
const exif_parser_1 = __importDefault(require("exif-parser"));
function extractExifLocation(filePath) {
    try {
        const buffer = fs_1.default.readFileSync(filePath);
        const parser = exif_parser_1.default.create(buffer);
        const result = parser.parse();
        const latitude = result.tags.GPSLatitude;
        const longitude = result.tags.GPSLongitude;
        if (typeof latitude !== "number" ||
            typeof longitude !== "number") {
            return null;
        }
        return {
            latitude: Number(latitude.toFixed(6)),
            longitude: Number(longitude.toFixed(6)),
        };
    }
    catch {
        return null;
    }
}
