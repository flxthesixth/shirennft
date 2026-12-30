'use client'

import { FormEvent, useState } from 'react'
import styles from './page.module.css'

const addressPattern = /^0x[a-fA-F0-9]{40}$/

export default function SubmitWalletPage() {
  const [address, setAddress] = useState('')
  const [website, setWebsite] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<'added' | 'exists' | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = address.trim()
    if (!addressPattern.test(value)) {
      setError('Enter a 0x address with 42 characters.')
      return
    }
    setError('')
    setSending(true)
    try {
      const response = await fetch('/api/submit-wallet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ address: value, website }) })
      const result = await response.json().catch(() => null)
      if (!response.ok || (result?.status !== 'added' && result?.status !== 'exists')) throw new Error(result?.error)
      setAddress(value)
      setDone(result.status)
    } catch (cause) {
      setError((cause instanceof Error && !(cause instanceof TypeError) && cause.message) || 'Not saved. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.box}>
        {done ? (
          <div role="status">
            <h1>{done === 'added' ? 'Wallet submitted' : 'Already submitted'}</h1>
            <p className={styles.address}>{address}</p>
          </div>
        ) : (
          <>
            <h1>Submit your wallet</h1>
            <form onSubmit={submit} noValidate>
              <label htmlFor="wallet-address">Public wallet address</label>
              <input id="wallet-address" type="text" value={address} onChange={(event) => { setAddress(event.target.value); setError('') }} placeholder="0x…" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={100} aria-invalid={!!error} aria-describedby="wallet-note" />
              <p id="wallet-note" className={error ? styles.error : styles.note} role={error ? 'alert' : undefined}>{error || 'Never share your seed phrase or private key.'}</p>
              <input className={styles.trap} type="text" name="website" value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <button type="submit" disabled={sending}>{sending ? 'Submitting…' : 'Submit'}</button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}
