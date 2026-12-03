#!/usr/bin/env node
/**
 * Niwal local print agent.
 *
 * Runs on the cafe PC (same Wi-Fi/LAN as the thermal printer).
 * It polls the cloud backend for queued tickets and sends them to the
 * printer with raw ESC/POS over TCP (port 9100).
 *
 * Configuration: edit `config.json` next to this file, or use env vars:
 *   BACKEND_URL, PRINT_AGENT_KEY, PRINTER_IP, PRINTER_PORT, POLL_MS
 *
 * Run:  node agent.mjs
 */
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

const readConfigFile = () => {
  const file = path.join(here, 'config.json')
  if (!fs.existsSync(file)) return {}
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    console.error(`config.json invalide : ${error.message}`)
    process.exit(1)
  }
}

const fileConfig = readConfigFile()
const pick = (envName, fileKey, fallback = '') =>
  process.env[envName] ?? fileConfig[fileKey] ?? fallback

const BACKEND_URL = String(pick('BACKEND_URL', 'backendUrl')).replace(/\/+$/, '')
const AGENT_KEY = String(pick('PRINT_AGENT_KEY', 'agentKey')).trim()
const PRINTER_IP = String(pick('PRINTER_IP', 'printerIp')).trim()
const PRINTER_PORT = Number(pick('PRINTER_PORT', 'printerPort', 9100)) || 9100
const POLL_MS = Math.max(1000, Number(pick('POLL_MS', 'pollMs', 5000)) || 5000)
const AGENT_HOST = String(pick('AGENT_HOST', 'host', os.hostname()))

const log = (...args) => console.log(new Date().toLocaleTimeString('fr-FR'), ...args)

if (!BACKEND_URL) {
  console.error("BACKEND_URL manquant (ex: https://niwalserverjs.vercel.app)")
  process.exit(1)
}
if (!AGENT_KEY || AGENT_KEY === 'CHANGE_ME') {
  console.error("PRINT_AGENT_KEY manquant. Mets la même valeur que sur Vercel dans config.json.")
  process.exit(1)
}
if (!PRINTER_IP) {
  console.warn("⚠  PRINTER_IP vide : l'IP enregistrée dans la page Imprimante du site sera utilisée.")
}

const request = async (endpoint, options = {}) => {
  const response = await fetch(`${BACKEND_URL}${endpoint}`, {
    ...options,
    headers: {
      'x-print-agent-key': AGENT_KEY,
      'x-print-agent-host': AGENT_HOST,
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  })

  const raw = await response.text()
  let data
  try {
    data = raw ? JSON.parse(raw) : {}
  } catch {
    data = { raw }
  }

  if (!response.ok) {
    throw new Error(`${response.status} ${data.message || raw || 'Erreur backend'}`)
  }
  return data
}

const sendToPrinter = (ip, port, buffer) => {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket()
    let settled = false

    const finish = (error) => {
      if (settled) return
      settled = true
      try { socket.destroy() } catch {}
      if (error) reject(error)
      else resolve()
    }

    socket.setTimeout(15000)
    socket.once('connect', () => {
      socket.end(buffer, () => finish())
    })
    socket.once('timeout', () =>
      finish(new Error(`Imprimante injoignable ${ip}:${port} (délai dépassé)`))
    )
    socket.once('error', (error) =>
      finish(new Error(`Imprimante injoignable ${ip}:${port} : ${error.message}`))
    )

    socket.connect(port, ip)
  })
}

const report = async (jobId, success, error) => {
  try {
    await request(`/api/print-agent/jobs/${jobId}/result`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(success ? { success: true } : { success: false, error }),
    })
  } catch (reportError) {
    console.error(`   ↳ impossible de rapporter le résultat : ${reportError.message}`)
  }
}

const processJobs = async () => {
  const data = await request('/api/print-agent/jobs')
  const jobs = data.jobs || []

  for (const job of jobs) {
    const ip = String(job.ip || PRINTER_IP || '').trim()
    const port = Number(job.port) || PRINTER_PORT

    try {
      if (!ip) throw new Error("Adresse IP de l'imprimante non configurée")
      const payload = Buffer.from(job.payload || '', 'base64')
      if (payload.length === 0) throw new Error('Ticket vide')

      log(`🖨  impression ticket ${job.id} → ${ip}:${port}`)
      await sendToPrinter(ip, port, payload)
      await report(job.id, true)
      log('   ✅ imprimé')
    } catch (error) {
      console.error(`   ❌ échec ticket ${job.id} : ${error.message}`)
      await report(job.id, false, error.message)
    }
  }
}

let running = true
process.on('SIGINT', () => { running = false; log('Arrêt demandé...'); process.exit(0) })
process.on('SIGTERM', () => { running = false; process.exit(0) })

const main = async () => {
  log(`Agent Niwal démarré → ${BACKEND_URL}`)
  log(`Imprimante : ${PRINTER_IP || '(IP du site)'}:${PRINTER_PORT} | poll ${POLL_MS} ms`)
  log('Laisse cette fenêtre ouverte. Ctrl+C pour arrêter.')

  while (running) {
    try {
      await processJobs()
    } catch (error) {
      console.error(`⚠  ${error.message}`)
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS))
  }
}

main()
