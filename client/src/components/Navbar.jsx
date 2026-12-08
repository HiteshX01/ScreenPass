import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SearchIcon, MenuIcon, XIcon, TicketPlus, LogOutIcon, ShieldCheckIcon } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import BrandLogo from './BrandLogo'

const Navbar = () => {

  const [IsOpen, setIsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()

  const { user, logout, openAuthModal, favoriteMovies } = useAppContext()

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  return (
    <div className='fixed top-0 left-0 z-50 w-full flex items-center justify-between px-6 md:px-16 lg:px-36 py-5'>
      <Link to='/' className='max-md:flex-1'>
        <BrandLogo />
      </Link>
      <div className={`max-md:absolute max-md:top-0 max-md:left-0 max-md:font-medium max-md:text-lg z-50 flex flex-col md:flex-row items-center max-md:justify-center gap-8 min-md:px-10 py-3 max-md:h-screen min-md:rounded-full backdrop:blur bg-black/70 md:bg-white/10 md:border border-gray-300/20 overflow-hidden transition-[width] duration-300 ${IsOpen ? 'max-md:w-full' : 'max-md:w-0 '}`}>
        <XIcon className='md:hidden absolute top-6 right-6 w-6 h-6 cursor-pointer' onClick={()=>{setIsOpen(!IsOpen)}}/>

        <Link onClick={()=>{scrollTo(0,0);setIsOpen(false)}} to='/'>Home</Link>
        <Link onClick={()=>{scrollTo(0,0);setIsOpen(false)}}  to='/movies'>Movies</Link>
        <Link onClick={()=>{scrollTo(0,0);setIsOpen(false)}}  to='/'>Theaters</Link>
        <Link onClick={()=>{scrollTo(0,0);setIsOpen(false)}}  to='/'>Releases</Link>
        { favoriteMovies.length > 0 && <Link onClick={()=>{scrollTo(0,0);setIsOpen(false)}}  to='/favorite'>favorites</Link>}
      </div>

      <div className='flex items-center gap-8'>
        <SearchIcon className='max-md:hidden w-6 h-6 cursor-pointer' />
        {
          !user ? (
            <button onClick={() => openAuthModal()} className='px-4 py-1 sm:px-7 sm:py-2 bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer'>Login</button>
          ) : (
            <div className='relative' ref={menuRef}>
              <button
                type='button'
                onClick={() => setMenuOpen((prev) => !prev)}
                className='flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-gray-300/20 hover:border-primary/50 transition cursor-pointer'
              >
                <span className='w-7 h-7 rounded-full bg-primary flex items-center justify-center text-sm font-semibold uppercase'>
                  {user.name?.[0] || 'U'}
                </span>
                <span className='hidden sm:inline text-sm font-medium max-w-28 truncate'>{user.name}</span>
              </button>

              {menuOpen && (
                <div className='absolute right-0 mt-2 w-48 rounded-xl bg-[#121216] border border-primary/25 shadow-xl py-1.5 text-sm'>
                  <div className='px-3.5 py-2 border-b border-white/10'>
                    <p className='font-medium truncate'>{user.name}</p>
                    <p className='text-xs text-gray-400 truncate'>{user.email}</p>
                  </div>
                  <button
                    type='button'
                    onClick={() => { setMenuOpen(false); navigate('/my-bookings') }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-primary/15 transition text-left cursor-pointer'
                  >
                    <TicketPlus className='w-4 h-4 text-primary' />
                    <span>My Bookings</span>
                  </button>
                  {(user.role === 'admin' || user.role === 'superadmin') && (
                    <button
                      type='button'
                      onClick={() => { setMenuOpen(false); navigate('/admin') }}
                      className='w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-primary/15 transition text-left cursor-pointer'
                    >
                      <ShieldCheckIcon className='w-4 h-4 text-primary' />
                      <span>Admin Panel</span>
                    </button>
                  )}
                  <button
                    type='button'
                    onClick={() => { setMenuOpen(false); logout() }}
                    className='w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-primary/15 text-red-400 transition text-left cursor-pointer'
                  >
                    <LogOutIcon className='w-4 h-4' />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          )
        }
        
      </div>

      <MenuIcon className='max-md:ml-4 md:hidden w-8 h-8 cursor-pointer' onClick={()=>{setIsOpen(!IsOpen)}} />
    </div>
  )
}

export default Navbar
