import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import { Routes, Route, Navigate } from 'react-router-dom'
import Orders from './pages/Orders'
import { useState } from 'react'
import Login from './components/Login'
import { ToastContainer } from 'react-toastify';
import { useEffect } from 'react'
import { NotificationProvider } from './context/NotificationContext'
import Caisse from './pages/Caisse'
import Printer from './pages/Printer'

export const backendUrl = import.meta.env.VITE_BACKEND_URL
export const currency = 'MAD :'

const App = () => {

  const [token, setToken] = useState(localStorage.getItem('barman_token') ? localStorage.getItem('barman_token') : '');

  useEffect(() => {
    localStorage.setItem('barman_token', token)

    const timer = setInterval(() => {
      try {
        if (token) {
          const { exp } = JSON.parse(atob(token.split('.')[1]))
          if (Date.now() > exp * 1000) {
            localStorage.removeItem('barman_token')
            setToken('')
          }
        }
      } catch { }
    }, 3000)
    return () => clearInterval(timer)
  }, [token])


  return (
    <NotificationProvider token={token}>
      <div className='bg-gray-50 min-h-screen'>
        <ToastContainer />
        {
          token === ""
            ? <Login setToken={setToken} />
            :
            <>
              <Navbar setToken={setToken} token={token} />
              <hr />
              <div className='flex w-full'>
                <Sidebar token={token} />
              <div className='w-[70%] mx-auto ml-[max(5vw,25px)] my-8 text-gray-600 text-base'>
                <Routes>
                  <Route path='/orders' element={<Orders token={token} />} />
                  <Route path='/caisse' element={<Caisse token={token} />} />
                  <Route path='/printer' element={<Printer token={token} />} />
                  <Route path='*' element={<Navigate to='/orders' replace />} />
                </Routes>
              </div>
            </div>
          </>

      }
    </div>
    </NotificationProvider>
  )
}

export default App
