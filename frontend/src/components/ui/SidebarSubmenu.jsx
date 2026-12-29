import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'motion/react';

// Hydration-safe reduced-motion hook
const query = '(prefers-reduced-motion: reduce)';

function subscribe(onChange) {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

const EASE_OUT = [0.23, 1, 0.32, 1];
const FOLD = { duration: 0.32, ease: EASE_OUT };
const SLIDE = { type: 'spring', visualDuration: 0.35, bounce: 0.12 };

// Geometry in px matching CSS heights
const TITLE_HEIGHT = 40;
const ROW_HEIGHT = 36;
const TRUNK = 8;
const BEND = 7;
const REACH = 22;

const rowMiddle = (i) => i * ROW_HEIGHT + ROW_HEIGHT / 2;
const branchPath = (y) =>
  `M${TRUNK} ${y - BEND} Q${TRUNK} ${y} ${TRUNK + BEND} ${y} H${REACH}`;

/**
 * Adapted from https://21st.dev/@xevrion/components/xevrion-sidebar-submenu
 * Plain React (JavaScript) + CSS version using the already-installed `motion` package.
 */
export function SidebarSubmenu({
  sections,
  activeKey,
  onSelect,
  className = '',
}) {
  const reduceMotion = useReducedMotion();

  const findSpot = (key) => {
    for (let s = 0; s < sections.length; s += 1) {
      const idx = sections[s].items.findIndex((item) => item.key === key);
      if (idx !== -1) return { section: s, item: idx };
    }
    return { section: 0, item: 0 };
  };

  const [openSection, setOpenSection] = useState(() => findSpot(activeKey).section);

  useEffect(() => {
    if (activeKey) {
      setOpenSection(findSpot(activeKey).section);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  const currentSpot = findSpot(activeKey);
  const activeInOpen = openSection === currentSpot.section ? currentSpot.item : 0;

  return (
    <nav aria-label="Workspace navigation" className={`xev-submenu ${className}`}>
      <div className="xev-rail">
        <span aria-hidden="true" className="xev-rail-line" />
        <motion.span
          aria-hidden="true"
          className="xev-rail-indicator"
          initial={false}
          animate={{ y: openSection * TITLE_HEIGHT }}
          transition={reduceMotion ? { duration: 0 } : SLIDE}
          style={{ backgroundColor: sections[openSection]?.tone || '#059669' }}
        />

        {sections.map((section, s) => {
          const isOpen = s === openSection;
          return (
            <div key={section.title} style={{ '--tone': section.tone }}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenSection(s)}
                className={`xev-section-btn ${isOpen ? 'open' : ''}`}
              >
                {section.title}
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="items"
                    className="xev-fold"
                    initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1, transition: FOLD }}
                    exit={
                      reduceMotion
                        ? { opacity: 0, transition: { duration: 0.1 } }
                        : { height: 0, opacity: 0, transition: FOLD }
                    }
                  >
                    <Branches
                      items={section.items}
                      activeIndex={activeInOpen}
                      activeKey={activeKey}
                      reduceMotion={reduceMotion}
                      onPick={(item) => onSelect && onSelect(item)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </nav>
  );
}

function Branches({ items, activeIndex, activeKey, reduceMotion, onPick }) {
  const last = items.length - 1;
  const tree = [
    `M${TRUNK} 0 V${rowMiddle(last) - BEND}`,
    ...items.map((_, i) => branchPath(rowMiddle(i))),
  ].join(' ');

  const y = useMotionValue(rowMiddle(activeIndex));
  const litPath = useTransform(y, (v) => {
    const trunk = `M${TRUNK} 0 V${Math.max(0, v - BEND)}`;
    const branches = [];
    for (let i = 0; i < items.length; i += 1) {
      const mid = rowMiddle(i);
      if (mid <= v + 1) {
        branches.push(branchPath(mid));
      }
    }
    return [trunk, ...branches].join(' ');
  });

  useEffect(() => {
    const target = rowMiddle(activeIndex);
    if (reduceMotion) y.jump(target);
    else animate(y, target, SLIDE);
  }, [activeIndex, reduceMotion, y]);

  return (
    <div className="xev-branches">
      <svg
        aria-hidden="true"
        className="xev-tree-svg"
        width={REACH}
        height={items.length * ROW_HEIGHT}
        fill="none"
        strokeWidth={1.35}
        strokeLinecap="round"
      >
        <path d={tree} className="xev-tree-base" />
        <motion.path
          d={litPath}
          className="xev-tree-lit"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.42, ease: EASE_OUT, delay: 0.06 }}
        />
      </svg>

      <ul className="xev-list">
        {items.map((item, i) => {
          const isActive = item.key === activeKey;
          return (
            <motion.li
              key={item.key}
              initial={
                reduceMotion ? false : { opacity: 0, y: -4, filter: 'blur(3px)' }
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{
                duration: 0.26,
                ease: EASE_OUT,
                delay: 0.04 + i * 0.04,
              }}
            >
              <button
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => onPick(item)}
                className={`xev-item-btn ${isActive ? 'active' : ''}`}
              >
                <span className={`xev-item-icon ${isActive ? 'active' : ''}`}>
                  {item.icon}
                </span>
                <span className="xev-item-label">{item.label}</span>
                {item.count !== undefined && (
                  <span className={`nav-count ${item.warn ? 'warn' : ''}`}>
                    {item.count}
                  </span>
                )}
              </button>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

export default SidebarSubmenu;
