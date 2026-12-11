import React from 'react'
import { LayoutDashboardIcon, ListCollapseIcon, ListIcon, LogOutIcon, PlusSquareIcon, ShieldPlusIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAppContext } from '../../context/AppContext'

const AdminSidebar = () => {
  const { user, logout } = useAppContext()

  const adminNavlinks = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboardIcon },
    { name: 'Add shows', path: '/admin/add-shows', icon: PlusSquareIcon },
    { name: 'List Shows', path: '/admin/list-shows', icon: ListIcon },
    { name: 'List Bookings', path: '/admin/list-bookings', icon: ListCollapseIcon },
  ]

  if (user?.role === 'superadmin') {
    adminNavlinks.push({ name: 'Manage Admins', path: '/admin/manage-admins', icon: ShieldPlusIcon })
  }

  return (
    <div className='h-[calc(100vh-64px)] md:flex flex-col items-center pt-8 max-w-13 md:max-w-60 w-full border-r border-gray-300/20 text-sm'>
      <div className='h-9 md:h-14 w-9 md:w-14 rounded-full mx-auto bg-primary/20 border border-primary/40 flex items-center justify-center text-lg font-semibold uppercase text-primary'>
        {user?.name?.[0] || 'A'}
      </div>
      <p className='mt-2 text-base max-md:hidden font-medium truncate max-w-44'>{user?.name || 'Admin'}</p>
      <span className='max-md:hidden text-xs text-primary mt-0.5'>
        {user?.role === 'superadmin' ? 'Super Admin' : 'Admin'}
      </span>
      <div className='w-full flex-1'>
        {adminNavlinks.map((link , index)=>(
          <NavLink key={index} to={link.path} end className={({isActive})=>`relative flex items-center max-md:justify-center gap-2 w-full py-2.5 min-md:pl-10 first:mt-6 text-gray-400 ${isActive && 'bg-primary/15 text-primary group '}`}>
              {({isActive})=>(
                <>
                  <link.icon className="w-5 h-5" />
                  <p className='max-md:hidden'>{link.name}</p>
                  <span className={`w-1.5 h-10 rounded-l right-0 absolute ${isActive && 'bg-primary'}`}/>
                </>
              )}
          </NavLink>
        ))}
      </div>
      <button
        type='button'
        onClick={logout}
        className='flex items-center max-md:justify-center gap-2 w-full py-3 min-md:pl-10 text-gray-400 hover:text-red-400 transition border-t border-gray-300/15 cursor-pointer'
      >
        <LogOutIcon className='w-5 h-5' />
        <span className='max-md:hidden'>Logout</span>
      </button>
    </div>
  )
}

export default AdminSidebar
