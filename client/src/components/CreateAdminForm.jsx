import { useRef, useState } from 'react';
import useApiAction from '../hooks/useApiAction.js';
import useManagementFields from '../hooks/useManagementFields.js';
import { countCharacters } from '../utils/format.js';
import ManagementField from './ManagementField.jsx';

const emptyAccount = { name: '', email: '', password: '' };

function validate({ name, email, password }) {
  const errors = {};
  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const passwordLength = countCharacters(password);
  if (!cleanName) {
    errors.name = 'Vui lòng nhập họ tên.';
  } else if (countCharacters(cleanName) > 100) {
    errors.name = 'Họ tên tối đa 100 ký tự.';
  }
  if (!cleanEmail) {
    errors.email = 'Vui lòng nhập e-mail.';
  } else if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(cleanEmail)) {
    errors.email = 'E-mail không hợp lệ.';
  }
  if (passwordLength < 8 || passwordLength > 64) {
    errors.password = 'Mật khẩu từ 8 đến 64 ký tự.';
  }
  return errors;
}

function CreateAdminForm({ onCreated }) {
  const { send, isSending, error, clearError } = useApiAction();
  const alertRef = useRef(null);
  const [notice, setNotice] = useState('');
  const clearFeedback = () => {
    clearError();
    setNotice('');
  };
  const form = useManagementFields(emptyAccount, validate, error, clearFeedback);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSending) return;
    clearFeedback();
    if (!form.check()) return;

    const { name, email, password } = form.values;
    send(
      '/api/admins',
      { method: 'POST', body: { name: name.trim(), email: email.trim(), password } },
      (admin) => {
        onCreated(admin);
        form.reset();
        setNotice(`Đã tạo tài khoản Admin cho ${admin.name}.`);
      },
      (failure) => form.focusAfterError(failure, alertRef),
    );
  };

  return (
    <section aria-labelledby='create-admin-title' className='card management-stack'>
      <h2 id='create-admin-title'>Tạo tài khoản Admin</h2>
      <form className='management-stack' noValidate onSubmit={handleSubmit}>
        <ManagementField label='Họ tên' autoComplete='off' readOnly={isSending} type='text' {...form.field('name')} />
        <ManagementField label='E-mail' autoComplete='off' readOnly={isSending} type='email' {...form.field('email')} />
        <ManagementField
          autoComplete='new-password'
          label='Mật khẩu'
          readOnly={isSending}
          type='password'
          {...form.field('password')}
        />
        <p className='form-alert' ref={alertRef} role='alert' tabIndex={-1}>
          {error?.message}
        </p>
        <div>
          <button className='button button-primary' disabled={isSending} type='submit'>
            {isSending ? 'Đang tạo tài khoản…' : 'Tạo Admin'}
          </button>
        </div>
        {notice && (
          <p className='management-success' role='status'>
            {notice}
          </p>
        )}
      </form>
    </section>
  );
}

export default CreateAdminForm;
