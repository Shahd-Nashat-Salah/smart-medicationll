const path = require("path");

const tsJestPath = path
  .resolve(__dirname, "node_modules/ts-jest")
  .replace(/\\/g, "/");

module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  transform: {
    "^.+\\.tsx?$": [
      tsJestPath,
      {
        tsconfig: {
          esModuleInterop: true,
          moduleResolution: "node",
        },
      },
    ],
  },
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  moduleFileExtensions: ["ts", "js", "json", "node"],
  verbose: true,
};
