
import React from "react";
import ChatWallpaper from "./chatWallpepar";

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
    <div className="theme-modal-overlay">
      <div className="theme-modal">
        <div className="flex items-center justify-between">
          <h2>Chat Theme</h2>

          <button type="button" onClick={onClose}>
            ✕
          </button>
        </div>

        <h3>Choose Mode</h3>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => handleModeChange("light")}
            className={
              currentTheme.mode === "light"
                ? "border-2 border-green-500"
                : ""
            }
          >
            Light
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("dark")}
            className={
              currentTheme.mode === "dark"
                ? "border-2 border-green-500"
                : ""
            }
          >
            Dark
          </button>
        </div>

        <h3>Choose Background</h3>

        <div className="wallpaper-colors">
          {wallpapers.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => handleColorChange(color)}
              style={{ backgroundColor: color }}
              aria-label={`Choose ${color}`}
            />
          ))}
        </div>

        <h3>Upload Wallpaper</h3>

        <input
          type="file"
          accept="image/*"
          onChange={handleImageChange}
        />

        <button type="button" onClick={handleReset}>
          Reset Theme
        </button>

        <button type="button" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
};

export default ChatTheme;
