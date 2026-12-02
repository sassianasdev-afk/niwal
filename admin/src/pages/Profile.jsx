import { useEffect, useState } from 'react'
import axios from 'axios'
import { backendUrl } from '../App'
import { toast } from 'react-toastify'

const Profile = ({ token }) => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const fetchProfile = async () => {
    if (!token) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await axios.post(
        backendUrl + '/api/admin/profile',
        {},
        { headers: { token } }
      )

      if (response.data.success) {
        setName(response.data.admin?.name || '')
        setEmail(response.data.admin?.email || '')
      } else {
        toast.error(response.data.message || 'Erreur lors du chargement du profil')
      }
    } catch (error) {
      console.error('Profile fetch error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [token])

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    if (password && password !== confirmPassword) {
      toast.error('Les deux mots de passe ne correspondent pas')
      return
    }

    try {
      setSaving(true)

      const body = { name, email }
      if (password) body.password = password

      const response = await axios.post(
        backendUrl + '/api/admin/update',
        body,
        { headers: { token } }
      )

      if (response.data.success) {
        toast.success(response.data.message || 'Informations mises à jour')
        if (response.data.admin) {
          setName(response.data.admin.name || '')
          setEmail(response.data.admin.email || '')
        }
        setPassword('')
        setConfirmPassword('')
      } else {
        toast.error(response.data.message || 'Erreur lors de la mise à jour')
      }
    } catch (error) {
      console.error('Profile update error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setSaving(false)
    }
  }

  const initial = (name || email || 'A').trim().charAt(0).toUpperCase()

  if (loading) {
    return <div className='p-10 text-center text-gray-500'>Chargement...</div>
  }

  return (
    <div className='w-full max-w-2xl'>
      <div className='flex items-center gap-4 mb-6'>
        <h3 className='text-xl font-semibold'>Mon profil</h3>
        <button
          onClick={fetchProfile}
          className='px-4 py-2 bg-brown-900 text-white font-medium rounded hover:bg-brown-800 transition'
        >
          🔄 Refresh
        </button>
      </div>

      {/* Big, mobile-friendly header card */}
      <div className='flex items-center gap-4 bg-white border-2 border-gray-200 rounded-xl p-4 sm:p-5 shadow-sm mb-6'>
        <div className='w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full bg-brown-900 text-white flex items-center justify-center text-2xl font-bold'>
          {initial}
        </div>
        <div className='min-w-0'>
          <p className='text-base sm:text-lg font-semibold text-gray-800 truncate'>{name || 'Admin'}</p>
          <p className='text-sm text-gray-500 truncate'>{email || '-'}</p>
          <p className='text-xs text-green-700 mt-1'>Connecté en tant qu'administrateur</p>
        </div>
      </div>

      <form
        onSubmit={onSubmitHandler}
        className='bg-white border-2 border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm'
      >
        <h4 className='text-lg font-semibold mb-4'>Informations personnelles</h4>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <div>
            <p className='text-sm mb-1'>Nom</p>
            <input
              onChange={(e) => setName(e.target.value)}
              value={name}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='text'
              placeholder='Votre nom'
              autoComplete='name'
              required
            />
          </div>

          <div>
            <p className='text-sm mb-1'>Adresse e-mail</p>
            <input
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='email'
              placeholder='votre@email.com'
              autoComplete='email'
              required
            />
          </div>
        </div>

        <hr className='my-6 border-gray-100' />

        <h4 className='text-lg font-semibold mb-1'>Changer le mot de passe</h4>
        <p className='text-xs text-gray-500 mb-4'>
          Laissez vide si vous ne voulez pas changer le mot de passe. L'ancien mot de passe n'est pas demandé.
        </p>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <div>
            <p className='text-sm mb-1'>Nouveau mot de passe</p>
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='password'
              placeholder='8 caractères minimum'
              autoComplete='new-password'
              minLength={8}
            />
          </div>

          <div>
            <p className='text-sm mb-1'>Confirmer le mot de passe</p>
            <input
              onChange={(e) => setConfirmPassword(e.target.value)}
              value={confirmPassword}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='password'
              placeholder='Répétez le mot de passe'
              autoComplete='new-password'
              minLength={8}
            />
          </div>
        </div>

        <div className='flex flex-col sm:flex-row sm:items-center gap-3 mt-6'>
          <button
            type='submit'
            disabled={saving}
            className='w-full sm:w-auto px-6 py-2.5 rounded-md text-white bg-brown-900 hover:bg-brown-800 transition disabled:opacity-50'
          >
            {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </button>
          <p className='text-xs text-gray-500'>Aucun ancien mot de passe n'est requis.</p>
        </div>
      </form>
    </div>
  )
}

export default Profile
