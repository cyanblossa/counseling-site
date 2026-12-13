const bookingDates = (() => {
  const form = document.querySelector('#contact-form');
  const calendar = document.querySelector('#booking-calendar');
  const calendarTable = calendar.querySelector('.booking-month');
  const monthLabel = calendar.querySelector('.booking-month-label');
  const previousMonth = calendar.querySelector('.booking-prev');
  const nextMonth = calendar.querySelector('.booking-next');
  const closeCalendar = calendar.querySelector('.booking-close');
  const clearDate = calendar.querySelector('.booking-clear');
  const choices = [...form.querySelectorAll('[data-booking-choice]')].map(group => ({
    button: group.querySelector('button'),
    display: group.querySelector('button span'),
    date: group.querySelector('input'),
    time: group.querySelector('select'),
    error: group.querySelector('.booking-field-error')
  }));
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const iso = (year, month, day) => [year, month, day].map(value => String(value).padStart(2, '0')).join('-');
  const fromIso = date => new Date(date + 'T00:00:00Z');
  const showDate = date => date.split('-').map(Number).map((value, i) => value + ['年', '月', '日'][i]).join('');
  const showTime = time => time.replace(/^0/, '');
  const lastDate = Math.max(...Object.keys(bookingHolidayCalendar)) + '-12-31';
  const holidays = new Set(Object.entries(bookingHolidayCalendar)
    .flatMap(([year, dates]) => dates.map(date => year + '-' + date)));
  const calendarLimit = calendar.querySelector('.booking-calendar-limit');
  const formatTime = minutes => [Math.floor(minutes / 60), minutes % 60].map(value => String(value).padStart(2, '0')).join(':');
  const morning = Array.from({ length: 7 }, (_, i) => 9 * 60 + i * 30);
  const afternoon = Array.from({ length: 7 }, (_, i) => 16 * 60 + i * 30);
  let currentChoice;
  let displayedMonth;

  function sixMonthsFrom(date) {
    const [year, month, day] = date.split('-').map(Number);
    const target = new Date(Date.UTC(year, month - 1 + 6, 1));
    const targetYear = target.getUTCFullYear();
    const targetMonth = target.getUTCMonth() + 1;
    const lastDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
    return iso(targetYear, targetMonth, Math.min(day, lastDay));
  }

  function japanNow() {
    const parts = Object.fromEntries(formatter.formatToParts(new Date()).map(({ type, value }) => [type, value]));
    const date = iso(parts.year, parts.month, parts.day);
    const rollingLimit = sixMonthsFrom(date);
    return {
      date,
      deadline: rollingLimit < lastDate ? rollingLimit : lastDate,
      minutes: Number(parts.hour) * 60 + Number(parts.minute)
    };
  }

  function closedReason(date, now) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '日付が無効です';
    const day = fromIso(date);
    if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return '日付が無効です';
    if (date < now.date) return '過去の日付';
    if (date > now.deadline || !Object.hasOwn(bookingHolidayCalendar, date.slice(0, 4))) return '受付期間外';
    if (day.getUTCDay() === 0 || holidays.has(date)) return '休業日';
    return '';
  }

  function availableTimes(date, now) {
    if (closedReason(date, now)) return [];
    const weekday = fromIso(date).getUTCDay();
    const slots = weekday === 3 || weekday === 6 ? morning : [...morning, ...afternoon];
    return slots.filter(minutes => date !== now.date || minutes > now.minutes).map(formatTime);
  }

  function clearErrors() {
    for (const choice of choices) {
      choice.error.textContent = '';
      choice.button.removeAttribute('aria-invalid');
      choice.time.removeAttribute('aria-invalid');
    }
  }

  function populateTimes(choice) {
    const previous = choice.time.value;
    const options = availableTimes(choice.date.value, japanNow());
    const placeholder = choice.date.value && options.length === 0 ? '選択できる時間がありません' : '時間を選択';
    const reserved = new Set(choices
      .filter(other => other !== choice && other.date.value === choice.date.value)
      .map(other => other.time.value));
    const slots = options.map(time => {
      const duplicate = reserved.has(time);
      const option = new Option(showTime(time) + (duplicate ? '（選択済み）' : ''), time);
      option.disabled = duplicate;
      return option;
    });
    choice.time.replaceChildren(new Option(placeholder, ''), ...slots);
    if (previous && !options.includes(previous)) {
      const expired = new Option(showTime(previous) + '（選択不可）', previous);
      expired.disabled = true;
      choice.time.add(expired);
    }
    choice.time.disabled = !choice.date.value || (options.length === 0 && !previous);
    choice.time.value = previous;
  }

  function changeDate(date) {
    const choice = currentChoice;
    if (choice.date.value !== date) choice.time.value = '';
    choice.date.value = date;
    choice.display.textContent = date ? date.replaceAll('-', '/') : '日付を選択';
    populateTimes(choice);
    clearErrors();
    choice.date.dispatchEvent(new Event('input', { bubbles: true }));
    calendar.close();
  }

  function drawCalendar() {
    const now = japanNow();
    const year = displayedMonth.getUTCFullYear();
    const month = displayedMonth.getUTCMonth() + 1;
    monthLabel.textContent = year + '年' + month + '月';
    const monthKey = iso(year, month, 1).slice(0, 7);
    previousMonth.disabled = monthKey <= now.date.slice(0, 7);
    nextMonth.disabled = monthKey >= now.deadline.slice(0, 7);
    calendarLimit.textContent = now.deadline >= now.date
      ? '選択可能な期間：' + showDate(now.deadline) + 'まで'
      : '現在選択できる期間がありません。';
    clearDate.disabled = !currentChoice.date.value;
    const offset = displayedMonth.getUTCDay();
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const rows = [];
    for (let cell = 0; cell < offset + days; cell += 7) {
      const row = document.createElement('tr');
      for (let column = 0; column < 7; column++) {
        const day = cell + column - offset + 1;
        const td = row.insertCell();
        if (day < 1 || day > days) continue;
        const date = iso(year, month, day);
        const reason = closedReason(date, now) || (availableTimes(date, now).length ? '' : '受付可能な時間なし');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = day;
        button.disabled = Boolean(reason);
        button.setAttribute('aria-label', reason ? showDate(date) + '、' + reason : showDate(date));
        button.setAttribute('aria-pressed', String(date === currentChoice.date.value));
        if (date === now.date) button.setAttribute('aria-current', 'date');
        button.addEventListener('click', () => {
          if (availableTimes(date, japanNow()).length) changeDate(date);
          else {
            drawCalendar();
            closeCalendar.focus();
          }
        });
        td.append(button);
      }
      rows.push(row);
    }
    const calendarBody = calendarTable.tBodies[0] || calendarTable.createTBody();
    calendarBody.replaceChildren(...rows);
    return calendarBody;
  }

  function moveMonth(step) {
    const companion = step > 0 ? previousMonth : nextMonth;
    const origin = step > 0 ? nextMonth : previousMonth;
    displayedMonth = new Date(Date.UTC(displayedMonth.getUTCFullYear(), displayedMonth.getUTCMonth() + step, 1));
    drawCalendar();
    if (origin.disabled) (companion.disabled ? closeCalendar : companion).focus();
  }

  for (const choice of choices) {
    choice.button.disabled = false;
    choice.button.addEventListener('click', () => {
      currentChoice = choice;
      const current = choice.date.value || japanNow().date;
      displayedMonth = fromIso(current.slice(0, 7) + '-01');
      const calendarBody = drawCalendar();
      calendar.showModal();
      const focus = calendarBody.querySelector('button[aria-pressed="true"]:not(:disabled)')
        || calendarBody.querySelector('button:not(:disabled)') || closeCalendar;
      focus.focus();
    });
    choice.time.addEventListener('focus', () => populateTimes(choice));
    choice.time.addEventListener('input', clearErrors);
  }

  previousMonth.addEventListener('click', () => moveMonth(-1));
  nextMonth.addEventListener('click', () => moveMonth(1));
  closeCalendar.addEventListener('click', () => calendar.close());
  clearDate.addEventListener('click', () => changeDate(''));
  calendar.addEventListener('close', () => currentChoice.button.focus());

  function validate() {
    clearErrors();
    const now = japanNow();
    const seen = new Set();
    const selected = [];
    const invalid = [];
    for (const [index, choice] of choices.entries()) {
      const date = choice.date.value;
      const time = choice.time.value;
      if (!date && !time) continue;
      let message = '';
      let field = choice.button;
      if (!date) message = '希望日を選択してください。';
      else if (closedReason(date, now) || !availableTimes(date, now).length) message = '選択できる営業日を選び直してください。';
      else {
        field = choice.time;
        if (!time) message = '希望時間を選択してください。';
        else if (!availableTimes(date, now).includes(time)) message = '選択できる予約開始時間を選び直してください。';
        else if (seen.has(date + 'T' + time)) message = '他の希望欄と異なる日時を選択してください。';
      }
      if (message) {
        choice.error.textContent = message;
        field.setAttribute('aria-invalid', 'true');
        invalid.push(field);
      } else {
        seen.add(date + 'T' + time);
        selected.push({ label: '第' + (index + 1) + '希望日時', value: showDate(date) + ' ' + showTime(time) });
      }
    }
    if (invalid.length) {
      invalid[0].focus();
      return null;
    }
    return selected;
  }

  return { validate };
})();
