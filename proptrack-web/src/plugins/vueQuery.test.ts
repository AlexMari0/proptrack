import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { createAppQueryClient } from './vueQuery'

function responseError(status: number) {
  return new AxiosError('failed', String(status), undefined, undefined, {
    status, statusText: '', data: {}, headers: {}, config: { headers: new AxiosHeaders() },
  })
}

describe('the app query client', () => {
  const retry = createAppQueryClient().getDefaultOptions().queries!.retry as (count: number, error: unknown) => boolean

  it('never retries a missing or refused load, so "not found" shows at once', () => {
    expect(retry(0, responseError(404))).toBe(false)
    expect(retry(0, responseError(403))).toBe(false)
  })

  it('retries a server error or a lost connection up to three times', () => {
    expect(retry(0, responseError(500))).toBe(true)
    expect(retry(2, new AxiosError('Network Error'))).toBe(true)
    expect(retry(3, responseError(500))).toBe(false)
  })
})
