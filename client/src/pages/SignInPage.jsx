import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getSignInTarget } from '../auth/roles.js';
import useAuth from '../auth/useAuth.js';
import usePageTitle from '../hooks/usePageTitle.js';

// Limits and messages from docs/api/01-auth.md.
const EMAIL_MAX = 254;
const PASSWORD_MAX = 64;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

function validate({ email, password }) {
  const errors = {};
  const cleanEmail = email.trim();
  if (cleanEmail === '') {
    errors.email = 'Vui lòng nhập e-mail.';
  } else if (cleanEmail.length > EMAIL_MAX || !EMAIL_PATTERN.test(cleanEmail)) {
    errors.email = 'E-mail không hợp lệ.';
  }
  if (password === '') {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if ([...password].length > PASSWORD_MAX) {
    errors.password = 'Mật khẩu tối đa 64 ký tự.';
  }
  return errors;
}

function SignInPage() {
  const { user, hasExpired, signIn } = useAuth();
  const location = useLocation();
  usePageTitle('Đăng nhập');
  const expiredRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [values, setValues] = useState({ email: '', password: '' });
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [apiFieldErrors, setApiFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // The page the user was on is gone, and focus with it: put it on the reason, before the form.
  useEffect(() => {
    expiredRef.current?.focus();
  }, []);

  const from = typeof location.state?.from === 'string' ? location.state.from : null;

  if (user) {
    return <Navigate to={getSignInTarget(user.role, from)} replace />;
  }

  const clientErrors = hasTriedSubmit ? validate(values) : {};
  const emailError = clientErrors.email ?? apiFieldErrors.email;
  const passwordError = clientErrors.password ?? apiFieldErrors.password;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setApiFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }
    setHasTriedSubmit(true);
    setFormError('');
    setApiFieldErrors({});

    const errors = validate(values);
    if (errors.email) {
      emailRef.current.focus();
      return;
    }
    if (errors.password) {
      passwordRef.current.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      // On success the user is set and this page redirects (see the check above).
      await signIn(values.email.trim(), values.password);
    } catch (error) {
      if (error.status === 400) {
        setApiFieldErrors(error.fields);
      }
      setFormError(error.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className='page'>
      <h1>Đăng nhập</h1>
      {hasExpired && (
        <p ref={expiredRef} className='form-alert' role='status' tabIndex={-1}>
          Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.
        </p>
      )}
      <p className='page-lead'>
        {from ? 'Bạn cần đăng nhập để mở trang này.' : 'Đăng nhập để vào trang của bạn tại GradStudio.'}
      </p>
      <form className='sign-in-form' noValidate onSubmit={handleSubmit}>
        <div className='form-alert' role='alert'>
          {formError}
        </div>
        <div className='form-field'>
          <label htmlFor='sign-in-email'>E-mail</label>
          <input
            ref={emailRef}
            id='sign-in-email'
            name='email'
            type='email'
            autoComplete='username'
            className={emailError ? 'input-error' : undefined}
            value={values.email}
            aria-invalid={emailError ? 'true' : undefined}
            aria-describedby={emailError ? 'sign-in-email-error' : undefined}
            onChange={handleChange}
          />
          {emailError && (
            <p className='field-error' id='sign-in-email-error'>
              {emailError}
            </p>
          )}
        </div>
        <div className='form-field'>
          <label htmlFor='sign-in-password'>Mật khẩu</label>
          <input
            ref={passwordRef}
            id='sign-in-password'
            name='password'
            type='password'
            autoComplete='current-password'
            className={passwordError ? 'input-error' : undefined}
            value={values.password}
            aria-invalid={passwordError ? 'true' : undefined}
            aria-describedby={passwordError ? 'sign-in-password-error' : undefined}
            onChange={handleChange}
          />
          {passwordError && (
            <p className='field-error' id='sign-in-password-error'>
              {passwordError}
            </p>
          )}
        </div>
        <button className='button button-primary' type='submit' disabled={isSubmitting}>
          {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </div>
  );
}

export default SignInPage;
