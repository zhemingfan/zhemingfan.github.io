(() => {
  const lab = document.querySelector('.editor-lab');
  const inputs = [...lab.querySelectorAll('.bf-row input')];
  const code = lab.querySelector('.bf-code');
  const message = lab.querySelector('#validation');
  const fix = lab.querySelector('#fix');
  const action = fix.querySelector('span');

  // Reproduce the integer/minimum rule for the second column of chrom.sizes.
  function read(input) {
    return /^\+?\d+$/.test(input.value) ? Number(input.value) : 0;
  }

  function render() {
    const sizes = inputs.map(read);
    const max = Math.max(1, ...sizes);
    let errors = 0;
    inputs.forEach((input, i) => {
      const invalid = sizes[i] < 1;
      if (invalid) errors++;
      input.setAttribute('aria-invalid', String(invalid));
      if (invalid) input.setAttribute('aria-describedby', 'validation');
      else input.removeAttribute('aria-describedby');
      input.nextElementSibling.style.setProperty('--length', sizes[i] / max);
    });

    // Never repeat live-region announcements while editing a valid size.
    if (lab.dataset.errors === String(errors)) return;
    lab.dataset.errors = errors;
    code.textContent = errors ? 'CHROMSIZES-002' : 'Validation passed';
    message.textContent = errors ? 'Size must be a positive integer' : 'All three sizes are positive integers';
    action.textContent = errors === 0 ? 'Reset' : errors === 1 ? 'Fix value' : 'Fix all';
  }

  inputs.forEach(input => {
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', render);
  });
  fix.addEventListener('click', () => {
    const reset = lab.dataset.errors === '0';
    inputs.forEach(input => {
      if (reset) input.value = input.defaultValue;
      else if (!read(input)) input.value = input.dataset.example || input.defaultValue;
    });
    render();
  });
  render();
})();
