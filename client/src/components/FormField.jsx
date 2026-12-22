// Label + input + error message, so every form looks and behaves the same.
export default function FormField({ label, name, error, as = 'input', children, ...props }) {
  const Tag = as;
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <Tag name={name} id={name} aria-invalid={Boolean(error)} {...props}>
        {children}
      </Tag>
      {error && <span className="field-error" role="alert">{error}</span>}
    </label>
  );
}
