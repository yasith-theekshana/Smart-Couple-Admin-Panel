import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ImageOff } from 'lucide-react';
import { useLocale } from '@/locales';
import { httpsUrl, type Status } from '@/features/articles/model';

export function Brand() {
  return (
    <div className="brand">
      <img src="/assets/smartcouple-icon.png" alt="" width="42" height="42" />
      <div>
        <strong>SmartCouple</strong>
        <span>{useLocale().t('editorial')}</span>
      </div>
    </div>
  );
}
export function Notice({ message, positive = false }: { message: string; positive?: boolean }) {
  const { t } = useLocale();
  return (
    <p className={positive ? 'notice positive' : 'notice'} role={positive ? 'status' : 'alert'}>
      {t(message)}
    </p>
  );
}
export function Empty({ message = 'empty' }: { message?: string }) {
  return (
    <div className="empty">
      <BookOpen aria-hidden="true" />
      <p>{useLocale().t(message)}</p>
    </div>
  );
}
export function Cover({ url, compact = false }: { url?: string | null; compact?: boolean }) {
  const { t } = useLocale();
  const safe = url && httpsUrl(url);
  const [failedUrl, setFailedUrl] = useState<string>();
  const failed = !!safe && failedUrl === safe;
  return (
    <div className={compact ? 'cover compact' : 'cover'}>
      <span className="cover-fallback">
        <ImageOff aria-hidden="true" />
        {failed && !compact && <span role="status">{t('coverUnavailable')}</span>}
      </span>
      {safe && (
        <img
          key={safe}
          src={safe}
          alt=""
          referrerPolicy="no-referrer"
          loading="lazy"
          hidden={failed}
          onError={() => setFailedUrl(safe)}
        />
      )}
    </div>
  );
}
export function Badge({ status }: { status: Status }) {
  return <span className={`badge ${status}`}>{useLocale().t(status)}</span>;
}
export function Confirm({
  title,
  children,
  action,
  cancel = 'cancel',
  busy = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  children?: ReactNode;
  action: string;
  cancel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLocale();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id="dialog-title">{t(title)}</h2>
      {children}
      <div className="row dialog-actions">
        <button className="button" type="button" autoFocus disabled={busy} onClick={onCancel}>
          {t(cancel)}
        </button>
        <button className="button danger" type="button" disabled={busy} onClick={onConfirm}>
          {t(busy ? 'loading' : action)}
        </button>
      </div>
    </dialog>
  );
}
