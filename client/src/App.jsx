import React from 'react'
import Navbar from './components/Navbar'
import { Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Movies from './pages/Movies'
import MovieDetails from './pages/MovieDetails'
import SeatLayout from './pages/SeatLayout'
import MyBookings from './pages/MyBookings'
import Favorite from './pages/Favorite'
import {Toaster} from 'react-hot-toast'
import Footer from './components/Footer'
import Layout from './pages/admin/Layout'
import Dashboard from './pages/admin/Dashboard'
import AddShows from './pages/admin/AddShows'
import ListShows from './pages/admin/ListShows'
import ListBookings from './pages/admin/ListBookings'
import { useAppContext } from './context/AppContext'
import Loading from './components/Loading'
import AuthModal from './components/AuthModal'
import AdminLogin from './components/AdminLogin'
import ManageAdmins from './pages/admin/ManageAdmins'



const App = () => {
  const isAdminRoute = useLocation().pathname.startsWith('/admin')

  const { user, authLoading } = useAppContext()
  const isAdminOrSuper = user && (user.role === 'admin' || user.role === 'superadmin')
  return (
    <>
      <Toaster/>
      <AuthModal/>
      {!isAdminRoute && <Navbar/>}
      <Routes>
        <Route path='/' element={<Home/>}  />
        <Route path='/movies' element={<Movies/>}  />
        <Route path='/movies/:id' element={<MovieDetails/>} />
        <Route path='/movies/:id/:date' element={<SeatLayout/>} />
        <Route path='/my-bookings' element={<MyBookings/>} />
        <Route path='/loading/:nextUrl' element={<Loading/>} />
        <Route path='/favorite' element={<Favorite/>} />
        <Route path='/admin/*' element={
          authLoading ? <Loading /> : (isAdminOrSuper ? <Layout /> : <AdminLogin />)
        } >
          <Route index element = {<Dashboard/>} />
          {/* <Route path='dashboard' element = {<Dashboard/>} /> */}
          <Route path='add-shows' element={<AddShows/>} />
          <Route path='list-shows' element={<ListShows/>} />
          <Route path='list-bookings' element={<ListBookings/>} />
          <Route path='manage-admins' element={<ManageAdmins/>} />
        </Route>
      </Routes>
      {!isAdminRoute && <Footer/>}
    </>
  )
}

export default App
