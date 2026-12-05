import { Shell } from './app/Shell.js';
import { StudioIndex } from './app/StudioIndex.js';
import { useRoute } from './app/route.js';
import { SqlStudio } from './studios/sql/SqlStudio.js';
import { STUDIO_BY_ID } from './studios/registry.js';

export function App() {
  const [route, setRoute] = useRoute();
  const studio =
    route.view === 'studio' ? (STUDIO_BY_ID.get(route.studioId) ?? null) : null;
  const available = studio !== null && studio.status === 'available';

  function open(id: string) {
    const target = STUDIO_BY_ID.get(id);
    if (target === undefined || target.status !== 'available') return;
    setRoute({ view: 'studio', studioId: id, lessonId: null });
  }

  return (
    <Shell
      studio={available ? studio : null}
      onHome={() => setRoute({ view: 'index' })}
      onOpenStudio={open}
    >
      {available && studio !== null ? (
        <SqlStudio
          lessonId={route.view === 'studio' ? route.lessonId : null}
          onLessonChange={(lessonId) =>
            setRoute({ view: 'studio', studioId: studio.id, lessonId })
          }
        />
      ) : (
        <StudioIndex onOpen={open} />
      )}
    </Shell>
  );
}
