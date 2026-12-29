import { motion } from 'motion/react';
import { SpotlightCard } from '../MotionPrimitives.jsx';
import {
  ArrowRightIcon,
  BagIcon,
  CheckIcon,
  CodeIcon,
  CompassIcon,
  CpuIcon,
  FilmIcon,
  LayersIcon,
  PenIcon,
  PhoneIcon,
} from '../Icons.jsx';

const FIELD_CARDS = [
  { name: 'Web Development', icon: CodeIcon },
  { name: 'UI/UX Design', icon: LayersIcon },
  { name: 'Mobile Apps', icon: PhoneIcon },
  { name: 'E-Commerce', icon: BagIcon },
  { name: 'AI & Automation', icon: CpuIcon },
  { name: 'Copywriting & SEO', icon: PenIcon },
  { name: 'Video & Motion', icon: FilmIcon },
  { name: 'Branding & Graphics', icon: CompassIcon },
];

function FieldsSection({
  selectedFields,
  onToggleField,
  onSaveFields,
  saving,
  onExploreField,
}) {
  return (
    <section>
      <div className="section-header">
        <div>
          <h2>Fields</h2>
          <p className="muted">Choose where you need help.</p>
        </div>
        <button
          className="btn btn-primary btn-sm"
          type="button"
          onClick={onSaveFields}
          disabled={saving}
        >
          {saving ? 'Saving...' : `Save (${selectedFields.length})`}
        </button>
      </div>

      <div className="field-grid">
        {FIELD_CARDS.map((card, index) => {
          const isSelected = selectedFields.includes(card.name);
          const Icon = card.icon;
          return (
            <SpotlightCard
              key={card.name}
              className={`field-card ${isSelected ? 'selected' : ''}`}
              delay={index * 0.03}
              onClick={() => onToggleField(card.name)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleField(card.name);
                }
              }}
            >
              <div className="field-card-top">
                <span className="field-icon">
                  <Icon />
                </span>
                <motion.span
                  key={isSelected ? 'on' : 'off'}
                  className={`field-check ${isSelected ? 'active' : ''}`}
                  initial={{ scale: 0.75 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                >
                  {isSelected ? <CheckIcon width={13} height={13} /> : null}
                </motion.span>
              </div>
              <h3>{card.name}</h3>
              <button
                type="button"
                className="field-explore"
                onClick={(e) => {
                  e.stopPropagation();
                  onExploreField(card.name);
                }}
              >
                Browse talent
                <ArrowRightIcon width={13} height={13} />
              </button>
            </SpotlightCard>
          );
        })}
      </div>
    </section>
  );
}

export default FieldsSection;
