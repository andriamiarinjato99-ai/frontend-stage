import { useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Sheet } from './ui/sheet'
import { Button } from './ui/button'
import { Input, Label } from './ui/input'
import { api } from '../lib/api'
import { toFormValues, toPayload } from '../lib/resources'
import { cn } from '../lib/utils'


export default function ResourceFormSheet({ resource, mode, row, onClose, onSaved }) {
  const isEdit = mode === 'edit'
  const [values, setValues] = useState(() => toFormValues(resource, row))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  
  const groups = useMemo(() => {
    const map = new Map()
    resource.fields.forEach((f) => {
      const g = f.group || 'Informations'
      if (!map.has(g)) map.set(g, [])
      map.get(g).push(f)
    })
    return [...map.entries()]
  }, [resource])

  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')

    const missing = resource.fields.filter((f) => f.required && !String(values[f.name] ?? '').trim())
    if (missing.length) {
      setError(`Champs obligatoires : ${missing.map((f) => f.label).join(', ')}.`)
      return
    }

    setSaving(true)
    try {
      const body = toPayload(resource, values)
      if (isEdit) await api(`${resource.path}/${row.id}`, { method: 'PUT', body })
      else await api(resource.path, { method: 'POST', body })
      onSaved(isEdit ? 'Modification enregistrée.' : 'Création enregistrée.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const inputType = (f) => {
    if (f.type === 'number' || f.type === 'integer') return 'number'
    if (f.type === 'datetime') return 'datetime-local'
    return 'text'
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={isEdit ? `Modifier le ${resource.singular} n° ${row.id}` : `Ajouter un ${resource.singular}`}
      description={
        isEdit
          ? 'Seuls les champs renseignés sont modifiés (un champ vide reste inchangé).'
          : 'Les champs marqués d\'une étoile sont obligatoires.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button type="submit" form="resource-form" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {isEdit ? 'Enregistrer' : 'Ajouter'}
          </Button>
        </>
      }
    >
      <form id="resource-form" onSubmit={submit} className="space-y-6">
        {error && (
          <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        {groups.map(([group, fields]) => (
          <section key={group} className="space-y-3">
            <h3 className="text-sm font-semibold">{group}</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.name} className={cn('space-y-1.5', f.wide && 'sm:col-span-2')}>
                  <Label htmlFor={`f-${f.name}`}>
                    {f.label}
                    {f.required && <span className="text-red-500"> *</span>}
                  </Label>
                  <Input
                    id={`f-${f.name}`}
                    type={inputType(f)}
                    step={f.type === 'number' ? 'any' : f.type === 'integer' ? 1 : undefined}
                    maxLength={f.max}
                    value={values[f.name]}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}
      </form>
    </Sheet>
  )
}
