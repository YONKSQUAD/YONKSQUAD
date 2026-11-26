import { useState } from 'react';

/** Estado sencillo de formulario con errores por campo devueltos por la API. */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (key) => (e) => {
    const v = e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e;
    setValues((s) => ({ ...s, [key]: v }));
    setErrors((er) => (er[key] ? { ...er, [key]: undefined } : er));
  };
  return { values, setValues, errors, setErrors, set };
}

export function fieldProps(form, key, id = key) {
  return {
    id,
    value: form.values[key] ?? '',
    onChange: form.set(key),
    'aria-invalid': form.errors[key] ? 'true' : undefined,
    'aria-describedby': form.errors[key] ? `${id}-err` : undefined,
  };
}

export function FieldError({ form, name, id = name }) {
  return form.errors[name] ? <span className="error-text" id={`${id}-err`}>{form.errors[name]}</span> : null;
}
