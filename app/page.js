'use client';

import { useEffect, useMemo, useState } from 'react';

const INITIAL_FORM = {
  surname: '',
  name: '',
  patronymic: '',
  passportSeries: '',
  passportNumber: '',
  passportDate: '',
  birthday: '',
  region: '',
  inn: '',
  email: '',
  userId: '',
  channel: 'LK_PL'
};

const FIELD_TITLES = {
  surname: 'Фамилия',
  name: 'Имя',
  patronymic: 'Отчество',
  passportSeries: 'Серия паспорта',
  passportNumber: 'Номер паспорта',
  passportDate: 'Дата выдачи',
  birthday: 'Дата рождения',
  region: 'Регион',
  inn: 'ИНН',
  email: 'Email для отправки ссылки',
  userId: 'ID пользователя (опционально)',
  channel: 'Канал тарифа'
};

function validateBase(form) {
  const nextErrors = {};

  if (!form.surname.trim()) nextErrors.surname = 'Укажите фамилию';
  if (!form.name.trim()) nextErrors.name = 'Укажите имя';
  if (!form.passportSeries.match(/^\d{4}$/)) nextErrors.passportSeries = 'Должно быть 4 цифры';
  if (!form.passportNumber.match(/^\d{6}$/)) nextErrors.passportNumber = 'Должно быть 6 цифр';
  if (!form.passportDate) nextErrors.passportDate = 'Укажите дату выдачи';
  if (!form.birthday) nextErrors.birthday = 'Укажите дату рождения';
  if (!form.region) nextErrors.region = 'Выберите регион';
  if (!form.inn.match(/^\d{10,12}$/)) nextErrors.inn = 'ИНН должен быть 10-12 цифр';

  return nextErrors;
}

function validateCreateOrder(form) {
  const nextErrors = validateBase(form);
  if (!form.channel.trim()) nextErrors.channel = 'Укажите канал тарифа';
  return nextErrors;
}

async function parseSafeJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function prettyJson(data) {
  return JSON.stringify(data, null, 2);
}

