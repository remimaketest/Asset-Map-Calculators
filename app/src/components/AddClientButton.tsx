'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'

export default function AddClientButton() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { error: insertError } = await supabase.from('clients').insert({
      user_id: user!.id,
      name: name.trim(),
      notes: notes.trim() || null,
    })

    if (insertError) {
      setError(insertError.message)
      setLoading(false)
      return
    }

    setOpen(false)
    setName('')
    setNotes('')
    setLoading(false)
    router.refresh()
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} size="sm">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
        </svg>
        Add client
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div className="w-full max-w-sm bg-[var(--surface)] rounded-lg border border-[var(--border)] shadow-xl px-10 py-8">
            <h2 className="text-base font-semibold text-[var(--text)] mb-5">New client</h2>
            <form onSubmit={handleAdd} className="flex flex-col gap-5">
              <Input
                label="Client name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John & Mary Doe"
                required
                autoFocus
              />
              <Input
                label="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Referred by Jane"
              />
              {error && (
                <p className="text-xs text-[var(--accent)]">{error}</p>
              )}
              <div className="flex gap-2 justify-end pt-1">
                <Button variant="secondary" type="button" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={loading}>
                  Add client
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
