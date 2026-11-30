import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchBox } from './SearchBox'

describe('SearchBox', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('debounces onSearch by 300 ms', () => {
    const onSearch = vi.fn()
    render(<SearchBox value="" onSearch={onSearch} />)
    const input = screen.getByLabelText('Search contacts')
    fireEvent.change(input, { target: { value: 'a' } })
    act(() => void vi.advanceTimersByTime(200))
    fireEvent.change(input, { target: { value: 'ad' } })
    act(() => void vi.advanceTimersByTime(299))
    expect(onSearch).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(onSearch).toHaveBeenCalledTimes(1)
    expect(onSearch).toHaveBeenCalledWith('ad')
  })
})
