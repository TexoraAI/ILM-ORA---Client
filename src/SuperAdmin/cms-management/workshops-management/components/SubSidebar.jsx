'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SUB_NAV, BASE_PATH } from '../data/nav';
import Icon from './Icon';

/** Second sidebar (like Workspace). The first sidebar belongs to your existing superadmin layout. */
export default function SubSidebar({ collapsed, mobileOpen, onToggle }) {
  const pathname = usePathname() || '';
  const rest = pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length).split('/').filter(Boolean)[0] : '';
  const active = rest || 'overview';

  return (
    <aside className={'wmx-sub' + (collapsed ? ' is-col' : '') + (mobileOpen ? ' is-open' : '')} aria-label="Workshops sidebar">
      <div className="wmx-sub-h">
        <div className="wmx-sub-t">
          <span className="wmx-sub-ic" role={collapsed ? 'button' : undefined} tabIndex={collapsed ? 0 : undefined} aria-label={collapsed ? 'Expand sidebar' : undefined} style={collapsed ? { cursor: 'pointer' } : undefined} onClick={collapsed ? onToggle : undefined} onKeyDown={collapsed ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onToggle()) : undefined}><Icon name="grid" size={15} /></span>
          <b className="wmx-lb">Workshops</b>
        </div>
        <button type="button" className="wmx-sub-btn" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} title={collapsed ? 'Expand' : 'Collapse'}>
          <Icon name="menu" size={16} />
        </button>
      </div>
      <nav className="wmx-nav">
        {SUB_NAV.map((g) => (
          <div key={g.group}>
            <div className="wmx-grp">{g.group}</div>
            {g.items.map((it) => (
              <Link
                key={it.key}
                href={it.key === 'overview' ? BASE_PATH : `${BASE_PATH}/${it.key}`}
                className={'wmx-link' + (active === it.key ? ' on' : '')}
                title={it.label}
                aria-current={active === it.key ? 'page' : undefined}
              >
                <Icon name={it.icon} />
                <span className="wmx-lb">{it.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
