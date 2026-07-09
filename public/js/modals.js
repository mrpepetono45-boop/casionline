// Toast system
function showToast(message, type) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast${type === 'success' ? ' toast-success' : ''}`;

  const icon = type === 'success'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';

  toast.innerHTML = `${icon} ${message}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 250);
  }, 2000);
}

// Modal system
function openModal(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;

  overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function closeActiveModal() {
  const open = document.querySelector('.modal-overlay.open');
  if (open) closeModal(open.id);
}

// Copy utility
function copyToClipboard(value) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(value);
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  return Promise.resolve();
}

// ============================================
// DEPOSIT MODAL
// ============================================
const depositModal = document.getElementById('depositModal');

if (depositModal) {
  const depositBtn = document.getElementById('depositBtn');
  const closeBtn = document.getElementById('closeDepositModal');
  const cancelBtn = document.getElementById('cancelDeposit');
  const copyAllBtn = document.getElementById('copyAllBtn');

  // Open
  if (depositBtn) {
    depositBtn.addEventListener('click', () => openModal('depositModal'));
  }

  // Close handlers
  function closeDeposit() { closeModal('depositModal'); }

  if (closeBtn) closeBtn.addEventListener('click', closeDeposit);
  if (cancelBtn) cancelBtn.addEventListener('click', closeDeposit);

  // Close on overlay click
  depositModal.addEventListener('click', (e) => {
    if (e.target === depositModal) closeDeposit();
  });

  // Close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && depositModal.classList.contains('open')) {
      closeDeposit();
    }
  });

  // Copy individual field
  document.querySelectorAll('.deposit-copy-btn[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fieldId = btn.dataset.copy;
      const field = document.getElementById(fieldId);
      if (!field) return;

      copyToClipboard(field.value).then(() => {
        btn.classList.add('copied');
        const originalText = btn.textContent.trim();
        btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Copiado`;

        showToast('Dato copiado al portapapeles', 'success');

        setTimeout(() => {
          btn.classList.remove('copied');
          btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copiar`;
        }, 2000);
      });
    });
  });

  // Copy all
  if (copyAllBtn) {
    copyAllBtn.addEventListener('click', () => {
      const cbu = document.getElementById('cbuField');
      const alias = document.getElementById('aliasField');
      if (!cbu || !alias) return;

      const text = `CBU: ${cbu.value}\nAlias: ${alias.value}`;

      copyToClipboard(text).then(() => {
        showToast('Todos los datos copiados al portapapeles', 'success');
      });
    });
  }
}
