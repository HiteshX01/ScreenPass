import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClockIcon, CheckCircle2Icon, MapPinIcon, XIcon } from 'lucide-react'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import timeFormat from '../lib/timeFormat'
import { dateFormat } from '../lib/dateFormat'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'

const formatRemaining = (expiresAt, nowMs) => {
  if (!expiresAt) return null
  const diffSec = Math.max(0, Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000))
  const mins = Math.floor(diffSec / 60)
  const secs = diffSec % 60
  return {
    diffSec,
    label: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
  }
}

const MyBookings = () => {
  const { axios, getToken, user, authLoading, openAuthModal, image_base_url } = useAppContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const currency = import.meta.env.VITE_CURRENCY

  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [activePayBooking, setActivePayBooking] = useState(null)
  const [processingId, setProcessingId] = useState(null)

  const getMyBookings = async (silent = false) => {
    try {
      const { data } = await axios.get('/api/user/bookings', {
        headers: { Authorization: `Bearer ${await getToken()}` },
      })

      if (data.success) {
        setBookings(data.booking)
        const payId = searchParams.get('pay')
        if (payId) {
          const match = data.booking.find((b) => b._id === payId && !b.isPaid)
          if (match) setActivePayBooking(match)
          searchParams.delete('pay')
          setSearchParams(searchParams, { replace: true })
        }
      } else if (!silent) {
        toast.error(data.message)
      }
    } catch (error) {
      if (!silent) toast.error(error.response?.data?.message || error.message)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    if (authLoading) return
    if (user) {
      getMyBookings()
    } else {
      setIsLoading(false)
    }
  }, [user, authLoading])

  const hasUnpaid = bookings.some((item) => !item.isPaid)

  // Tick every second while any unpaid 10-minute hold is active
  useEffect(() => {
    if (!hasUnpaid) return
    const interval = setInterval(() => {
      const now = Date.now()
      setNowMs(now)

      const anyJustExpired = bookings.some(
        (b) => !b.isPaid && b.expiresAt && new Date(b.expiresAt).getTime() <= now
      )
      if (anyJustExpired) {
        getMyBookings(true)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [hasUnpaid, bookings])

  const handleConfirmPayment = async (bookingId) => {
    if (processingId) return
    setProcessingId(bookingId)
    try {
      const { data } = await axios.post(
        `/api/booking/confirm/${bookingId}`,
        {},
        { headers: { Authorization: `Bearer ${await getToken()}` } }
      )
      if (data.success) {
        toast.success(data.message || 'Payment confirmed!')
        setActivePayBooking(null)
        await getMyBookings(true)
      } else {
        toast.error(data.message)
        setActivePayBooking(null)
        await getMyBookings(true)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setProcessingId(null)
    }
  }

  const handleCancelHold = async (bookingId) => {
    if (processingId) return
    setProcessingId(bookingId)
    try {
      const { data } = await axios.delete(`/api/booking/cancel/${bookingId}`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      })
      if (data.success) {
        toast.success(data.message)
        if (activePayBooking?._id === bookingId) setActivePayBooking(null)
        await getMyBookings(true)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setProcessingId(null)
    }
  }

  const visibleBookings = bookings.filter((item) => item.show?.movie)

  if (isLoading || authLoading) return <Loading />

  if (!user) {
    return (
      <div className='relative px-6 md:px-16 lg:px-40 pt-36 min-h-[80vh] flex flex-col items-center justify-center text-center'>
        <BlurCircle top="100px" left="100px" />
        <h1 className='text-2xl font-semibold mb-2'>My Bookings</h1>
        <p className='text-gray-400 mb-6'>Please sign in to view your bookings and active seat holds.</p>
        <button
          onClick={() => openAuthModal()}
          className='px-7 py-2.5 bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer'
        >
          Login / Register
        </button>
      </div>
    )
  }

  const modalRemaining = activePayBooking
    ? formatRemaining(activePayBooking.expiresAt, nowMs)
    : null

  return (
    <div className='relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]'>
      <BlurCircle top="100px" left="100px" />
      <div>
        <BlurCircle bottom="0px" left="600px" />
      </div>
      <h1 className='text-lg font-semibold mb-4'>My Bookings</h1>
      {visibleBookings.length === 0 ? (
        <div className='text-center text-gray-400 mt-10'>
          <p>No bookings found</p>
        </div>
      ) : (
        visibleBookings.map((item) => {
          const remaining = !item.isPaid ? formatRemaining(item.expiresAt, nowMs) : null
          return (
            <div
              key={item._id}
              className='flex flex-col md:flex-row justify-between bg-primary/8 border border-primary/20 rounded-lg p-2 mt-4 max-w-3xl'
            >
              <div className='flex flex-col md:flex-row'>
                <img
                  src={image_base_url + item.show.movie.poster_path}
                  alt=""
                  className='md:max-w-45 aspect-video h-auto object-cover object-bottom rounded'
                />
                <div className='flex flex-col p-4'>
                  <p className='text-lg font-semibold'>{item.show.movie.title}</p>
                  <p className='text-gray-400 text-sm'>{timeFormat(item.show.movie.runtime)}</p>
                  <p className='flex items-center gap-1 text-gray-300 text-xs mt-1.5'>
                    <MapPinIcon className='w-3.5 h-3.5 text-primary shrink-0' />
                    <span>{item.show.theaterLocation || 'ScreenPass Multiplex, Main City Center'}</span>
                  </p>
                  <p className='text-gray-400 text-sm mt-auto pt-2'>
                    {item.show.showDateTime ? dateFormat(item.show.showDateTime) : 'Show time not available'}
                  </p>
                </div>
              </div>
              <div className='flex flex-col md:items-end md:text-right justify-between p-4'>
                <div className='flex flex-wrap items-center gap-3 mb-2'>
                  <p className='text-2xl font-semibold'>
                    {currency}{item.amount}
                  </p>
                  {item.isPaid ? (
                    <span className='inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-green-500/15 text-green-400 border border-green-500/30'>
                      <CheckCircle2Icon className='w-3.5 h-3.5' />
                      Paid
                    </span>
                  ) : (
                    <>
                      <button
                        type='button'
                        onClick={() => setActivePayBooking(item)}
                        className='bg-primary hover:bg-primary-dull transition px-4 py-1.5 text-sm rounded-full font-medium cursor-pointer'
                      >
                        Pay Now
                      </button>
                      <button
                        type='button'
                        disabled={processingId === item._id}
                        onClick={() => handleCancelHold(item._id)}
                        className='px-3 py-1.5 text-xs rounded-full border border-gray-600 text-gray-300 hover:border-red-400 hover:text-red-400 transition cursor-pointer'
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>

                {!item.isPaid && remaining && (
                  <p className='inline-flex items-center gap-1.5 text-xs text-amber-400 mb-2'>
                    <ClockIcon className='w-3.5 h-3.5' />
                    Hold expires in {remaining.label}
                  </p>
                )}

                <div className='text-sm'>
                  <p>
                    <span className='text-gray-400'>Total tickets:</span>{' '}
                    {item.bookedSeats?.length || 'Not available'}
                  </p>
                  <p>
                    <span className='text-gray-400'>Seat numbers:</span>{' '}
                    {item.bookedSeats?.join(', ') || 'Not available'}
                  </p>
                </div>
              </div>
            </div>
          )
        })
      )}

      {/* Simulated Payment Modal with 10-minute Hold Countdown */}
      {activePayBooking && (
        <div
          onClick={() => setActivePayBooking(null)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='relative w-full max-w-md rounded-2xl bg-[#121216] border border-primary/25 p-7 shadow-2xl'
          >
            <button
              type='button'
              onClick={() => setActivePayBooking(null)}
              className='absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer'
              aria-label='Close'
            >
              <XIcon className='w-5 h-5' />
            </button>

            <h2 className='text-xl font-semibold'>Complete Your Booking</h2>
            <p className='text-sm text-gray-400 mt-1'>
              Your seats are temporarily held. Confirm payment before the timer runs out.
            </p>

            <div className='mt-5 rounded-xl bg-primary/10 border border-primary/20 p-4 space-y-2 text-sm'>
              <p className='text-base font-semibold text-white'>
                {activePayBooking.show?.movie?.title}
              </p>
              <p className='flex items-center gap-1.5 text-gray-300 text-xs'>
                <MapPinIcon className='w-3.5 h-3.5 text-primary shrink-0' />
                <span>{activePayBooking.show?.theaterLocation || 'ScreenPass Multiplex, Main City Center'}</span>
              </p>
              <p className='text-gray-300'>
                <span className='text-gray-400'>Showtime:</span>{' '}
                {activePayBooking.show?.showDateTime
                  ? dateFormat(activePayBooking.show.showDateTime)
                  : 'N/A'}
              </p>
              <p className='text-gray-300'>
                <span className='text-gray-400'>Seats:</span>{' '}
                {activePayBooking.bookedSeats?.join(', ')}
              </p>
              <div className='flex items-center justify-between pt-2 border-t border-white/10'>
                <span className='text-gray-400'>Total Amount</span>
                <span className='text-xl font-semibold text-white'>
                  {currency}{activePayBooking.amount}
                </span>
              </div>
            </div>

            {modalRemaining && (
              <div className='flex items-center justify-center gap-2 mt-4 text-sm text-amber-400'>
                <ClockIcon className='w-4 h-4' />
                <span>Time remaining: {modalRemaining.label}</span>
              </div>
            )}

            <div className='flex gap-3 mt-6'>
              <button
                type='button'
                disabled={processingId === activePayBooking._id}
                onClick={() => handleCancelHold(activePayBooking._id)}
                className='flex-1 py-2.5 rounded-full border border-gray-600 text-gray-300 hover:border-red-400 hover:text-red-400 text-sm font-medium transition cursor-pointer disabled:opacity-50'
              >
                Cancel Hold
              </button>
              <button
                type='button'
                disabled={processingId === activePayBooking._id}
                onClick={() => handleConfirmPayment(activePayBooking._id)}
                className='flex-1 py-2.5 rounded-full bg-primary hover:bg-primary-dull text-white text-sm font-medium transition cursor-pointer disabled:opacity-50'
              >
                {processingId === activePayBooking._id ? 'Confirming...' : 'Confirm & Pay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyBookings
