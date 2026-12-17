import React from 'react'

function User({user})  {
  return (
    <div>
      <h2>
         Name:{user.name}
        </h2> 
         <h2>
         Name:{user.email}
        </h2> 
    </div>
  )
}

export default User