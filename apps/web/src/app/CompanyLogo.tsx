import { companyLogo } from '../content/companies/logos.js';
import './CompanyLogo.css';

/**
 * A company's logo on the white tile that logos are drawn for, the same in both themes. The name is
 * always in text beside it (visible or read out), so the picture itself says nothing twice.
 */
export function CompanyLogo({ name, titled = false }: { name: string; titled?: boolean }) {
  const logo = companyLogo(name);
  if (logo === undefined) return null;
  return (
    <span className="clogo" data-wide={logo.ratio > 1.8 || undefined} title={titled ? name : undefined} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}companies/${logo.file}`} alt="" width={Math.round(logo.ratio * 18)} height={18} loading="lazy" decoding="async" />
    </span>
  );
}
