"use client"

import { useEffect, useRef } from "react"

interface QRCodeGeneratorProps {
  value: string
  size?: number
  className?: string
}

export function QRCodeGenerator({ value, size = 200, className }: QRCodeGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current) return
    generateRealQRCode(canvasRef.current, value, size)
  }, [value, size])

  return <canvas ref={canvasRef} width={size} height={size} className={className} />
}

function generateRealQRCode(canvas: HTMLCanvasElement, text: string, size: number) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  // Clear canvas with white background
  ctx.fillStyle = "white"
  ctx.fillRect(0, 0, size, size)

  // Simple QR code implementation for URLs
  const modules = encodeQRCode(text)
  const moduleSize = size / modules.length

  ctx.fillStyle = "black"

  for (let row = 0; row < modules.length; row++) {
    for (let col = 0; col < modules[row].length; col++) {
      if (modules[row][col]) {
        ctx.fillRect(col * moduleSize, row * moduleSize, moduleSize, moduleSize)
      }
    }
  }
}

function encodeQRCode(text: string): boolean[][] {
  const size = 25 // Version 1 QR code
  const modules: boolean[][] = []
  for (let i = 0; i < size; i++) {
    modules[i] = new Array(size).fill(false)
  }

  // Add finder patterns (position detection patterns)
  addFinderPattern(modules, 0, 0)
  addFinderPattern(modules, 0, size - 7)
  addFinderPattern(modules, size - 7, 0)

  // Add separators
  addSeparators(modules, size)

  // Add timing patterns
  addTimingPatterns(modules, size)

  const darkModuleRow = 4 * 4 + 9
  if (darkModuleRow < size && 8 < size) {
    modules[darkModuleRow][8] = true
  }

  // Encode data (simplified for URL)
  encodeData(modules, text, size)

  return modules
}

function addFinderPattern(modules: boolean[][], row: number, col: number) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const targetRow = row + r
      const targetCol = col + c
      if (targetRow < modules.length && targetCol < modules[0].length) {
        if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
          modules[targetRow][targetCol] = true
        }
      }
    }
  }
}

function addSeparators(modules: boolean[][], size: number) {
  // Add white borders around finder patterns
  for (let i = 0; i < 8; i++) {
    if (i < size && 7 < size) modules[7][i] = false
    if (i < size && 7 < size) modules[i][7] = false
    if (i < size && size - 8 + i < size && 7 < size) modules[7][size - 8 + i] = false
    if (i < size && size - 8 < size) modules[i][size - 8] = false
    if (size - 8 < size && i < size) modules[size - 8][i] = false
    if (size - 8 + i < size && 7 < size) modules[size - 8 + i][7] = false
  }
}

function addTimingPatterns(modules: boolean[][], size: number) {
  for (let i = 8; i < size - 8; i++) {
    modules[6][i] = i % 2 === 0
    modules[i][6] = i % 2 === 0
  }
}

function encodeData(modules: boolean[][], text: string, size: number) {
  // Convert text to binary (simplified)
  const binary = textToBinary(text)
  let bitIndex = 0

  // Fill data in zigzag pattern (simplified)
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col-- // Skip timing column

    for (let row = 0; row < size; row++) {
      for (let c = 0; c < 2; c++) {
        const currentCol = col - c
        const currentRow = (col + 1) % 4 < 2 ? size - 1 - row : row

        if (currentRow >= 0 && currentRow < size && currentCol >= 0 && currentCol < size) {
          if (!isReserved(currentRow, currentCol, size) && bitIndex < binary.length) {
            modules[currentRow][currentCol] = binary[bitIndex] === "1"
            bitIndex++
          }
        }
      }
    }
  }
}

function textToBinary(text: string): string {
  // Simple binary encoding for URL
  let binary = "0100" // Mode indicator for byte mode

  // Length indicator (8 bits for byte mode)
  const length = Math.min(text.length, 255)
  binary += length.toString(2).padStart(8, "0")

  // Data
  for (let i = 0; i < length; i++) {
    binary += text.charCodeAt(i).toString(2).padStart(8, "0")
  }

  // Pad to fill capacity
  while (binary.length < 152) {
    // Simplified capacity
    binary += binary.length % 8 < 4 ? "1110" : "0001"
  }

  return binary
}

function isReserved(row: number, col: number, size: number): boolean {
  // Check if position is reserved for finder patterns, separators, timing patterns
  if ((row < 9 && col < 9) || (row < 9 && col >= size - 8) || (row >= size - 8 && col < 9) || row === 6 || col === 6) {
    return true
  }
  return false
}
