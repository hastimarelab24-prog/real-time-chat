
import React from "react";

const wallpapers = [
  "#efeae2",
  "#d9fdd3",
  "#dbeafe",
  "#fce7f3",
  "#e9d5ff",
  "#1f2937",
  "#111827",
  "#374151",
];

const ChatTheme = ({ theme, onUpdate, onClose }) => {
  const currentTheme = theme || {
    mode: "light",
    background: "#efeae2",
    wallpaper: "",
  };

  const handleColorChange = (color) => {
    if (typeof onUpdate !== "function") return;

    onUpdate({
      ...currentTheme,
      background: color,
      wallpaper: "",
    });
  };

  const handleModeChange = (mode) => {
    if (typeof onUpdate !== "function") return;

    onUpdate({
      ...currentTheme,
      mode,
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image.");
      e.target.value = "";
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      alert("Please select an image smaller than 3 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof onUpdate === "function") {
        onUpdate({
          ...currentTheme,
          wallpaper: reader.result,
        });
      }
    };

    reader.onerror = () => {
      alert("Unable to read image.");
    };

    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleReset = () => {
    if (typeof onUpdate !== "function") return;

    onUpdate({
      mode: "light",
      background: "#efeae2",
      wallpaper: "",
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center
     bg-slate-950/40 p-4 backdrop-blur-sm">

      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl 
      border border-violet-100 bg-white p-6 shadow-2xl">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Chat Theme
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Customize your conversation appearance
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100
             text-lg text-slate-500 transition hover:bg-red-50 hover:text-red-500"
            aria-label="Close theme settings"
          >
            ✕
          </button>
        </div>

        {/* Mode */}
        <div className="mb-6">
          <h3 className="mb-3 text-sm font-semibold text-slate-700">
            Choose Appearance
          </h3>

          <div className="grid grid-cols-2 gap-3">

            <button
              type="button"
              onClick={() => handleModeChange("light")}
              className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4
                 transition ${
                currentTheme.mode === "light"
                  ? "border-violet-500 bg-violet-50 text-violet-700"
                  : "border-slate-100 bg-white text-slate-500 hover:border-violet-200"
              }`}
            >
              <span className="text-3xl">☀️</span>
              <span className="text-sm font-semibold">Light Mode</span>

              {currentTheme.mode === "light" && (
                <span className="text-xs text-violet-600">
                  ✓ Selected
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleModeChange("dark")}
              className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 
                transition ${
                currentTheme.mode === "dark"
                  ? "border-violet-500 bg-violet-50 text-violet-700"
                  : "border-slate-100 bg-white text-slate-500 hover:border-violet-200"
              }`}
            >
              <span className="text-3xl">🌙</span>
              <span className="text-sm font-semibold">Dark Mode</span>

              {currentTheme.mode === "dark" && (
                <span className="text-xs text-violet-600">
                  ✓ Selected
                </span>
              )}
            </button>

          </div>
        </div>

        {/* Background Colors */}
        <div className="mb-6">
          <h3 className="mb-3 text-sm font-semibold text-slate-700">
            Chat Background
          </h3>

          <div className="grid grid-cols-4 gap-3">
            {wallpapers.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => handleColorChange(color)}
                style={{ backgroundColor: color }}
                className={`relative h-14 rounded-xl border-2 transition hover:scale-105 ${
                  currentTheme.background === color &&
                  !currentTheme.wallpaper
                    ? "border-violet-600 ring-2 ring-violet-200"
                    : "border-slate-200"
                }`}
                aria-label={`Choose ${color}`}
                title={color}
              >
                {currentTheme.background === color &&
                  !currentTheme.wallpaper && (
                    <span className="absolute inset-0 flex items-center justify-center font-bold text-violet-700">
                      ✓
                    </span>
                  )}
              </button>
            ))}
          </div>
        </div>

        {/* Upload Wallpaper */}
        <div className="mb-6">
          <h3 className="mb-3 text-sm font-semibold text-slate-700">
            Upload Custom Wallpaper
          </h3>

          <label className="flex cursor-pointer flex-col items-center justify-center
           rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/60 
           px-4 py-6 text-center transition hover:border-violet-400 hover:bg-violet-50">

            <span className="mb-2 text-3xl">🖼️</span>

            <span className="text-sm font-semibold text-violet-700">
              Click to upload wallpaper
            </span>

            <span className="mt-1 text-xs text-slate-400">
              JPG, PNG or WEBP · Maximum 3 MB
            </span>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>

          {currentTheme.wallpaper && (
            <div className="mt-3 overflow-hidden rounded-xl border border-violet-100">
              <img
                src={currentTheme.wallpaper}
                alt="Current wallpaper"
                className="h-28 w-full object-cover"
              />
              <p className="bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700">
                ✓ Custom wallpaper selected
              </p>
            </div>
          )}
        </div>

      

        {/* Footer */}
        <div className="flex gap-3 border-t border-slate-100 pt-5">

          <button
            type="button"
            onClick={handleReset}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Reset Theme
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700"
          >
            Done
          </button>

        </div>
      </div>
    </div>
  );
};

export default ChatTheme;
