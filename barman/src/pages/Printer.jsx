import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { backendUrl } from '../App'
import { assets } from '../assets/admin_assets/assets'

const defaultConfig = {
  ip: '',
  pdvName: 'EspressoShot',
  wifiCode: 'ESPRESSO2026',
  logo: '',
  paperWidth: 80,
}

const Printer = ({ token }) => {
  const [config, setConfig] = useState(defaultConfig)
  const [barmanName, setBarmanName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [checking, setChecking] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [resettingLogo, setResettingLogo] = useState(false)
  const logoInputRef = useRef(null)

  const fetchConfig = async () => {
    if (!token) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const [configResponse, meResponse] = await Promise.all([
        axios.get(backendUrl + '/api/printer/config', { headers: { token } }),
        axios.post(backendUrl + '/api/barman/me', {}, { headers: { token } }),
      ])

      if (configResponse.data.success) {
        setConfig({ ...defaultConfig, ...(configResponse.data.config || {}) })
      } else {
        toast.error(configResponse.data.message || 'Erreur lors du chargement')
      }

      if (meResponse.data.success) {
        setBarmanName(meResponse.data.barman?.name || '')
      }
    } catch (error) {
      console.error('Printer config fetch error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchConfig()
  }, [token])

  const onChange = (field) => (e) => {
    setConfig((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      const response = await axios.post(
        backendUrl + '/api/printer/config',
        config,
        { headers: { token } }
      )

      if (response.data.success) {
        toast.success(response.data.message || 'Paramètres enregistrés')
        setConfig({ ...defaultConfig, ...(response.data.config || {}) })
      } else {
        toast.error(response.data.message || "Erreur lors de l'enregistrement")
      }
    } catch (error) {
      console.error('Printer config save error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setSaving(false)
    }
  }

  const waitForJob = async (jobId) => {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500))

      try {
        const response = await axios.get(
          backendUrl + `/api/printer/job/${jobId}`,
          { headers: { token } }
        )

        if (response.data.success && response.data.status === 'done') {
          toast.success('Ticket imprimé ✅')
          return
        }

        if (response.data.success && response.data.status === 'error') {
          toast.error(response.data.error || "L'imprimante n'a pas pu imprimer")
          return
        }
      } catch (error) {
        // keep polling
      }
    }

    toast.info("Le ticket est toujours en attente. Vérifiez le PC de l'agent d'impression.")
  }

  const onTestHandler = async () => {
    try {
      setTesting(true)
      const response = await axios.post(
        backendUrl + '/api/printer/test',
        {},
        { headers: { token } }
      )

      if (response.data.success) {
        toast.success(response.data.message || 'Ticket de test envoyé')

        if (response.data.jobId) {
          await waitForJob(response.data.jobId)
        }
      } else {
        toast.error(response.data.message || "Impossible d'imprimer le ticket de test")
      }
    } catch (error) {
      console.error('Printer test error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setTesting(false)
    }
  }

  const onCheckHandler = async () => {
    try {
      setChecking(true)
      const response = await axios.get(backendUrl + '/api/printer/check', { headers: { token } })

      if (response.data.success) {
        toast.success(response.data.message || 'Imprimante joignable')
      } else {
        toast.error(response.data.message || 'Imprimante non joignable')
      }
    } catch (error) {
      console.error('Printer check error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setChecking(false)
    }
  }

  const onLogoChange = (e) => {
    setLogoFile(e.target.files?.[0] || null)
  }

  const uploadLogoHandler = async () => {
    if (!logoFile) {
      toast.error('Veuillez choisir une image')
      return
    }

    try {
      setUploadingLogo(true)
      const formData = new FormData()
      formData.append('logo', logoFile)

      const response = await axios.post(
        backendUrl + '/api/printer/logo',
        formData,
        { headers: { token } }
      )

      if (response.data.success) {
        toast.success(response.data.message || 'Logo mis à jour')
        setConfig((prev) => ({ ...prev, ...(response.data.config || {}) }))
        setLogoFile(null)
        if (logoInputRef.current) logoInputRef.current.value = ''
      } else {
        toast.error(response.data.message || 'Upload impossible')
      }
    } catch (error) {
      console.error('Printer logo upload error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setUploadingLogo(false)
    }
  }

  const resetLogoHandler = async () => {
    try {
      setResettingLogo(true)
      const response = await axios.post(
        backendUrl + '/api/printer/logo/reset',
        {},
        { headers: { token } }
      )

      if (response.data.success) {
        toast.success(response.data.message || 'Logo par défaut rétabli')
        setConfig((prev) => ({ ...prev, ...(response.data.config || {}) }))
      } else {
        toast.error(response.data.message || 'Réinitialisation impossible')
      }
    } catch (error) {
      console.error('Printer logo reset error:', error)
      toast.error(error.message || 'Erreur de connexion au serveur')
    } finally {
      setResettingLogo(false)
    }
  }

  if (loading) {
    return <div className='p-10 text-center text-gray-500'>Chargement...</div>
  }

  return (
    <div className='w-full max-w-3xl'>
      <div className='flex items-center gap-4 mb-2'>
        <h3 className='text-xl font-semibold'>Imprimante</h3>
        <button
          onClick={fetchConfig}
          className='px-4 py-2 bg-brown-900 text-white font-medium rounded hover:bg-brown-800 transition'
        >
          🔄 Refresh
        </button>
      </div>
      <p className='text-sm text-gray-500 mb-2'>
        Imprimante thermique ESC/POS (58/80 mm) connectée au réseau. Le ticket est envoyé à
        l'adresse IP de l'imprimante sur le port 9100.
      </p>
      {config.mode === 'agent' && (
        <p className='text-xs text-amber-700 mb-2'>
          Mode agent : le PC du café doit faire tourner l'agent d'impression.
        </p>
      )}
      <div className='mb-4' />

      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        <form
          onSubmit={onSubmitHandler}
          className='bg-white border-2 border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm'
        >
          <h4 className='text-lg font-semibold mb-4'>Paramètres</h4>

          <div className='mb-4'>
            <p className='text-sm mb-1'>Adresse IP de l'imprimante</p>
            <input
              onChange={onChange('ip')}
              value={config.ip}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='text'
              placeholder='ex: 192.168.1.50'
              autoComplete='off'
            />
          </div>

          <div className='mb-4'>
            <p className='text-sm mb-1'>Nom du PDV</p>
            <input
              onChange={onChange('pdvName')}
              value={config.pdvName}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='text'
              placeholder='EspressoShot'
            />
          </div>

          <div className='mb-6'>
            <p className='text-sm mb-1'>Largeur du papier</p>
            <select
              onChange={onChange('paperWidth')}
              value={config.paperWidth}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
            >
              <option value={80}>80 mm (WD8270 / standard)</option>
              <option value={58}>58 mm</option>
            </select>
          </div>

          <div className='mb-6'>
            <p className='text-sm mb-1'>Code WiFi (affiché en bas du ticket)</p>
            <input
              onChange={onChange('wifiCode')}
              value={config.wifiCode}
              className='rounded-md w-full px-3 py-2 border border-gray-300'
              type='text'
              placeholder='ESPRESSO2026'
            />
          </div>

          <div className='flex flex-col gap-3'>
            <button
              type='submit'
              disabled={saving}
              className='w-full sm:w-auto px-6 py-2.5 rounded-md text-white bg-brown-900 hover:bg-brown-800 transition disabled:opacity-50'
            >
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button
              type='button'
              onClick={onTestHandler}
              disabled={testing}
              className='w-full sm:w-auto px-6 py-2.5 rounded-md text-brown-900 border-2 border-brown-900 hover:bg-amber-50 transition disabled:opacity-50'
            >
              {testing ? 'Impression...' : '🖨️ Tester'}
            </button>
            <button
              type='button'
              onClick={onCheckHandler}
              disabled={checking}
              className='w-full sm:w-auto px-6 py-2.5 rounded-md text-brown-900 border-2 border-brown-900 hover:bg-amber-50 transition disabled:opacity-50'
            >
              {checking ? 'Vérification...' : '🔌 Tester la connexion'}
            </button>
          </div>
        </form>

        <div className='bg-white border-2 border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm'>
          <h4 className='text-lg font-semibold mb-4'>Logo du ticket</h4>

          <div className='flex items-center gap-4 mb-6'>
            <div className='w-24 h-16 shrink-0 border border-gray-200 rounded bg-gray-50 flex items-center justify-center overflow-hidden'>
              <img
                src={config.logo || assets.logo}
                alt='Logo'
                className='max-w-full max-h-full object-contain'
              />
            </div>

            <div className='flex-1 min-w-0'>
              <input
                ref={logoInputRef}
                type='file'
                accept='image/*'
                onChange={onLogoChange}
                className='block w-full text-xs text-gray-600'
              />
              <p className='text-[11px] text-gray-500 mt-1'>PNG/JPG, max 2 Mo</p>
              <div className='flex flex-wrap gap-2 mt-2'>
                <button
                  type='button'
                  onClick={uploadLogoHandler}
                  disabled={!logoFile || uploadingLogo}
                  className='px-3 py-1.5 rounded text-xs text-white bg-brown-900 hover:bg-brown-800 transition disabled:opacity-50'
                >
                  {uploadingLogo ? 'Envoi...' : 'Téléverser le logo'}
                </button>
                {config.logo && (
                  <button
                    type='button'
                    onClick={resetLogoHandler}
                    disabled={resettingLogo}
                    className='px-3 py-1.5 rounded text-xs text-brown-900 border border-brown-900 hover:bg-amber-50 transition disabled:opacity-50'
                  >
                    {resettingLogo ? '...' : 'Logo par défaut'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <h4 className='text-lg font-semibold mb-4'>Aperçu du ticket</h4>

          <div className='mx-auto w-[260px] bg-white border border-dashed border-gray-300 p-4 text-center font-mono text-[11px] leading-5 text-gray-800'>
            <img
              src={config.logo || assets.logo}
              alt='Logo du ticket'
              className='mx-auto max-h-16 mb-2 object-contain'
            />
            <p className='text-lg font-bold'>{config.pdvName || 'EspressoShot'}</p>
            <p className='mt-2'>Serveur : {barmanName || '-'}</p>
            <p>Table : 1</p>
            <div className='my-2 border-t border-dashed border-gray-400' />
            <div className='flex justify-between'>
              <span>Espresso x 1</span>
              <span>9.00 DH</span>
            </div>
            <div className='my-2 border-t border-dashed border-gray-400' />
            <div className='flex justify-between font-bold'>
              <span>TOTAL</span>
              <span>9.00 DH</span>
            </div>
            <div className='my-2 border-t border-dashed border-gray-400' />
            <p className='font-bold'>Code WiFi : {config.wifiCode || '-'}</p>
          </div>

          <p className='text-xs text-gray-500 mt-4 text-center'>
            L'image est imprimée en haut, puis le nom du PDV et le nom du serveur connecté.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Printer
