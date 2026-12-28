// src/components/MobileTabBar.jsx
// Sadece mobilde görünen sabit alt gezinme çubuğu.

import { FaHome, FaUniversity, FaListAlt, FaStar, FaBrain } from 'react-icons/fa';

const TAB_ITEMS = [
  { id: 'anasayfa', label: 'Ana Sayfa', icon: FaHome },
  { id: 'universiteler', label: 'Üniversiteler', icon: FaUniversity },
  { id: 'karsilastir', label: 'Kıyas', icon: FaListAlt, badge: 'compare' },
  { id: 'tercihlerim', label: 'Tercihlerim', icon: FaStar, badge: 'favorites' },
  { id: 'test', label: 'Test', icon: FaBrain },
];

export function MobileTabBar({ activeTab, setActiveTab, compareCount, favoritesCount }) {
  const badgeOf = (item) => {
    if (item.badge === 'compare') return compareCount;
    if (item.badge === 'favorites') return favoritesCount;
    return 0;
  };

  return (
    <nav className="mobile-tabbar" aria-label="Alt gezinme">
      {TAB_ITEMS.map((item) => {
        const Icon = item.icon;
        const count = badgeOf(item);
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`mobile-tabbar-item ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => setActiveTab(item.id)}
          >
            <Icon />
            {count > 0 && <span className="mobile-tabbar-badge">{count}</span>}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default MobileTabBar;
