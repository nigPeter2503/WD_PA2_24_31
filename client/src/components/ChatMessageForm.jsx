import { useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import { countCharacters } from '../utils/format.js';

// Limits and messages from POST /api/conversations/:id/messages (docs/api/03-conversations.md).
const TEXT_MAX = 1000;

function validate(text) {
  const cleanText = text.trim();
  if (cleanText === '') {
    return 'Vui lòng nhập nội dung tin nhắn.';
  }
  if (countCharacters(cleanText) > TEXT_MAX) {
    return 'Tin nhắn tối đa 1000 ký tự.';
  }
  return null;
}

// The chat message form (G3 for the customer, G4 for the Admin's reply).
// The conversation the API answers with replaces the one on screen.
function ChatMessageForm({
  conversationId,
  onSent,
  title = 'Nhắn tin cho studio',
  label = 'Tin nhắn của bạn',
  submitLabel = 'Gửi tin nhắn',
}) {
  const { token } = useAuth();
  const textRef = useRef(null);
  const [text, setText] = useState('');
  const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
  const [apiFieldErrors, setApiFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const textError = (hasTriedSubmit ? validate(text) : null) ?? apiFieldErrors.text;
  const describedBy = ['chat-text-hint', textError ? 'chat-text-error' : null].filter(Boolean).join(' ');

  const handleChange = (event) => {
    setText(event.target.value);
    setApiFieldErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending) {
      return;
    }
    setHasTriedSubmit(true);
    setFormError('');
    setApiFieldErrors({});
    if (validate(text)) {
      textRef.current.focus();
      return;
    }

    setIsSending(true);
    try {
      const conversation = await apiRequest(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: 'POST',
        token,
        body: { kind: 'text', text: text.trim() },
      });
      onSent(conversation);
      setText('');
      setHasTriedSubmit(false);
    } catch (error) {
      if (error.status === 400) {
        setApiFieldErrors(error.fields);
        if (error.fields.text) {
          textRef.current.focus();
        }
      }
      const kindError = error.status === 400 && error.fields.kind ? ` ${error.fields.kind}` : '';
      setFormError(`${error.message}${kindError}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form aria-labelledby='chat-form-title' className='chat-form' noValidate onSubmit={handleSubmit}>
      <h3 id='chat-form-title'>{title}</h3>
      <div className='form-alert' role='alert'>
        {formError}
      </div>
      <div className='form-field'>
        <label htmlFor='chat-text'>{label}</label>
        <textarea
          aria-describedby={describedBy}
          aria-invalid={textError ? 'true' : undefined}
          className={textError ? 'input-error' : undefined}
          id='chat-text'
          name='text'
          onChange={handleChange}
          ref={textRef}
          rows='3'
          value={text}
        />
        <p className='form-note' id='chat-text-hint'>
          Tối đa 1000 ký tự.
        </p>
        {textError && (
          <p className='field-error' id='chat-text-error'>
            {textError}
          </p>
        )}
      </div>
      <button className='button button-primary chat-form-submit' disabled={isSending} type='submit'>
        {isSending ? 'Đang gửi…' : submitLabel}
      </button>
    </form>
  );
}

export default ChatMessageForm;
