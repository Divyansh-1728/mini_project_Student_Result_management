/* openResultModal - improved: datalist for student (type or pick), auto-set section, create student if new */
function openResultModal(mode = 'create', result = null) {
  const overlay = el('div', { class: 'overlay' });
  const modal = el('div', { class: 'modal' });
  const title = el('h3', {}, mode === 'create' ? 'Add New Result' : 'Edit Result');
  const close = el('button', { class: 'close', ariaLabel: 'Close' }, '×');
  close.addEventListener('click', () => closeModal());

  // form
  const form = el('form', {});
  // Student input (datalist) - allows typing new name or selecting existing
  const studentRow = el('div', { class: 'form-row' });
  studentRow.append(el('label', {}, 'Student *'));

  const studentInput = el('input', { type: 'text', name: 'studentName', list: 'students-datalist', placeholder: 'Type or select student' });
  const datalist = el('datalist', { id: 'students-datalist' });
  // populate datalist options from students array
  students.forEach(s => datalist.appendChild(el('option', { value: s.name })));

  studentRow.append(studentInput, datalist);

  // Section select (auto-updates when existing student chosen, but can be chosen manually)
  const sectionRow = el('div', { class: 'form-row' });
  sectionRow.append(el('label', {}, 'Section'));
  const sectionSelect = el('select', { name: 'section' });
  sectionSelect.appendChild(el('option', { value: '' }, 'Select Section (optional)'));
  sections.forEach(sec => sectionSelect.appendChild(el('option', { value: sec.name }, sec.name)));
  sectionRow.appendChild(sectionSelect);

  // Subject
  const subjectRow = el('div', { class: 'form-row' });
  subjectRow.append(el('label', {}, 'Subject *'));
  const subjectInput = el('input', { type: 'text', name: 'subject', value: (result && result.subject) || '' });
  subjectRow.appendChild(subjectInput);

  // Marks
  const marksRow = el('div', { class: 'form-row' });
  marksRow.append(el('label', {}, 'Marks (0-100) *'));
  const marksInput = el('input', { type: 'number', name: 'marks', min: 0, max: 100, value: (result && result.marks) ?? 0 });
  marksRow.appendChild(marksInput);

  // Exam Date
  const dateRow = el('div', { class: 'form-row' });
  dateRow.append(el('label', {}, 'Exam Date'));
  const dateInput = el('input', { type: 'date', name: 'examDate', value: (result && result.examDate) || '' });
  dateRow.appendChild(dateInput);

  // Actions
  const actions = el('div', { class: 'form-actions' }, [
    el('button', { type: 'button', class: 'btn-secondary' }, 'Cancel'),
    el('button', { type: 'submit', class: 'btn-primary' }, mode === 'create' ? 'Create' : 'Update')
  ]);
  actions.children[0].addEventListener('click', () => closeModal());

  // Prefill when editing
  if (mode === 'edit' && result) {
    studentInput.value = (students.find(s => s.id === result.studentId) || {}).name || result.studentName || '';
    // if result has a section, preselect it
    if (result.section) sectionSelect.value = result.section;
    subjectInput.value = result.subject || '';
    marksInput.value = result.marks ?? 0;
    dateInput.value = result.examDate || '';
  }

  // When user picks/enters a student name that matches an existing student, auto-select that student's section
  studentInput.addEventListener('input', () => {
    const name = studentInput.value.trim();
    const found = students.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (found) {
      // if found, auto-set sectionSelect to that student's section (if any)
      if (found.section) sectionSelect.value = found.section;
    }
    // else leave sectionSelect as-is (user may choose manually)
  });

  form.append(studentRow, sectionRow, subjectRow, marksRow, dateRow, actions);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const studentNameVal = (fd.get('studentName') || '').trim();
    const subjectVal = (fd.get('subject') || '').trim();
    const marksVal = Number(fd.get('marks'));
    const examDateVal = fd.get('examDate') || '';
    const chosenSection = fd.get('section') || '';

    // validation
    if (!studentNameVal) { alert('Student is required'); return; }
    if (!subjectVal) { alert('Subject is required'); return; }
    if (isNaN(marksVal) || marksVal < 0 || marksVal > 100) { alert('Marks must be a number between 0 and 100'); return; }

    // ensure student exists: create if not present
    const studentId = createStudentIfNotExists(studentNameVal, chosenSection);

    const payload = {
      id: mode === 'create' ? uid('r') : result.id,
      studentId,
      studentName: studentNameVal,
      subject: subjectVal,
      marks: marksVal,
      grade: computeGrade(marksVal),
      examDate: examDateVal || ''
    };

    if (mode === 'create') results.unshift(payload);
    else results = results.map(r => r.id === payload.id ? payload : r);

    saveToStorage();
    updateDependentViews();
    closeModal();
  });

  modal.append(close, title, form);
  overlay.appendChild(modal);
  modalRoot.innerHTML = '';
  modalRoot.appendChild(overlay);

  function closeModal() { modalRoot.innerHTML = ''; }
}
