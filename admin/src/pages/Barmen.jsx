import { useEffect, useState } from 'react'
import axios from 'axios'
import { backendUrl } from '../App'
import { toast } from 'react-toastify'
import { assets } from '../assets/admin_assets/assets'

const Barmen = ({ token }) => {
  const [barmans, setBarmans] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [editingId, setEditingId] = useState(null)

  const isEditing = Boolean(editingId)

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setEmail('')
    setPassword('')
  }

  const fetchBarmans = async () => {
    if (!token) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await axios.post(backendUrl + '/api/barman/list', {}, { headers: { token } })

      if (response.data.success) {
        setBarmans(response.data.barmans || [])
      } else {
        toast.error(response.data.message || 'Erreur lors du chargement des barmans')
      }
    } catch (error) {
      console.error('Barmen fetch error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBarmans()
  }, [token])

  const submitHandler = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)

      const url = isEditing ? '/api/barman/update' : '/api/barman/add'
      const body = isEditing
        ? { id: editingId, name, email }
        : { name, email, password }

      if (isEditing && password) body.password = password

      const response = await axios.post(backendUrl + url, body, { headers: { token } })

      if (response.data.success) {
        toast.success(response.data.message || (isEditing ? 'Barman mis à jour' : 'Barman créé avec succès'))
        resetForm()
        await fetchBarmans()
      } else {
        toast.error(response.data.message || 'Erreur lors de l\'enregistrement')
      }
    } catch (error) {
      console.error('Barman save error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (barman) => {
    setEditingId(barman._id)
    setName(barman.name || '')
    setEmail(barman.email || '')
    setPassword('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteHandler = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce barman ?')) return

    try {
      const response = await axios.post(
        backendUrl + '/api/barman/delete',
        { id },
        { headers: { token } }
      )

      if (response.data.success) {
        toast.success(response.data.message || 'Barman supprimé')
        if (editingId === id) resetForm()
        await fetchBarmans()
      } else {
        toast.error(response.data.message || 'Erreur lors de la suppression')
      }
    } catch (error) {
      console.error('Barman delete error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    }
  }

  return (
    <div>
      <div className='flex flex-wrap items-center gap-4 mb-6'>
        <h3 className='text-xl font-semibold'>Gestion des barmans</h3>
        <button
          onClick={fetchBarmans}
          className='px-4 py-2 bg-brown-900 text-white font-medium rounded hover:bg-brown-800 transition'
        >
          🔄 Refresh
        </button>
      </div>

      <p className='text-sm text-gray-500 mb-4'>
        Créez un compte barman. Il pourra se connecter à son panneau pour voir les commandes et la caisse uniquement.
      </p>

      <div className='grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-6'>
        {/* Add / edit form */}
        <form
          onSubmit={submitHandler}
          className='bg-white border-2 border-gray-200 rounded-xl p-4 sm:p-5 shadow-sm h-fit'
        >
          <div className='flex items-center justify-between gap-3 mb-4'>
            <h4 className='text-lg font-semibold'>
              {isEditing ? 'Modifier le barman' : 'Ajouter un barman'}
            </h4>
            {isEditing && (
              <button
                type='button'
                onClick={resetForm}
                className='text-xs text-gray-500 hover:text-red-600 underline'
              >
                Annuler
              </button>
            )}
          </div>

          <div className='mb-3'>
            <p className='text-sm mb-1'>Nom</p>
            <input
              onChange={(e) => setName(e.target.value)}
              value={name}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='text'
              placeholder='Nom du barman'
              autoComplete='name'
              required
            />
          </div>

          <div className='mb-3'>
            <p className='text-sm mb-1'>Adresse e-mail</p>
            <input
              onChange={(e) => setEmail(e.target.value)}
              value={email}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='email'
              placeholder='barman@email.com'
              autoComplete='email'
              required
            />
          </div>

          <div className='mb-4'>
            <p className='text-sm mb-1'>
              {isEditing ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe'}
            </p>
            <input
              onChange={(e) => setPassword(e.target.value)}
              value={password}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='password'
              placeholder={isEditing ? 'Laisser vide pour ne pas changer' : '8 caractères minimum'}
              autoComplete='new-password'
              minLength={8}
              required={!isEditing}
            />
            {isEditing && (
              <p className='text-xs text-gray-500 mt-1'>
                Aucun ancien mot de passe n'est requis.
              </p>
            )}
          </div>

          <button
            type='submit'
            disabled={saving}
            className='w-full px-4 py-2 rounded-md text-white bg-brown-900 hover:bg-brown-800 transition disabled:opacity-50'
          >
            {saving ? 'Enregistrement...' : isEditing ? 'Enregistrer les modifications' : 'Créer le barman'}
          </button>
        </form>

        {/* Barman list */}
        <div className='bg-white border-2 border-gray-200 rounded-xl overflow-hidden'>
          <div className='px-5 py-4 border-b border-gray-100 flex items-center gap-3'>
            <img className='w-5 h-5' src={assets.order_icon} alt='' />
            <h4 className='text-lg font-semibold'>Liste des barmans</h4>
          </div>

          {loading ? (
            <div className='p-10 text-center text-gray-500'>Chargement...</div>
          ) : barmans.length === 0 ? (
            <div className='p-10 text-center text-gray-500'>Aucun barman pour le moment</div>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead className='bg-brown-900 text-white'>
                  <tr>
                    <th className='text-left px-4 py-3 font-semibold'>Nom</th>
                    <th className='text-left px-4 py-3 font-semibold'>Email</th>
                    <th className='text-right px-4 py-3 font-semibold'>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {barmans.map((barman) => (
                    <tr key={barman._id} className='border-b border-gray-100 hover:bg-amber-50'>
                      <td className='px-4 py-3 font-medium text-gray-800'>{barman.name}</td>
                      <td className='px-4 py-3'>{barman.email}</td>
                      <td className='px-4 py-3'>
                        <div className='flex justify-end gap-2'>
                          <button
                            onClick={() => startEdit(barman)}
                            className='text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200 whitespace-nowrap'
                          >
                            ✏️ Modifier
                          </button>
                          <button
                            onClick={() => deleteHandler(barman._id)}
                            className='text-xs bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 whitespace-nowrap'
                          >
                            🗑️ Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Barmen
