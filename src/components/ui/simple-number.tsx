"use client"

interface SimpleNumberProps {
  value: number
}

export function SimpleNumber({ value }: SimpleNumberProps) {
  return (
    <span className="text-2xl font-bold text-primary">
      {value}
    </span>
  )
}
