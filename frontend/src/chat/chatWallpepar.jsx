import React from 'react'
const wallpapers = [
  "#efeae2",
  "#d9fdd3",
  "#dbeafe",
  "#fce7f3",
  "#e9d5ff",
  "#1f2937",
  "#111827",
  "#374151",
  "#fef3c7",
  "#ccfbf1",
  "#fae8ff",
  "#f1f5f9",
];


const chatWallpepar = ({selected,onSelect}) => {
  return (
    <div className="grid grid-cols-1 gap-3">
        {wallpapers.map((color)=>{
            <button  key={color} type='button' onClick={()=>onSelect(color)} 
            className={`h-14 rounded-xl border-2 relative group w-full  transition
              ${selected === color ?"border-violet-500 ring-2 ring-violet-200" : "border-slate-300 hover:border-violet-300"}`}
                aria-label ={`Select ${color} wallpaper`}/>
                {selected === color && (
                  <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-violet-700">

                  </span>
                )}
        })}
    </div>
  )
}

export default chatWallpepar