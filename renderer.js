let pendingFields = []

function showView(id) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'))
  document.getElementById(id).classList.add('active')
}

function escapeHtml(str) {
  const div = document.createElement('div')
  div.appendChild(document.createTextNode(str))
  return div.innerHTML
}

async function renderList() {
  const list = document.getElementById('cred-list')
  const creds = await window.credsAPI.getCredentials()
  if (creds.length === 0) {
    list.innerHTML = '<p class="empty">No credentials yet. Click + to add one.</p>'
    return
  }
  list.innerHTML = creds.map(c =>
    `<div class="cred-item" data-id="${c.id}">${escapeHtml(c.title)}</div>`
  ).join('')

  list.querySelectorAll('.cred-item').forEach(el => {
    el.addEventListener('click', () => openDetail(el.dataset.id))
  })
}

async function openDetail(id) {
  const cred = await window.credsAPI.getCredential(id)
  if (!cred) return
  document.getElementById('detail-title').textContent = cred.title
  const container = document.getElementById('detail-fields')
  container.innerHTML = cred.fields.map(f =>
    `<div class="field-row">
      <label>${escapeHtml(f.name)}</label>
      <div class="field-value">
        <input type="text" value="${escapeHtml(f.value)}" readonly>
        <button class="btn-copy" data-value="${escapeHtml(f.value)}">Copy</button>
      </div>
    </div>`
  ).join('')

  container.querySelectorAll('.btn-copy').forEach(btn => {
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(btn.dataset.value)
      const orig = btn.textContent
      btn.textContent = 'Copied!'
      setTimeout(() => btn.textContent = orig, 1500)
    })
  })

  showView('view-detail')
}

function startAdd() {
  document.getElementById('input-title').value = ''
  document.getElementById('input-fields').value = ''
  showView('view-add-title')
  document.getElementById('input-title').focus()
}

document.getElementById('btn-add').addEventListener('click', startAdd)

document.querySelectorAll('.btn-back').forEach(btn => {
  btn.addEventListener('click', () => {
    renderList()
    showView(btn.dataset.view)
  })
})

document.getElementById('btn-next').addEventListener('click', () => {
  const title = document.getElementById('input-title').value.trim()
  const fieldsStr = document.getElementById('input-fields').value.trim()
  if (!title) return alert('Please enter a title')
  if (!fieldsStr) return alert('Please enter at least one field name')

  const fieldNames = fieldsStr.split(',').map(s => s.trim()).filter(Boolean)
  if (fieldNames.length === 0) return alert('Please enter at least one field name')

  pendingFields = fieldNames
  document.getElementById('values-title').textContent = title
  const container = document.getElementById('values-fields')
  container.innerHTML = fieldNames.map(f =>
    `<div class="form-group">
      <label for="val-${escapeHtml(f)}">${escapeHtml(f)}</label>
      <input id="val-${escapeHtml(f)}" type="text" class="val-input" data-name="${escapeHtml(f)}" placeholder="Enter ${escapeHtml(f)}">
    </div>`
  ).join('')

  showView('view-add-values')
  container.querySelector('.val-input')?.focus()
})

document.getElementById('btn-save').addEventListener('click', async () => {
  const title = document.getElementById('values-title').textContent
  const inputs = document.querySelectorAll('.val-input')
  const fields = []
  for (const input of inputs) {
    fields.push({ name: input.dataset.name, value: input.value })
  }

  await window.credsAPI.saveCredential({ title, fields })
  await renderList()
  showView('view-list')
})

document.getElementById('app').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-minimize')
  if (btn) return window.credsAPI.minimize()
  const btnMax = e.target.closest('.btn-maximize')
  if (btnMax) return window.credsAPI.maximize()
  const btnClose = e.target.closest('.btn-win-close')
  if (btnClose) return window.credsAPI.close()
})

renderList()
