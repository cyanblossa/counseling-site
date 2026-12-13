const contactForm = document.querySelector('#contact-form');
const confirmation = contactForm.querySelector('.form-status');
const bookingConfirmation = contactForm.querySelector('.booking-confirmation');
const textFields = contactForm.querySelectorAll('#contact-name, #contact-message');

for (const field of textFields) {
  field.addEventListener('input', () => {
    const whitespaceOnly = field.value !== '' && field.value.trim() === '';
    field.setCustomValidity(whitespaceOnly ? '空白以外の文字を入力してください。' : '');
  });
}

contactForm.addEventListener('input', () => {
  confirmation.textContent = '';
  bookingConfirmation.hidden = true;
});

contactForm.addEventListener('submit', event => {
  event.preventDefault();
  bookingConfirmation.hidden = true;
  confirmation.textContent = '';
  const choices = bookingDates.validate();
  if (choices === null) {
    confirmation.textContent = 'ご希望日時の入力内容をご確認ください。';
    return;
  }
  const rows = choices.flatMap(({ label, value }) => {
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    return [term, detail];
  });
  bookingConfirmation.querySelector('dl')?.remove();
  confirmation.textContent = '入力内容を確認しました。デモサイトのため、送信や予約は行われていません。';
  if (rows.length) {
    const list = document.createElement('dl');
    list.append(...rows);
    bookingConfirmation.append(list);
    bookingConfirmation.hidden = false;
    bookingConfirmation.querySelector('h4').focus();
  }
});
