import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'

type SearchBoxProps = {
  value: string
  onSearch: (value: string) => void
  delay?: number
}

/** Text input that reports changes after `delay` ms of inactivity. */
export function SearchBox({ value, onSearch, delay = 300 }: SearchBoxProps) {
  const [text, setText] = useState(value)

  useEffect(() => {
    if (text === value) return
    const timer = setTimeout(() => onSearch(text), delay)
    return () => clearTimeout(timer)
  }, [text, value, delay, onSearch])

  return (
    <Input
      type="search"
      aria-label="Search contacts"
      placeholder="Search by name or phone"
      value={text}
      onChange={(e) => setText(e.target.value)}
      className="max-w-sm"
    />
  )
}
