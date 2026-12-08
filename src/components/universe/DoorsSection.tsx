import { useMemo, useState } from 'react';
import { DOORS, UNIVERSE_ASSETS, type DoorDefinition, type DoorId } from '../../data/universeConfig';

interface DoorsSectionProps {
  onOpenWorld: (doorId: DoorId) => void;
}

export function DoorsSection({ onOpenWorld }: DoorsSectionProps) {
  const [openingDoor, setOpeningDoor] = useState<DoorDefinition | null>(null);

  const fireflies = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        size: `${2.5 + Math.random() * 4.5}px`,
        duration: `${4 + Math.random() * 7}s`,
        delay: `${-Math.random() * 8}s`,
      })),
    []
  );

  const handleDoorClick = (door: DoorDefinition) => {
    if (openingDoor) return;
    setOpeningDoor(door);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = reducedMotion ? 100 : 1650;
    window.setTimeout(() => {
      setOpeningDoor(null);
      onOpenWorld(door.id);
    }, delay);
  };

  return (
    <>
      <section className="doors" id="doors">
        <img className="bg" src={UNIVERSE_ASSETS.doorsBg} alt="" />
        <div className="veil" />
        <div className="fx" id="flies2" aria-hidden="true">
          {fireflies.map((f) => (
            <span
              key={f.id}
              style={{
                left: f.left,
                top: f.top,
                width: f.size,
                height: f.size,
                color: 'var(--gold)',
                animationDuration: f.duration,
                animationDelay: f.delay,
              }}
            />
          ))}
        </div>

        <div className="inner">
          <h2>Welcome to Our Little Universe ♡</h2>
          <p className="lead">
            Four Doors. Four Worlds. Countless Memories. One Little Universe of Us.
          </p>
        </div>

        <div className="grid" id="grid">
          {DOORS.map((door, i) => (
            <button
              type="button"
              key={door.id}
              className="door"
              data-door-id={door.id}
              style={{ '--c': door.color } as React.CSSProperties}
              onClick={() => handleDoorClick(door)}
              aria-label={`${door.name} — ${door.desc}`}
            >
              <div className="frame">
                <div className="ring" style={{ animationDelay: `${i * -2}s` }} />
                <img
                  className="pic"
                  src={door.image}
                  alt={`${door.name} door`}
                  style={{ animation: `float-y ${5 + i}s ease-in-out infinite` }}
                />
                <span className="spark" style={{ left: '15%', bottom: '20%', animationDuration: '3s' }}>
                  ✦
                </span>
                <span
                  className="spark"
                  style={{ left: '47%', bottom: '20%', animationDuration: '4s', animationDelay: '.8s' }}
                >
                  ♥
                </span>
                <span
                  className="spark"
                  style={{ left: '79%', bottom: '20%', animationDuration: '5s', animationDelay: '1.6s' }}
                >
                  ✦
                </span>
                <span className="fly" style={{ animationDuration: `${6 + i}s` }}>
                  🦋
                </span>
              </div>
              <div className="label">
                <b>
                  {door.symbol} {door.name}
                </b>
                <span>{door.desc}</span>
              </div>
            </button>
          ))}
        </div>

        <p className="always">You &amp; Me… Always ♡</p>
      </section>

      {openingDoor && (
        <div
          className="modal"
          style={{ '--c': openingDoor.color } as React.CSSProperties}
          aria-live="polite"
        >
          <div className="opening">
            <div className="halo" />
            <div className="portal-ring" />
            <div className="portal-ring second" />
            <img className="pic" src={openingDoor.image} alt="" />
            {Array.from({ length: 24 }, (_, i) => {
              const angle = (i / 24) * Math.PI * 2;
              return (
                <span
                  key={i}
                  className="portal-spark"
                  style={
                    {
                      '--x': `${Math.cos(angle) * 38}vmin`,
                      '--y': `${Math.sin(angle) * 38}vmin`,
                      '--delay': `${0.2 + (i % 6) * 0.08}s`,
                    } as React.CSSProperties
                  }
                >
                  {i % 3 ? '✦' : '♥'}
                </span>
              );
            })}
          </div>
          <div className="flash" />
        </div>
      )}
    </>
  );
}
