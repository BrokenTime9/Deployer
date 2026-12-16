import { AlertIcon } from './icons';

export default function Alert({ tone = 'info', title, children, action }) {
  return (
    <div className="alert" data-tone={tone} role={tone === 'error' ? 'alert' : 'status'}>
      <AlertIcon size={18} className="alert-icon" />
      <div className="alert-body">
        {title && <strong>{title}</strong>}
        {children && <p>{children}</p>}
      </div>
      {action && <div className="alert-action">{action}</div>}
    </div>
  );
}
