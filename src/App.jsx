import './App.css'
import { useEffect, useState } from 'react'

const EQUIPMENT_TYPES = ['Machine', 'Vessel', 'Tank', 'Mixer']
const EQUIPMENT_STATUS = ['Active', 'Inactive', 'Under Maintenance']

const initialFormState = {
  id: null,
  name: '',
  type: '',
  status: '',
  last_cleaned_date: '',
}

function App() {
  const [equipment, setEquipment] = useState([])
  const [form, setForm] = useState(initialFormState)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')

  const isEditing = form.id !== null

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

  const fetchEquipment = async () => {
    try {
      setLoading(true)
      setApiError('')
      const res = await fetch(`${apiBaseUrl}/api/equipment`)
      if (!res.ok) {
        throw new Error('Failed to fetch equipment')
      }
      const data = await res.json()
      setEquipment(data)
    } catch (err) {
      console.error(err)
      setApiError('Unable to load equipment. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEquipment()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const validate = () => {
    const newErrors = {}
    if (!form.name.trim()) newErrors.name = 'Name is required'
    if (!form.type) newErrors.type = 'Type is required'
    if (!form.status) newErrors.status = 'Status is required'

    if (form.last_cleaned_date) {
      const date = new Date(form.last_cleaned_date)
      if (Number.isNaN(date.getTime())) {
        newErrors.last_cleaned_date = 'Invalid date'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    try {
      setSubmitting(true)
      setApiError('')

      const payload = {
        name: form.name.trim(),
        type: form.type,
        status: form.status,
        last_cleaned_date: form.last_cleaned_date || null,
      }

      const url = isEditing
        ? `${apiBaseUrl}/api/equipment/${form.id}`
        : `${apiBaseUrl}/api/equipment`
      const method = isEditing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.message || 'Request failed')
      }

      const saved = await res.json()

      if (isEditing) {
        setEquipment((prev) => prev.map((item) => (item.id === saved.id ? saved : item)))
      } else {
        setEquipment((prev) => [saved, ...prev])
      }

      setForm(initialFormState)
      setErrors({})
    } catch (err) {
      console.error(err)
      setApiError(err.message || 'Failed to save equipment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (item) => {
    setForm({
      id: item.id,
      name: item.name || '',
      type: item.type || '',
      status: item.status || '',
      last_cleaned_date: item.last_cleaned_date
        ? new Date(item.last_cleaned_date).toISOString().slice(0, 10)
        : '',
    })
    setErrors({})
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this equipment?')) return

    try {
      setApiError('')
      const res = await fetch(`${apiBaseUrl}/api/equipment/${id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}))
        throw new Error(errBody.message || 'Delete failed')
      }
      setEquipment((prev) => prev.filter((item) => item.id !== id))
      if (form.id === id) {
        setForm(initialFormState)
        setErrors({})
      }
    } catch (err) {
      console.error(err)
      setApiError(err.message || 'Failed to delete equipment')
    }
  }

  const handleCancelEdit = () => {
    setForm(initialFormState)
    setErrors({})
  }

  return (
    <div className="app-container">
      <header>
        <h1>Equipment Tracker</h1>
        <p className="subtitle">Manage equipment details in a single page</p>
      </header>

      {apiError && <div className="alert alert-error">{apiError}</div>}

      <section className="form-section">
        <h2>{isEditing ? 'Edit Equipment' : 'Add New Equipment'}</h2>
        <form onSubmit={handleSubmit} className="equipment-form" noValidate>
          <div className="form-row">
            <label>
              Name<span className="required">*</span>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Equipment name"
              />
              {errors.name && <span className="error-text">{errors.name}</span>}
            </label>

            <label>
              Type<span className="required">*</span>
              <select name="type" value={form.type} onChange={handleChange}>
                <option value="">Select type</option>
                {EQUIPMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.type && <span className="error-text">{errors.type}</span>}
            </label>

            <label>
              Status<span className="required">*</span>
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="">Select status</option>
                {EQUIPMENT_STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {errors.status && <span className="error-text">{errors.status}</span>}
            </label>

            <label>
              Last Cleaned Date
              <input
                type="date"
                name="last_cleaned_date"
                value={form.last_cleaned_date}
                onChange={handleChange}
              />
              {errors.last_cleaned_date && (
                <span className="error-text">{errors.last_cleaned_date}</span>
              )}
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : isEditing ? 'Update Equipment' : 'Add Equipment'}
            </button>
            {isEditing && (
              <button type="button" className="secondary" onClick={handleCancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="table-section">
        <div className="table-header">
          <h2>Equipment List</h2>
          {loading && <span className="loading-text">Loading...</span>}
        </div>

        {equipment.length === 0 && !loading ? (
          <p className="empty-text">No equipment found. Add some using the form above.</p>
        ) : (
          <div className="table-wrapper">
            <table className="equipment-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Last Cleaned Date</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.name}</td>
                    <td>{item.type}</td>
                    <td>{item.status}</td>
                    <td>
                      {item.last_cleaned_date
                        ? new Date(item.last_cleaned_date).toLocaleDateString()
                        : '-'}
                    </td>
                    <td>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : '-'}
                    </td>
                    <td>
                      <button type="button" onClick={() => handleEdit(item)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default App
