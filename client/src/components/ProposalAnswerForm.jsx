import { useRef, useState } from 'react';
import { apiRequest, isOutdated } from '../api/client.js';
import useAuth from '../auth/useAuth.js';
import { countCharacters } from '../utils/format.js';

// Limits and messages of POST /api/proposals/:id/answer (docs/api/03-conversations.md).
const TEXT_MAX = 1000;

// G6: the customer agrees to or declines a waiting proposal, with an optional message.
// The conversation the API answers with (the new answer message last) replaces the one on screen.
// onOutdated: the proposal was answered elsewhere, so the page reads the conversation again.
function ProposalAnswerForm({ proposalId, onAnswered, onOutdated }) {
  const { token } = useAuth();
  const textRef = useRef(null);
  const [text, setText] = useState('');
  const [textError, setTextError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const fieldId = `answer-${proposalId}`;

  const handleChange = (event) => {
    setText(event.target.value);
    setTextError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const answer = event.nativeEvent.submitter?.value;
    if (isSending || (answer !== 'agree' && answer !== 'decline')) {
      return;
    }
    setFormError('');
    if (countCharacters(text.trim()) > TEXT_MAX) {
      setTextError('Tin nhắn tối đa 1000 ký tự.');
      textRef.current.focus();
      return;
    }

    setIsSending(true);
    try {
      const conversation = await apiRequest(`/api/proposals/${encodeURIComponent(proposalId)}/answer`, {
        method: 'POST',
        token,
        body: { answer, text: text.trim() },
      });
      onAnswered(conversation, answer);
    } catch (error) {
      if (isOutdated(error)) {
        onOutdated(error);
        return;
      }
      if (error.status === 400 && error.fields.text) {
        setTextError(error.fields.text);
        textRef.current.focus();
      }
      const answerError = error.status === 400 && error.fields.answer ? ` ${error.fields.answer}` : '';
      setFormError(`${error.message}${answerError}`);
    } finally {
      setIsSending(false);
    }
  };

  const describedBy = [`${fieldId}-hint`, textError ? `${fieldId}-error` : null].filter(Boolean).join(' ');

  return (
    <form aria-label='Trả lời đề xuất của studio' className='answer-form' noValidate onSubmit={handleSubmit}>
      <div className='form-alert' role='alert'>
        {formError}
      </div>
      <div className='form-field'>
        <label htmlFor={fieldId}>Lời nhắn kèm câu trả lời (không bắt buộc)</label>
        <textarea
          aria-describedby={describedBy}
          aria-invalid={textError ? 'true' : undefined}
          className={textError ? 'input-error' : undefined}
          id={fieldId}
          onChange={handleChange}
          ref={textRef}
          rows='2'
          value={text}
        />
        <p className='form-note' id={`${fieldId}-hint`}>
          Tối đa 1000 ký tự. Đồng ý là chốt giờ này; lịch chỉ được giữ sau khi bạn đặt cọc 30% thành công.
        </p>
        {textError && (
          <p className='field-error' id={`${fieldId}-error`}>
            {textError}
          </p>
        )}
      </div>
      <div className='answer-actions'>
        <button className='button button-primary' disabled={isSending} name='answer' type='submit' value='agree'>
          Đồng ý
        </button>
        <button className='button button-secondary' disabled={isSending} name='answer' type='submit' value='decline'>
          Từ chối
        </button>
      </div>
    </form>
  );
}

export default ProposalAnswerForm;
