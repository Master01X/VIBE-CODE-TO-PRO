export const ComingLaterTag = ({ className = 'tag' }: { readonly className?: string }) => (
  <span className={className}>Coming later</span>
);

export const ComingLaterButton = ({
  label,
  className = 'tg lock',
}: {
  readonly label: string;
  readonly className?: string;
}) => (
  <button
    className={className}
    type="button"
    disabled
    aria-label={`${label}: Coming later`}
    title={`${label} · Coming later`}
  />
);

export const ComingLaterRow = ({
  label,
  helper,
}: {
  readonly label: string;
  readonly helper?: string;
}) => (
  <div className="r" aria-disabled="true">
    <ComingLaterButton label={label} />
    <span className="sp">{label}</span>
    {helper ? <span className="mu sm">{helper}</span> : <ComingLaterTag className="tag lock" />}
  </div>
);

export const ComingLaterCard = ({
  title,
  detail,
}: {
  readonly title: string;
  readonly detail: string;
}) => (
  <section className="pn tools-card" aria-label={title} aria-disabled="true">
    <header className="ph">
      <h2 className="h2">{title}</h2>
      <ComingLaterTag className="tag" />
    </header>
    <div className="pb">
      <p className="mu">{detail}</p>
    </div>
  </section>
);
