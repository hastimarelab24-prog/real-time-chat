import React from 'react'


const chatWallpepar = ({selected,onSelect}) => {
  return (
    <div>
        {wallpapers.map((color)=>{
            <button  key={color} type='button' onClick={()=>onSelect(color)} className={`h-14 rounded-xl border-2 ${selected === color ?"border-green-500" : "border-gray-300"}`} style ={{background:color}} aria-label ={`Select ${color} wallpaper`}/>
        })}
    </div>
  )
}

export default chatWallpepar