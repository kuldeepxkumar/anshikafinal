import { useEffect, useState } from 'react';
import type { DoorId } from './data/universeConfig';
import { UniversePage } from './components/universe/UniversePage';
import { OurStoryWorld } from './components/story/OurStoryWorld';
import { MomentsWorld } from './components/moments/MomentsWorld';
import { OurLittleLibrary } from './components/library/OurLittleLibrary';
import { OurForeverGarden } from './components/forever/OurForeverGarden';

type ActiveRoute = 'universe' | DoorId;

function routeFromLocation(): ActiveRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (hash === 'our-forever' || hash === 'forever') return 'forever';
  if (hash === 'our-story' || hash === 'story') return 'story';
  if (hash === 'our-moments' || hash === 'moments') return 'moments';
  if (hash === 'our-little-library' || hash === 'dreams') return 'dreams';
  return 'universe';
}

function hashForRoute(route: ActiveRoute): string {
  switch (route) {
    case 'forever':
      return '#/our-forever';
    case 'story':
      return '#/our-story';
    case 'moments':
      return '#/our-moments';
    case 'dreams':
      return '#/our-little-library';
    default:
      return '';
  }
}

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>(() => routeFromLocation());
  const [returningToDoors, setReturningToDoors] = useState(false);

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  useEffect(() => {
    const onHashChange = () => setRoute(routeFromLocation());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const titles: Record<ActiveRoute, string> = {
      universe: 'Our Little Universe ♡',
      forever: 'Our Forever — Garden Petals',
      story: 'Our Story — Our Little Universe',
      moments: 'Our Moments — Our Little Universe',
      dreams: 'Our Little Library — Our Little Universe',
    };
    document.title = titles[route];
  }, [route]);

  const navigateTo = (next: ActiveRoute) => {
    const hash = hashForRoute(next);
    if (hash) {
      window.location.hash = hash;
    } else if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    setRoute(next);
  };

  const handleBackToDoors = () => {
    setReturningToDoors(true);
    navigateTo('universe');
  };

  if (route === 'forever') {
    return <OurForeverGarden onBackToUniverse={handleBackToDoors} />;
  }

  if (route === 'story') {
    return <OurStoryWorld onClose={handleBackToDoors} />;
  }

  if (route === 'moments') {
    return <MomentsWorld onClose={handleBackToDoors} />;
  }

  if (route === 'dreams') {
    return <OurLittleLibrary onClose={handleBackToDoors} />;
  }

  return (
    <UniversePage
      skipIntro={autostart || returningToDoors}
      initialScrollToDoors={returningToDoors}
      onOpenWorld={(doorId) => {
        setReturningToDoors(false);
        navigateTo(doorId);
      }}
    />
  );
}
