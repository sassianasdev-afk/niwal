import fs from 'node:fs'
import path from 'node:path'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import pngjs from 'pngjs'

const { PNG } = pngjs
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LOGO_PATH = path.join(__dirname, '..', 'assets', 'logo.png')

// 58mm thermal paper = 384 printable dots at 203dpi, roughly 32 characters (Font A)
const PAPER_WIDTH_DOTS = 384
const CHARS_PER_LINE = 32

const ESC = 0x1b
const GS = 0x1d

const CMD = {
  init: Buffer.from([ESC, 0x40]),
  codepage: Buffer.from([ESC, 0x74, 16]), // CP1252
  alignLeft: Buffer.from([ESC, 0x61, 0]),
  alignCenter: Buffer.from([ESC, 0x61, 1]),
  boldOn: Buffer.from([ESC, 0x45, 1]),
  boldOff: Buffer.from([ESC, 0x45, 0]),
  doubleOn: Buffer.from([GS, 0x21, 0x11]),
  doubleOff: Buffer.from([GS, 0x21, 0x00]),
  cut: Buffer.from([GS, 0x56, 66, 0]),
  feed: (lines) => Buffer.from([ESC, 0x64, Math.max(0, Math.min(255, lines))]),
}

const text = (value) => Buffer.from(String(value), 'latin1')
const line = (value = '') => Buffer.concat([text(value), text('\n')])

const padRight = (value, width) => {
  const valueString = String(value)
  if (valueString.length >= width) return valueString.slice(0, Math.max(0, width))
  return valueString + ' '.repeat(width - valueString.length)
}

const money = (value) => `${(Number(value) || 0).toFixed(2)} DH`

const logoCache = new Map()

// Convert a PNG buffer to a centered 1-bit ESC/POS raster (GS v 0)
const rasterizeLogo = (buffer) => {
  const png = PNG.sync.read(buffer)
  const maxWidth = 280
  const maxHeight = 140
  const scale = Math.min(maxWidth / png.width, maxHeight / png.height, 1)

  const width = Math.max(1, Math.round(png.width * scale))
  const height = Math.max(1, Math.round(png.height * scale))
  const left = Math.floor((PAPER_WIDTH_DOTS - width) / 2)
  const bytesPerRow = Math.ceil(PAPER_WIDTH_DOTS / 8)
  const data = Buffer.alloc(bytesPerRow * height, 0)

  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(png.height - 1, Math.floor(y / scale))

    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(png.width - 1, Math.floor(x / scale))
      const index = (png.width * sourceY + sourceX) << 2

      const r = png.data[index]
      const g = png.data[index + 1]
      const b = png.data[index + 2]
      const alpha = png.data[index + 3] / 255

      // Composite over white, then convert to grayscale
      const luminance = 0.299 * r + 0.587 * g + 0.114 * b
      const gray = luminance * alpha + 255 * (1 - alpha)

      if (gray < 160) {
        const targetX = left + x
        const byteIndex = y * bytesPerRow + (targetX >> 3)
        data[byteIndex] |= 0x80 >> (targetX & 7)
      }
    }
  }

  const header = Buffer.from([
    GS, 0x76, 0x30, 0x00,
    bytesPerRow & 0xff, (bytesPerRow >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
  ])

  return Buffer.concat([header, data])
}

// Load the brand logo: the uploaded URL if any, otherwise the local default
const loadLogoRaster = async (logoUrl) => {
  const cacheKey = logoUrl || '__default__'
  if (logoCache.has(cacheKey)) return logoCache.get(cacheKey)

  let buffer = null

  if (logoUrl) {
    try {
      const response = await fetch(logoUrl)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      buffer = Buffer.from(await response.arrayBuffer())
    } catch (error) {
      console.log('Logo imprimante (URL) introuvable:', error.message)
    }
  }

  if (!buffer) {
    try {
      buffer = fs.readFileSync(LOGO_PATH)
    } catch (error) {
      console.log('Logo imprimante introuvable:', error.message)
      logoCache.set(cacheKey, Buffer.alloc(0))
      return Buffer.alloc(0)
    }
  }

  try {
    const raster = rasterizeLogo(buffer)
    logoCache.set(cacheKey, raster)
    return raster
  } catch (error) {
    console.log('Logo imprimante invalide:', error.message)
    logoCache.set(cacheKey, Buffer.alloc(0))
    return Buffer.alloc(0)
  }
}

export const buildReceipt = async ({ pdvName, serveur, tableNumber, items, amount, wifiCode, logoUrl }) => {
  const parts = []
  const divider = '-'.repeat(CHARS_PER_LINE)
  const ticketItems = Array.isArray(items) ? items : []

  parts.push(CMD.init, CMD.codepage)

  const logo = await loadLogoRaster(logoUrl)
  if (logo.length > 0) {
    parts.push(CMD.alignCenter, logo, text('\n'))
  }

  parts.push(
    CMD.alignCenter,
    CMD.boldOn,
    CMD.doubleOn,
    line(pdvName || 'EspressoShot'),
    CMD.doubleOff,
    CMD.boldOff,
    line('')
  )

  if (serveur) {
    parts.push(line(`Serveur : ${serveur}`), line(''))
  }

  parts.push(line(`Table : ${tableNumber ?? '-'}`), line(''))

  parts.push(CMD.alignLeft, line(divider))

  if (ticketItems.length === 0) {
    parts.push(line('Aucun article'))
  } else {
    ticketItems.forEach((item) => {
      const quantity = Number(item.quantity) || 0
      const name = `${item.name ?? 'Article'} x ${quantity}`
      const total = money((Number(item.price) || 0) * quantity)
      const leftWidth = CHARS_PER_LINE - total.length - 1
      parts.push(line(`${padRight(name, leftWidth)} ${total}`))
    })
  }

  parts.push(line(divider))

  const total = money(amount)
  parts.push(
    CMD.boldOn,
    line(`${padRight('TOTAL', CHARS_PER_LINE - total.length - 1)} ${total}`),
    CMD.boldOff
  )

  parts.push(line(divider), line(''))
  parts.push(CMD.alignCenter, CMD.boldOn, line(`WIFI : ${wifiCode || ''}`), CMD.boldOff)
  parts.push(CMD.feed(3), CMD.cut)

  return Buffer.concat(parts)
}

// Send raw ESC/POS bytes to a network printer (usually port 9100)
export const sendToPrinter = (ip, port, buffer) => {
  return new Promise((resolve, reject) => {
    if (!ip) {
      return reject(new Error("Adresse IP de l'imprimante non configurée"))
    }

    const socket = new net.Socket()
    let settled = false

    const finish = (error) => {
      if (settled) return
      settled = true
      socket.destroy()
      if (error) reject(error)
      else resolve()
    }

    socket.setTimeout(8000)
    socket.once('connect', () => {
      socket.end(buffer)
    })
    socket.once('finish', () => finish())
    socket.once('timeout', () => finish(new Error("Impossible de joindre l'imprimante (délai dépassé)")))
    socket.once('error', (error) => finish(new Error(`Connexion imprimante échouée : ${error.message}`)))

    socket.connect(Number(port) || 9100, ip)
  })
}