export default function Page() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [regions, setRegions] = useState([]);
  const [activeTab, setActiveTab] = useState('new');

  const [regionsLoading, setRegionsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [createOrderLoading, setCreateOrderLoading] = useState(false);
  const [precheckLoading, setPrecheckLoading] = useState(false);

  const [status, setStatus] = useState('Инициализация...');
  const [statusType, setStatusType] = useState('');

  const [paymentUrl, setPaymentUrl] = useState('');
  const [submitResponse, setSubmitResponse] = useState(null);
  const [createOrderResponse, setCreateOrderResponse] = useState(null);
  const [precheckResponse, setPrecheckResponse] = useState(null);

  useEffect(() => {
    const loadRegions = async () => {
      try {
        setRegionsLoading(true);
        const response = await fetch('/api/fl/regions', { cache: 'no-store' });
        const body = await parseSafeJson(response);

        if (!response.ok) {
          throw new Error(body?.error || 'Не удалось загрузить регионы');
        }

        const normalized = Array.isArray(body) ? body : [];
        normalized.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
        setRegions(normalized);
        setStatus('Регионы загружены. Можно отправлять заявку.');
        setStatusType('success');
      } catch (error) {
        setStatus(error.message || 'Ошибка загрузки регионов');
        setStatusType('error');
      } finally {
        setRegionsLoading(false);
      }
    };

    loadRegions();
  }, []);

  const canSubmit = useMemo(
    () => !submitLoading && !regionsLoading && !createOrderLoading && !precheckLoading,
    [submitLoading, regionsLoading, createOrderLoading, precheckLoading]
  );

  const canCreateOrder = useMemo(
    () => !submitLoading && !regionsLoading && !createOrderLoading && !precheckLoading,
    [submitLoading, regionsLoading, createOrderLoading, precheckLoading]
  );

  const canPrecheck = useMemo(
    () => !submitLoading && !regionsLoading && !createOrderLoading && !precheckLoading,
    [submitLoading, regionsLoading, createOrderLoading, precheckLoading]
  );

  const hasDebugData = Boolean(submitResponse || createOrderResponse || precheckResponse);

  const onFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const onPrecheck = async () => {
    const validationErrors = validateBase(form);
    setErrors(validationErrors);
    setPaymentUrl('');
    setCreateOrderResponse(null);

    if (Object.keys(validationErrors).length > 0) {
      setStatus('Исправьте ошибки формы');
      setStatusType('error');
      return;
    }

    try {
      setPrecheckLoading(true);
      setStatus('Проверка данных через IRBIS...');
      setStatusType('');

      const response = await fetch('/api/fl/irbis-client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      const body = await parseSafeJson(response);
      setPrecheckResponse(body);

      if (!response.ok) {
        throw new Error(body?.error || 'IRBIS вернул ошибку');
      }

      setStatus('IRBIS pre-check выполнен');
      setStatusType('success');
    } catch (error) {
      setStatus(error.message || 'Ошибка pre-check');
      setStatusType('error');
    } finally {
      setPrecheckLoading(false);
    }
  };

  const onSubmitCheck = async (event) => {
    event.preventDefault();

    const validationErrors = validateBase(form);
    setErrors(validationErrors);
    setSubmitResponse(null);
    setPaymentUrl('');

    if (Object.keys(validationErrors).length > 0) {
      setStatus('Исправьте ошибки формы');
      setStatusType('error');
      return;
    }

    try {
      setSubmitLoading(true);
      setStatus('Отправляю заявку на проверку...');
      setStatusType('');

      const response = await fetch('/api/fl/submit-check', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      const body = await parseSafeJson(response);
      setSubmitResponse(body);

      if (!response.ok) {
        throw new Error(body?.error || 'Не удалось отправить заявку');
      }

      setStatus('Заявка на проверку успешно отправлена');
      setStatusType('success');
    } catch (error) {
      setStatus(error.message || 'Ошибка отправки заявки');
      setStatusType('error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const onCreateOrder = async () => {
    const validationErrors = validateCreateOrder(form);
    setErrors(validationErrors);
    setCreateOrderResponse(null);
    setPaymentUrl('');

    if (Object.keys(validationErrors).length > 0) {
      setStatus('Исправьте ошибки формы');
      setStatusType('error');
      return;
    }

    try {
      setCreateOrderLoading(true);
      setStatus('Формирую ссылку на оплату...');
      setStatusType('');

      const response = await fetch('/api/fl/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          userId: form.userId ? Number(form.userId) : undefined
        })
      });

      const body = await parseSafeJson(response);
      setCreateOrderResponse(body);

      if (!response.ok) {
        throw new Error(body?.error || body?.type || 'Ошибка создания заказа');
      }

      if (body?.url) {
        setPaymentUrl(body.url);
      }

      setStatus('Ссылка на оплату сформирована');
      setStatusType('success');
    } catch (error) {
      setStatus(error.message || 'Ошибка создания заказа');
      setStatusType('error');
    } finally {
      setCreateOrderLoading(false);
    }
  };

  return (
    <main className="page-root">
      <aside className="side-rail" aria-label="Навигация">
        <div className="rail-logo">П</div>
        <button type="button" className="rail-item active">
          Главная
        </button>
        <button type="button" className="rail-item">
          Сервисы
        </button>
        <button type="button" className="rail-item">
          Заявки
        </button>
        <button type="button" className="rail-item">
          Профиль
        </button>
      </aside>

      <div className="workspace">
        <header className="top-bar">
          <div className="top-bar-title">Личный кабинет</div>
          <div className="top-bar-meta">
            <span className="meta-chip">Баланс: 0 ₽</span>
            <span className="meta-avatar">EG</span>
          </div>
        </header>

        <section className="hero-banner">
          <div className="hero-inner">
            <div className="hero-controls">
              <button type="button" className="hero-pill">
                ← На главную
              </button>
              <button type="button" className="hero-pill subtle">
                Сервисы
              </button>
            </div>

            <h1>Проверка физического лица</h1>
            <p>Предварительная проверка собственников перед покупкой недвижимости.</p>
          </div>

          <div className="hero-figure" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>

        <section className="surface-card">
          <div className="surface-head">
            <div className="tabs">
              <button
                type="button"
                className={`tab-button ${activeTab === 'new' ? 'active' : ''}`}
                onClick={() => setActiveTab('new')}>
                Новая заявка
              </button>
              <button
                type="button"
                className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}>
                История проверок
              </button>
            </div>

            <button type="button" className="outline-action">
              Скачать пример отчета
            </button>
          </div>

          {activeTab === 'new' ? (
            <form onSubmit={onSubmitCheck} className="request-form">
              <section className="form-section">
                <h2>Личные данные</h2>
                <div className="fields-grid">
                  <div className="field">
                    <label htmlFor="surname">
                      {FIELD_TITLES.surname}
                      <span className="req">*</span>
                    </label>
                    <input id="surname" name="surname" value={form.surname} onChange={onFieldChange} />
                    {errors.surname ? <span className="error">{errors.surname}</span> : null}
                  </div>

                  <div className="field">
                    <label htmlFor="name">
                      {FIELD_TITLES.name}
                      <span className="req">*</span>
                    </label>
                    <input id="name" name="name" value={form.name} onChange={onFieldChange} />
                    {errors.name ? <span className="error">{errors.name}</span> : null}
                  </div>

                  <div className="field">
                    <label htmlFor="patronymic">{FIELD_TITLES.patronymic}</label>
                    <input id="patronymic" name="patronymic" value={form.patronymic} onChange={onFieldChange} />
                  </div>

                  <div className="field">
                    <label htmlFor="birthday">
                      {FIELD_TITLES.birthday}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="birthday"
                      name="birthday"
                      type="date"
                      value={form.birthday}
                      onChange={onFieldChange}
                    />
                    {errors.birthday ? <span className="error">{errors.birthday}</span> : null}
                  </div>
                </div>
              </section>

              <section className="form-section">
                <h2>Паспортные данные</h2>
                <div className="fields-grid">
                  <div className="field">
                    <label htmlFor="passportSeries">
                      {FIELD_TITLES.passportSeries}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="passportSeries"
                      name="passportSeries"
                      value={form.passportSeries}
                      onChange={onFieldChange}
                      inputMode="numeric"
                      maxLength={4}
                    />
                    {errors.passportSeries ? <span className="error">{errors.passportSeries}</span> : null}
                  </div>

                  <div className="field">
                    <label htmlFor="passportNumber">
                      {FIELD_TITLES.passportNumber}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="passportNumber"
                      name="passportNumber"
                      value={form.passportNumber}
                      onChange={onFieldChange}
                      inputMode="numeric"
                      maxLength={6}
                    />
                    {errors.passportNumber ? <span className="error">{errors.passportNumber}</span> : null}
                  </div>

                  <div className="field">
                    <label htmlFor="passportDate">
                      {FIELD_TITLES.passportDate}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="passportDate"
                      name="passportDate"
                      type="date"
                      value={form.passportDate}
                      onChange={onFieldChange}
                    />
                    {errors.passportDate ? <span className="error">{errors.passportDate}</span> : null}
                  </div>

                  <div className="field">
                    <label htmlFor="region">
                      {FIELD_TITLES.region}
                      <span className="req">*</span>
                    </label>
                    <select
                      id="region"
                      name="region"
                      value={form.region}
                      onChange={onFieldChange}
                      disabled={regionsLoading}>
                      <option value="">{regionsLoading ? 'Загрузка...' : 'Выберите регион'}</option>
                      {regions.map((region) => (
                        <option key={region.value} value={String(region.value)}>
                          {region.label}
                        </option>
                      ))}
                    </select>
                    {errors.region ? <span className="error">{errors.region}</span> : null}
                  </div>

                  <div className="field full">
                    <label htmlFor="inn">
                      {FIELD_TITLES.inn}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="inn"
                      name="inn"
                      value={form.inn}
                      onChange={onFieldChange}
                      inputMode="numeric"
                      maxLength={12}
                    />
                    {errors.inn ? <span className="error">{errors.inn}</span> : null}
                  </div>
                </div>
              </section>

              <section className="form-section">
                <div className="section-head">
                  <h2>Параметры отправки</h2>
                  <button type="button" className="ghost-action" onClick={onPrecheck} disabled={!canPrecheck}>
                    {precheckLoading ? 'Проверяю...' : 'IRBIS pre-check'}
                  </button>
                </div>

                <div className="fields-grid">
                  <div className="field">
                    <label htmlFor="email">{FIELD_TITLES.email}</label>
                    <input id="email" name="email" value={form.email} onChange={onFieldChange} />
                  </div>

                  <div className="field">
                    <label htmlFor="userId">{FIELD_TITLES.userId}</label>
                    <input id="userId" name="userId" value={form.userId} onChange={onFieldChange} />
                  </div>

                  <div className="field full">
                    <label htmlFor="channel">
                      {FIELD_TITLES.channel}
                      <span className="req">*</span>
                    </label>
                    <input id="channel" name="channel" value={form.channel} onChange={onFieldChange} />
                    {errors.channel ? <span className="error">{errors.channel}</span> : null}
                  </div>
                </div>
              </section>

              <section className="confirm-section">
                <h2>Подтверждение заявки</h2>
                <button type="button" className="consent-link">
                  Скачать согласие на обработку персональных данных
                </button>

                <div className="note">
                  Перед подтверждением заявки необходимо подписать с клиентом согласие на обработку персональных
                  данных.
                </div>
                <div className="note">После оплаты отчет отправляется на email, если он указан в форме.</div>

                <div className={`status-line ${statusType}`}>{status}</div>

                {paymentUrl ? (
                  <a className="payment-link" href={paymentUrl} target="_blank" rel="noreferrer">
                    Открыть сформированную ссылку на оплату
                  </a>
                ) : null}

                <div className="checkout-row">
                  <div className="price-placeholder">
                    <span>Стоимость проверки</span>
                    <strong>Рассчитывается после валидации заявки</strong>
                  </div>

                  <div className="checkout-actions">
                    <button className="pay-button" type="button" onClick={onCreateOrder} disabled={!canCreateOrder}>
                      {createOrderLoading ? 'Формирую...' : 'Сформировать ссылку на оплату'}
                    </button>
                    <button className="submit-button" type="submit" disabled={!canSubmit}>
                      {submitLoading ? 'Отправляю...' : 'Отправить заявку'}
                    </button>
                  </div>
                </div>
              </section>
            </form>
          ) : (
            <div className="history-placeholder">
              <h3>История проверок</h3>
              <p>В текущем MVP история не сохраняется. Этот раздел добавим следующим этапом.</p>
            </div>
          )}

          <details className="debug-panel" open={hasDebugData}>
            <summary>Технический ответ сервиса</summary>
            <div className="debug-grid">
              <article>
                <h4>submit-check</h4>
                <pre>{prettyJson(submitResponse)}</pre>
              </article>
              <article>
                <h4>create-order</h4>
                <pre>{prettyJson(createOrderResponse)}</pre>
              </article>
              <article>
                <h4>IRBIS pre-check</h4>
                <pre>{prettyJson(precheckResponse)}</pre>
              </article>
            </div>
          </details>
        </section>
      </div>
    </main>
  );
}
