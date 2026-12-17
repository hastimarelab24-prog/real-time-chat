import React from "react";
import ChatWallpaper from "./chatWallpepar";

const wallpapers=[
    "#efeae2","#d9fdd3","#dbeafe","#fce7f3","#e9d5ff","#1f2937","#111827","#374151"
]
const ChatTheme = ({
  theme,
  onUpdate,
  onClose,
}) => {
    const handleColorChange =(color)=>{
        onUpdate({...theme,background:color,wallpaper:""})
    }
    const handleModelChange =(mode)=>{
        onUpdate({...theme,mode,})
    }
    const handleImageChange =(e)=>{
        const file = e.target.files?.[0];
        if(!file) return;
        if(!file.type.startsWith("image/")){
            alert("please select an image.")
            return;

        }
        if(file.size > 3 *1024*1024){
            alert("please select an image samller than 3 Mb")
            e.target.value="";
            return ;
        }
        const reader = new FileReader();
        reader.onload =()=>{
            onUpdate({...theme,wallpaper:reader.result})
        }
        reader.readAsDataURL(file)
        e.target.value ="";
    }
    const handleReset =()=>{
        onUpdate({mode:"light",background:"#efeae2",wallpaper:"",})
    }
//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
//       <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">

//         <div className="mb-5 flex items-center justify-between">
//           <h2 className="text-xl font-bold">
//             Chat Theme
//           </h2>

//           <button onClick={onClose}>✕</button>
//         </div>

//         <h3 className="mb-3 font-semibold">
//           Select Theme
//         </h3>

//         <div className="mb-5 flex gap-3">
//           {["light", "dark"].map((mode) => (
//             <button
//               key={mode}
//               onClick={() => onUpdate({ mode })}
//               className={`flex-1 rounded-xl border p-3 capitalize ${
//                 theme.mode === mode
//                   ? "border-green-500 bg-green-50"
//                   : "border-gray-200"
//               }`}
//             >
//               {mode}
//             </button>
//           ))}
//         </div>

//         <h3 className="mb-3 font-semibold">
//           Chat Wallpaper
//         </h3>

//         <ChatWallpaper
//           selected={theme.background}
//           onSelect={(background) =>
//             onUpdate({ background })
//           }
//         />

//         <button
//           onClick={() =>
//             onUpdate({
//               mode: "light",
//               background: "#efeae2",
//               wallpaper: "",
//             })
//           }
//           className="mt-5 w-full rounded-xl bg-green-600 p-3 font-semibold text-white"
//         >
//           Reset Theme
//         </button>

//       </div>
//     </div>
//   );
// };

// export default ChatTheme;

  return (
    <div className="theme-modal-overlay">
      <div className="theme-modal">
        <h2>Chat Wallpaper</h2>

        <button onClick={() => handleModeChange("light")}>
          Light
        </button>

        <button onClick={() => handleModeChange("dark")}>
          Dark
        </button>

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

        <button type="button" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
};

export default ChatTheme;