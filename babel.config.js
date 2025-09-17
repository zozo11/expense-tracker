module.exports = function (api) {
  api.cache(true);
  // Expo preset first, then NativeWind (recommended)
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
