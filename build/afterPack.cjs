const path = require("node:path");

module.exports = async (context) => {
  if (context.electronPlatformName !== "win32") return;

  const { rcedit } = await import("rcedit");
  const executable = path.join(context.appOutDir, "iTube Desktop.exe");
  try {
    await rcedit(executable, {
      "version-string": {
        FileDescription: "iTube Desktop",
        ProductName: "iTube Desktop",
        InternalName: "iTube Desktop",
        CompanyName: "iTube",
      },
      "file-version": context.packager.appInfo.version,
      "product-version": context.packager.appInfo.version,
      icon: path.join(context.packager.projectDir, "build", "icon.ico"),
    });
  } catch (err) {
    console.warn("rcedit warning:", err.message);
  }
};
