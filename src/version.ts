import packageJson from "../package.json" with { type: "json" };

export const BACKEND_VERSION = packageJson.version;
