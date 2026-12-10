import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Loading from '../components/Loading'
import { ArrowRightIcon, ClockIcon, MapPinIcon, XIcon } from 'lucide-react'
import isoTimeFormat from '../lib/isoTimeFormat'
import BlurCircle from '../components/BlurCircle'
import toast from 'react-hot-toast'
import { useAppContext } from '../context/AppContext'
import { SEAT_TIERS, calculateSeatsTotal, getSeatPrice } from '../lib/seatPricing'

const MAX_SEATS = 5               // keep in sync with MAX_SEATS_PER_BOOKING in the server
const SEAT_REFRESH_MS = 15000     // how often seat availability is re-checked

const SeatLayout = () => {
  const groupRows = [["A", "B"], ["C", "D"], ["E", "F"], ["G", "H"], ["I", "J"]]
  const currency = import.meta.env.VITE_CURRENCY || '₹'

  const { id, date } = useParams()
  const [selectedSeats, setSelectedSeats] = useState([])
  const [selectedTime, setSelectedTime] = useState(null)
  const [show, setShow] = useState(null)
  const [occupiedSeats, setOccupiedSeats] = useState([])
  const [isBooking, setIsBooking] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const navigate = useNavigate()

  // Refs let the polling timer see current values and ignore stale responses
  const selectedSeatsRef = useRef([])
  selectedSeatsRef.current = selectedSeats
  const activeShowIdRef = useRef(null)

  const { axios, getToken, user, openAuthModal } = useAppContext()

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/api/show/${id}`)
      if (data.success) {
        setShow(data)
      } else {
        toast.error(data.message || 'Could not load this show')
        navigate('/movies')
      }
    } catch (error) {
      toast.error(error.message)
      navigate('/movies')
    }
  }

  // Keep current time updated so any showtime that passes while on the page is crossed out
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const handleTimeSelect = (item, isPassed) => {
    if (isPassed) {
      return toast.error('This showtime has already passed')
    }
    if (selectedTime?.showId === item.showId) return
    // Seats belong to ONE showtime: never carry them over to another one
    setSelectedTime(item)
    setSelectedSeats([])
    setOccupiedSeats([])
  }

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast("Please select time first")
    }
    if (new Date(selectedTime.time).getTime() <= nowMs) {
      return toast.error('This showtime has already passed. Please pick another timing.')
    }
    if (occupiedSeats.includes(seatId)) {
      return toast('This seat is already occupied')
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length >= MAX_SEATS) {
      return toast(`You can only select ${MAX_SEATS} seats`)
    }

    setSelectedSeats(prev => prev.includes(seatId) ? prev.filter(seat => seat !== seatId) : [...prev, seatId])
  }

  const renderSeats = (row, count = 9, isRecliner = false) => (
    <div key={row} className='flex gap-2 mt-2'>
      <div className='flex items-center justify-center gap-1.5 sm:gap-2'>
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}${i + 1}`
          const isOccupied = occupiedSeats.includes(seatId)
          const isSelected = selectedSeats.includes(seatId)
          const seatPrice = selectedTime?.showPrice != null
            ? `${currency}${getSeatPrice(selectedTime.showPrice, seatId)}`
            : ''

          return (
            <button
              key={seatId}
              type='button'
              onClick={() => handleSeatClick(seatId)}
              disabled={isOccupied}
              title={
                isOccupied
                  ? `${seatId} - Sold / Held (Not Available)`
                  : `${seatId}${seatPrice ? ` - ${seatPrice}` : ''}`
              }
              className={`relative flex items-center justify-center rounded border transition select-none shrink-0
                ${isRecliner ? 'h-9 w-11 rounded-lg' : 'h-8 w-8'}
                ${isOccupied
                  ? 'bg-white/10 border-white/25 cursor-not-allowed'
                  : isSelected
                    ? 'bg-primary border-primary text-white cursor-pointer shadow-sm shadow-primary/40'
                    : isRecliner
                      ? 'border-amber-400/60 bg-amber-400/5 text-amber-200 hover:bg-amber-400/15 cursor-pointer'
                      : 'border-primary/60 hover:bg-primary/15 cursor-pointer'
                }`}
            >
              {isOccupied ? (
                <XIcon className='w-4 h-4 text-white' strokeWidth={2.5} />
              ) : (
                <span className='text-[11px] font-medium'>{seatId}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )

  // silent = background refresh (no error toasts)
  const fetchOccupiedSeats = async (showId, silent = false) => {
    try {
      const { data } = await axios.get(`/api/booking/seats/${showId}`)

      if (activeShowIdRef.current !== showId) return

      if (!data.success) {
        if (!silent) toast.error(data.message)
        return
      }

      setOccupiedSeats(data.occupiedSeats)

      const lostSeats = selectedSeatsRef.current.filter(seat => data.occupiedSeats.includes(seat))
      if (lostSeats.length) {
        setSelectedSeats(prev => prev.filter(seat => !data.occupiedSeats.includes(seat)))
        toast.error(`Seat ${lostSeats.join(', ')} just got booked. Please pick another.`)
      }
    } catch (error) {
      if (!silent) toast.error(error.message)
    }
  }

  const bookTickets = async () => {
    if (isBooking) return
    if (!selectedTime || !selectedSeats.length) return toast.error('Please select a time and seats')
    if (new Date(selectedTime.time).getTime() <= Date.now()) {
      return toast.error('This showtime has already passed. Please select another timing.')
    }
    if (!user) {
      toast('Please sign in or register to book your seats')
      openAuthModal()
      return
    }

    setIsBooking(true)
    try {
      const { data } = await axios.post(
        '/api/booking/create',
        { showId: selectedTime.showId, selectedSeats },
        { headers: { Authorization: `Bearer ${await getToken()}` } }
      )

      if (data.success) {
        toast.success('Seats held for 10 minutes! Complete payment to confirm.')
        navigate(`/my-bookings?pay=${data.bookingId}`)
      } else {
        toast.error(data.message)
        await fetchOccupiedSeats(selectedTime.showId)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setIsBooking(false)
    }
  }

  useEffect(() => {
    getShow()
  }, [id])

  useEffect(() => {
    if (!selectedTime) return

    activeShowIdRef.current = selectedTime.showId
    fetchOccupiedSeats(selectedTime.showId)

    const timer = setInterval(() => fetchOccupiedSeats(selectedTime.showId, true), SEAT_REFRESH_MS)
    return () => clearInterval(timer)
  }, [selectedTime])

  const timings = show?.dateTime?.[date] ?? []
  const activeLocation =
    selectedTime?.theaterLocation ||
    timings[0]?.theaterLocation ||
    'ScreenPass Multiplex, Main City Center'
  const basePrice = selectedTime?.showPrice ?? timings[0]?.showPrice ?? null
  const totalAmount = basePrice != null ? calculateSeatsTotal(basePrice, selectedSeats) : 0

  const formatTierPrice = (extra) => {
    if (basePrice != null) return `${currency}${basePrice + extra}`
    return extra === 0 ? 'Base Price' : `+${currency}${extra}`
  }

  return show ? (
    <div className='flex flex-col md:flex-row px-4 sm:px-6 md:px-16 lg:px-40 py-24 md:py-30 gap-8 overflow-x-hidden'>

      {/* Left Sidebar (Desktop) / Top Card (Mobile): Timings & Theater Location */}
      <div className='w-full md:w-64 bg-primary/10 border border-primary/20 rounded-lg py-6 md:py-8 h-max md:sticky md:top-30 shrink-0'>
        <p className='text-lg font-semibold mx-5 md:mx-6'>Available Timings</p>
        <div className='flex items-start gap-2 mx-5 md:mx-6 mt-2 text-xs text-gray-300'>
          <MapPinIcon className='w-4 h-4 text-primary shrink-0 mt-0.5' />
          <span>{activeLocation}</span>
        </div>

        <div className='mt-4 md:mt-5 flex flex-wrap gap-2 px-5 md:px-0 md:flex-col md:gap-0 md:space-y-1'>
          {timings.length === 0 && (
            <p className='text-sm text-gray-400 md:mx-6'>No shows on this date</p>
          )}
          {timings.map((item) => {
            const isPassed = new Date(item.time).getTime() <= nowMs
            const isActive = selectedTime?.showId === item.showId
            return (
              <button
                key={item.showId}
                type='button'
                disabled={isPassed}
                onClick={() => handleTimeSelect(item, isPassed)}
                className={`flex items-center justify-between gap-3 px-3.5 py-2 md:px-6 md:py-2.5 rounded-md md:rounded-none md:w-full text-left transition ${
                  isPassed
                    ? 'opacity-45 line-through cursor-not-allowed bg-white/5 md:bg-transparent'
                    : isActive
                      ? 'bg-primary text-white cursor-pointer'
                      : 'bg-white/5 md:bg-transparent hover:bg-primary/20 cursor-pointer'
                }`}
              >
                <div className='flex items-center gap-2'>
                  <ClockIcon className='w-4 h-4 shrink-0' />
                  <p className='text-sm'>{isoTimeFormat(item.time)}</p>
                </div>
                {item.showPrice != null && (
                  <span className={`text-xs ${isActive && !isPassed ? 'text-white/90' : 'text-gray-400'}`}>
                    {currency}{item.showPrice}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Seat Layout */}
      <div className='relative flex-1 min-w-0 flex flex-col items-center'>
        <BlurCircle top="-100px" left="-100px" />
        <BlurCircle bottom="0" right="0" />

        <h1 className='text-xl sm:text-2xl font-semibold text-center'>{show.movie?.title || 'Select your seat'}</h1>
        <div className='flex items-center justify-center gap-1.5 text-xs sm:text-sm text-gray-300 mt-1 mb-6 text-center'>
          <MapPinIcon className='w-4 h-4 text-primary shrink-0' />
          <span>{activeLocation}</span>
        </div>

        {/* Curved Cinema Screen with Breathing Light Radiating from Inside */}
        <div className='relative flex flex-col items-center w-full max-w-xl mb-2 px-2'>
          <svg
            viewBox="0 0 585 95"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className='w-full h-auto animate-screen-breath'
          >
            <defs>
              <linearGradient id="screenGlowGradient" x1="292.5" y1="12" x2="292.5" y2="95" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F84565" stopOpacity="0.42" />
                <stop offset="45%" stopColor="#F84565" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#F84565" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="screenBarGradient" x1="0" y1="0" x2="585" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F84565" stopOpacity="0.35" />
                <stop offset="50%" stopColor="#FF9EB0" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#F84565" stopOpacity="0.35" />
              </linearGradient>
            </defs>

            {/* Curved light beam radiating from the inside edge of the screen */}
            <path
              d="M0 29 C175.5 12 404.724 12 585 29 L548 92 C392 75 193 75 37 92 Z"
              fill="url(#screenGlowGradient)"
            />

            {/* Exact curved screen arc */}
            <path
              d="M585 29V17C585 17 406.824 0 292.5 0C178.176 0 0 17 0 17V29C0 29 175.5 12 292.5 12C404.724 12 585 29 585 29Z"
              fill="url(#screenBarGradient)"
            />
          </svg>
          <p className='text-gray-400 text-[11px] sm:text-xs tracking-widest uppercase -mt-8 sm:-mt-10'>
            All eyes this way • Screen Side
          </p>
        </div>

        {/* Tier Prices (visible without selecting seats) & Seat Status Legend */}
        <div className='w-full max-w-2xl mt-6 space-y-3'>
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs'>
            {SEAT_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-lg px-3 py-2 border text-center ${
                  tier.name === 'Recliner'
                    ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                    : 'border-primary/25 bg-primary/10 text-gray-200'
                }`}
              >
                <p className='font-semibold'>{tier.name}</p>
                <p className='text-[11px] text-gray-400'>Rows {tier.rows.join(', ')}</p>
                <p className='text-sm font-semibold text-white mt-0.5'>{formatTierPrice(tier.extra)}</p>
              </div>
            ))}
          </div>

          <div className='flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-gray-300 pt-1'>
            <div className='flex items-center gap-2'>
              <span className='h-5 w-5 rounded border border-primary/60 inline-block' />
              <span>Available</span>
            </div>
            <div className='flex items-center gap-2'>
              <span className='h-5 w-5 rounded bg-primary border border-primary inline-block' />
              <span>Selected</span>
            </div>
            <div className='flex items-center gap-2'>
              <span className='h-5 w-5 rounded bg-white/10 border border-white/25 inline-flex items-center justify-center'>
                <XIcon className='w-3.5 h-3.5 text-white' strokeWidth={2.5} />
              </span>
              <span>Sold / Held (Not Available)</span>
            </div>
          </div>
        </div>

        <p className='sm:hidden text-[11px] text-gray-400 mt-5'>← Swipe horizontally to view all seats →</p>

        {/* Mobile-Friendly Scrollable Seat Map: Lowest (Front) -> Highest (Back Recliners) */}
        <div className='w-full overflow-x-auto no-scrollbar mt-4 sm:mt-8 pb-2'>
          <div className='min-w-max mx-auto flex flex-col items-center text-xs text-gray-300 px-2'>
            {/* Silver: Rows A-B */}
            <p className='text-[11px] uppercase tracking-wider text-gray-400 mb-1'>
              Silver • {formatTierPrice(0)}
            </p>
            <div className='flex flex-col gap-2 mb-6'>
              {groupRows[0].map(row => renderSeats(row))}
            </div>

            {/* Gold: Rows C-F */}
            <p className='text-[11px] uppercase tracking-wider text-gray-400 mb-1'>
              Gold • {formatTierPrice(50)}
            </p>
            <div className='grid grid-cols-2 gap-8 sm:gap-11 mb-6'>
              {groupRows.slice(1, 3).map((group, idx) => (
                <div key={idx}>
                  {group.map(row => renderSeats(row))}
                </div>
              ))}
            </div>

            {/* Platinum: Rows G-J */}
            <p className='text-[11px] uppercase tracking-wider text-gray-400 mb-1'>
              Platinum • {formatTierPrice(100)}
            </p>
            <div className='grid grid-cols-2 gap-8 sm:gap-11 mb-8'>
              {groupRows.slice(3).map((group, idx) => (
                <div key={idx}>
                  {group.map(row => renderSeats(row))}
                </div>
              ))}
            </div>

            {/* Recliners at the Back: Row R */}
            <div className='pt-4 border-t border-amber-400/20 flex flex-col items-center'>
              <p className='text-[11px] uppercase tracking-wider text-amber-300 mb-1'>
                Recliners (Luxury Back Row) • {formatTierPrice(200)}
              </p>
              {renderSeats("R", 8, true)}
            </div>
          </div>
        </div>

        {/* Selected Summary + Checkout */}
        {selectedSeats.length > 0 && (
          <div className='mt-6 px-5 py-3 rounded-xl bg-primary/10 border border-primary/25 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-sm'>
            <span>
              <span className='text-gray-400'>Seats:</span>{' '}
              <strong className='text-white'>{selectedSeats.join(', ')}</strong>
            </span>
            <span className='text-gray-500'>|</span>
            <span>
              <span className='text-gray-400'>Total:</span>{' '}
              <strong className='text-white text-base'>{currency}{totalAmount}</strong>
            </span>
          </div>
        )}

        <button
          onClick={bookTickets}
          disabled={isBooking}
          className='flex items-center gap-1 mt-6 px-10 py-3 text-sm bg-primary rounded-full hover:bg-primary-dull cursor-pointer active:scale-95 transition font-medium disabled:opacity-60 disabled:cursor-not-allowed'
        >
          {isBooking ? 'Processing...' : selectedSeats.length > 0 && basePrice != null ? `Proceed to checkout (${currency}${totalAmount})` : 'Proceed to checkout'}
          {!isBooking && <ArrowRightIcon strokeWidth={3} className='w-4 h-4' />}
        </button>
      </div>
    </div>
  ) : (<Loading />)
}

export default SeatLayout
