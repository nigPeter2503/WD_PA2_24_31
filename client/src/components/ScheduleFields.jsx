import { formatMoney } from '../utils/format.js';
import { buildTimeOptions, splitResources } from '../utils/schedule.js';
import EmptyState from './EmptyState.jsx';

// The fields the clash check and the proposal share (G5): date, start time, package,
// make-up artist, photographer and room. Packages come from GET /api/catalog; people, rooms
// and opening hours from GET /api/resources. Every field has a visible label and its own message.
// resourcesNote: why people and rooms are not there yet (no day chosen, loading, error), or null.
// onDateBlur: optional, called when the date field loses focus.
function ScheduleFields({
  idPrefix,
  values,
  errors,
  onChange,
  onDateBlur,
  packages,
  resources,
  resourcesNote,
  fieldRefs,
}) {
  const chosenPackage = packages.find((item) => item.id === values.packageId);
  const { makeupArtistId: makeupArtists, photographerId: photographers, roomId: rooms } = splitResources(resources);
  const timeOptions = buildTimeOptions(resources?.openTime, resources?.closeTime, values.time);

  const id = (field) => `${idPrefix}-${field}`;
  const fieldProps = (field, hintId) => ({
    'aria-describedby': [hintId, errors[field] ? `${id(field)}-error` : null].filter(Boolean).join(' ') || undefined,
    'aria-invalid': errors[field] ? 'true' : undefined,
    className: errors[field] ? 'input-error' : undefined,
    id: id(field),
    name: field,
    onChange,
    ref: (element) => {
      fieldRefs.current[field] = element;
    },
    value: values[field],
  });
  // A label points at its control only when the control is there; an empty list shows a message instead.
  const fieldLabel = (field, text, hasControl) =>
    hasControl ? <label htmlFor={id(field)}>{text}</label> : <p className='form-label'>{text}</p>;
  const fieldError = (field) =>
    errors[field] ? (
      <p className='field-error' id={`${id(field)}-error`}>
        {errors[field]}
      </p>
    ) : null;

  return (
    <div className='schedule-fields'>
      <div className='form-field'>
        <label htmlFor={id('date')}>Ngày chụp</label>
        <input type='date' {...fieldProps('date')} onBlur={onDateBlur} />
        {fieldError('date')}
      </div>

      <div className='form-field'>
        <label htmlFor={id('time')}>Giờ bắt đầu chụp</label>
        <select {...fieldProps('time', `${id('time')}-hint`)}>
          <option value=''>Chọn giờ</option>
          {timeOptions.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </select>
        <p className='form-note' id={`${id('time')}-hint`}>
          Makeup (nếu có) là 60 phút ngay trước giờ chụp.
        </p>
        {fieldError('time')}
      </div>

      <div className='form-field schedule-field-wide'>
        {fieldLabel('packageId', 'Gói chụp', packages.length > 0)}
        {packages.length === 0 ? (
          <EmptyState message='Danh mục chưa có gói chụp nào.' />
        ) : (
          <select {...fieldProps('packageId', `${id('packageId')}-hint`)}>
            <option value=''>Chọn gói chụp</option>
            {packages.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.durationMinutes} phút · {formatMoney(item.price)}/{item.priceUnit}
              </option>
            ))}
          </select>
        )}
        <p className='form-note' id={`${id('packageId')}-hint`}>
          {chosenPackage
            ? `${chosenPackage.name}: chụp ${chosenPackage.durationMinutes} phút, ${chosenPackage.includesMakeup ? 'đã gồm makeup' : 'chưa gồm makeup'}.`
            : 'Thời lượng của gói quyết định giờ kết thúc buổi chụp.'}
        </p>
        {fieldError('packageId')}
      </div>

      <div className='form-field'>
        {fieldLabel('makeupArtistId', 'Chuyên viên makeup', makeupArtists.length > 0)}
        {makeupArtists.length === 0 ? (
          <EmptyState message={resourcesNote ?? 'Lịch ngày này chưa có chuyên viên makeup.'} />
        ) : (
          <select {...fieldProps('makeupArtistId')}>
            <option value=''>{chosenPackage?.includesMakeup ? 'Chọn chuyên viên makeup' : 'Không có makeup'}</option>
            {makeupArtists.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        )}
        {fieldError('makeupArtistId')}
      </div>

      <div className='form-field'>
        {fieldLabel('photographerId', 'Nhiếp ảnh gia', photographers.length > 0)}
        {photographers.length === 0 ? (
          <EmptyState message={resourcesNote ?? 'Lịch ngày này chưa có nhiếp ảnh gia.'} />
        ) : (
          <select {...fieldProps('photographerId')}>
            <option value=''>Chọn nhiếp ảnh gia</option>
            {photographers.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        )}
        {fieldError('photographerId')}
      </div>

      <div className='form-field'>
        {fieldLabel('roomId', 'Phòng chụp', rooms.length > 0)}
        {rooms.length === 0 ? (
          <EmptyState message={resourcesNote ?? 'Lịch ngày này chưa có phòng chụp.'} />
        ) : (
          <select {...fieldProps('roomId')}>
            <option value=''>Chọn phòng chụp</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        )}
        {fieldError('roomId')}
      </div>
    </div>
  );
}

export default ScheduleFields;
