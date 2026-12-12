(() => {
  const form = document.querySelector('#project-enquiry');
  if (!form) return;
  const yesNo = ['Yes', 'No', 'Not yet known'];
  const scope = ['Selected items', 'Part of the room', 'Entire room', 'Not yet known'];
  const services = [
    ['painting-decorating', 'Painting & Decorating', [
      ['Location of work', ['Interior', 'Exterior', 'Interior and exterior']],
      ['Rooms or surfaces to be painted', 'e.g. Hall, stairs and landing, walls and woodwork'],
      ['Approximate scale and surface condition', 'e.g. Medium-sized area with minor cracks'],
    ]],
    ['spraying', 'uPVC & Surface Spraying', [
      ['Items or surfaces to be sprayed', 'e.g. Kitchen cupboard doors or window frames'],
      ['Approximate quantity', 'e.g. 12 doors and 4 drawer fronts'],
      ['Existing condition', ['Good condition', 'Surface preparation required', 'Repairs likely', 'Not yet known']],
    ]],
    ['wall-coverings', 'Wall Coverings & Panelling', [
      ['Finish required', ['Wallpaper', 'Panelling', 'Both', 'Advice required']],
      ['Approximate number and size of walls', 'e.g. One wall about 3 metres wide'],
      ['Does the existing finish need removing?', yesNo],
    ]],
    ['kitchens', 'Kitchen Refurbishment', [
      ['Items requiring alteration or replacement', 'e.g. Cupboard doors and worktops'],
      ['Scope of work', scope], ['Will the layout change?', yesNo],
    ]],
    ['bathrooms', 'Bathroom Refurbishment', [
      ['Items requiring alteration or replacement', 'e.g. Bath and wall tiling'],
      ['Scope of work', scope], ['Will plumbing need to be relocated?', yesNo],
    ]],
    ['tiling', 'Tiling', [
      ['Area to be tiled', 'e.g. Bathroom floor'], ['Approximate area', 'e.g. 6 m²'],
      ['Do existing tiles need removing?', yesNo],
    ]],
    ['plumbing', 'Plumbing', [
      ['Fittings to be installed or replaced', 'e.g. Basin and taps'],
      ['Approximate number of fittings', 'e.g. One basin and one tap'],
      ['Will pipework need to be relocated?', yesNo],
    ]],
    ['flooring', 'Flooring', [
      ['Floor covering required', 'e.g. Laminate or vinyl'], ['Approximate floor area', 'e.g. 15 m²'],
      ['Does the existing flooring need removing?', yesNo],
    ]],
    ['joinery', 'Doors & Joinery', [
      ['Work required', 'e.g. Replace interior doors and skirting'],
      ['Approximate quantity or dimensions', 'e.g. Four interior doors'],
    ]],
    ['commercial-maintenance', 'Commercial Property Maintenance', [
      ['Type of premises', ['Office', 'Retail or hospitality', 'Managed residential', 'Other commercial premises']],
      ['Work required', 'Include any relevant access restrictions'],
      ['Approximate scale', 'e.g. Three offices and a reception area'],
    ]],
    ['other', 'Other services', [['Work required', 'Describe the work you need, including approximate quantities or dimensions if known']]],
    ['advice', 'Advice required', [['Project description', 'Briefly describe the work you are considering']]],
  ];

  const get = id => document.getElementById(id);
  const selection = get('enquiry-selection');
  const details = get('enquiry-details');
  const questions = get('enquiry-questions');
  const serviceError = get('enquiry-service-error');
  const status = get('enquiry-status');
  const cache = new Map();
  const preselection = new URLSearchParams(location.search).get('service');

  function field(id, label, options = '', { type = 'text', required = true, autocomplete } = {}) {
    const wrapper = document.createElement('div');
    const caption = document.createElement('label');
    const input = document.createElement(Array.isArray(options) ? 'select' : 'input');
    const error = document.createElement('small');
    caption.htmlFor = id;
    caption.textContent = label;
    if (required) {
      const star = document.createElement('span');
      star.textContent = ' *';
      star.setAttribute('aria-hidden', 'true');
      caption.append(star);
    }
    input.id = id;
    input.name = id;
    input.required = required;
    input.setAttribute('aria-describedby', id + '-error');
    if (Array.isArray(options)) {
      input.add(new Option('Select an option', ''));
      for (const option of options) input.add(new Option(option));
    } else {
      input.type = type;
      input.placeholder = options;
      input.maxLength = type === 'email' ? 254 : 160;
      if (autocomplete) input.autocomplete = autocomplete;
    }
    error.id = id + '-error';
    error.className = 'enquiry-error';
    error.hidden = true;
    wrapper.append(caption, input, error);
    return wrapper;
  }

  for (const [key, name] of services) {
    const tile = document.createElement('label');
    const input = document.createElement('input');
    const caption = document.createElement('span');
    input.type = 'checkbox';
    input.name = 'service';
    input.value = key;
    input.checked = preselection === key || preselection === name;
    caption.textContent = name;
    tile.append(input, caption);
    get('enquiry-tiles').append(tile);
  }

  get('enquiry-contact').append(
    field('enquiry-postcode', 'Property postcode', 'e.g. LE2 6AA', { autocomplete: 'postal-code' }),
    field('enquiry-name', 'Full name', '', { autocomplete: 'name' }),
    field('enquiry-email', 'Email address', '', { type: 'email', autocomplete: 'email' }),
    field('enquiry-phone', 'Phone number (optional)', '', { type: 'tel', autocomplete: 'tel', required: false }),
  );

  function show(panel) {
    selection.hidden = panel !== selection;
    details.hidden = panel !== details;
    const step = panel === selection ? 0 : 1;
    get('quote-step-label').textContent = step === 0 ? 'Step 1 of 2 · Service' : 'Step 2 of 2 · Project and contact details';
    get('quote-progress-fill').style.width = step === 0 ? '50%' : '100%';
    form.closest('.quote-app-layout').querySelectorAll('.quote-side span').forEach((label, index) => {
      label.classList.toggle('current', index === step);
      label.setAttribute('aria-current', index === step ? 'step' : 'false');
    });
    panel.querySelector('h3').focus();
  }

  function selectedServices() {
    const selected = new Set([...selection.querySelectorAll('input:checked')].map(input => input.value));
    return services.filter(([key]) => selected.has(key));
  }

  function next() {
    const selected = selectedServices();
    serviceError.hidden = selected.length > 0;
    if (!selected.length) {
      selection.querySelector('input').focus();
      return;
    }
    questions.replaceChildren();
    for (const [key, name, fields] of selected) {
      const group = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = name;
      group.append(legend);
      for (const [index, [label, options]] of fields.entries()) {
        const id = key + '-' + index;
        const control = field(id, label, options);
        if (cache.has(id)) control.querySelector('input, select').value = cache.get(id);
        group.append(control);
      }
      questions.append(group);
    }
    show(details);
  }

  function setError(input, message) {
    const error = get(input.id + '-error');
    if (!error) return;
    error.textContent = message;
    error.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  get('enquiry-next').addEventListener('click', next);
  get('enquiry-back').addEventListener('click', () => {
    for (const input of questions.querySelectorAll('input, select')) cache.set(input.id, input.value);
    show(selection);
  });
  selection.addEventListener('change', () => { serviceError.hidden = true; });
  details.addEventListener('input', event => {
    setError(event.target, '');
    status.hidden = true;
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (details.hidden) return next();
    let firstInvalid;
    const emptyMessages = {
      'enquiry-postcode': 'Enter the property postcode.',
      'enquiry-name': 'Enter your full name.',
      'enquiry-email': 'Enter your email address.',
    };
    for (const input of details.querySelectorAll('[required]')) {
      let message = '';
      if (!input.value.trim()) message = emptyMessages[input.id] || (input.tagName === 'SELECT' ? 'Select an option.' : 'Complete this field.');
      else if (input.validity.typeMismatch) message = 'Enter a valid email address.';
      setError(input, message);
      if (message && !firstInvalid) firstInvalid = input;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const value = id => get(id).value.trim();
    const body = [
      'Name: ' + value('enquiry-name'),
      'Email: ' + value('enquiry-email'),
      'Property postcode: ' + value('enquiry-postcode'),
    ];
    if (value('enquiry-phone')) body.push('Phone: ' + value('enquiry-phone'));
    for (const [key, name, fields] of selectedServices()) {
      body.push('', name);
      fields.forEach(([label], index) => body.push(label + ': ' + value(key + '-' + index)));
    }
    if (value('enquiry-notes')) body.push('', 'Additional information: ' + value('enquiry-notes'));

    const message = body.join('\r\n');
    const turnstileToken = form.querySelector('[name="cf-turnstile-response"]')?.value || '';
    if (!turnstileToken) {
      status.textContent = 'Complete the security check before sending your enquiry.';
      status.hidden = false;
      status.focus();
      return;
    }

    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Sending…';
    status.textContent = 'Sending your enquiry…';
    status.hidden = false;

    let sent = false;
    try {
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: value('enquiry-name'),
          email: value('enquiry-email'),
          postcode: value('enquiry-postcode'),
          phone: value('enquiry-phone'),
          message,
          website: value('enquiry-website'),
          turnstileToken,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to send enquiry.');
      sent = true;
      status.textContent = 'Thank you. Your enquiry has been sent successfully to Abode Decs. We’ll respond using the contact details you provided.';
      status.hidden = false;
      status.focus();
      submitButton.textContent = 'Enquiry sent';
      submitButton.disabled = true;
      if (window.turnstile) window.turnstile.reset();
    } catch (error) {
      const backup = get('enquiry-draft');
      backup.querySelector('textarea').value = message;
      backup.hidden = false;
      status.textContent = (error.message || 'Unable to send your enquiry.') + ' You can copy the details below and email them to Abode Decs.';
      status.hidden = false;
      status.focus();
      if (window.turnstile) window.turnstile.reset();
    } finally {
      if (!sent) {
        submitButton.disabled = false;
        submitButton.textContent = 'Send enquiry';
      }
    }
  });

  get('enquiry-copy').addEventListener('click', async () => {
    const draft = get('enquiry-draft').querySelector('textarea');
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Enquiry details copied. Paste them into an email to Abode Decs.';
    } catch {
      draft.focus();
      draft.select();
      status.textContent = 'Copy the selected details and paste them into an email to Abode Decs.';
    }
  });
})();
