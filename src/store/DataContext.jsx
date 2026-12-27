import { createContext, useContext, useMemo, useReducer } from 'react';
import {
  projectRepo, taskRepo, timeRepo, noteRepo, releaseRepo, templateRepo, replaceAll,
} from '../services/repositories';

const DataContext = createContext(null);

const loadAll = () => ({
  projects: projectRepo.list(),
  tasks: taskRepo.list(),
  timeEntries: timeRepo.list(),
  notes: noteRepo.list(),
  releases: releaseRepo.list(),
  templates: templateRepo.list(),
});

// Setiap mutasi: tulis ke repository dulu, lalu muat ulang state dari penyimpanan.
// State di memori jadi selalu sama dengan yang benar-benar tersimpan, termasuk saat penulisan gagal.
export function DataProvider({ children }) {
  const [state, dispatch] = useReducer((_prev, next) => next, null, loadAll);

  const actions = useMemo(() => {
    const mut = (fn) => (...args) => {
      const result = fn(...args);
      dispatch(loadAll());
      return result;
    };

    return {
      addProject: mut((data) => projectRepo.create(data)),
      updateProject: mut((id, patch) => projectRepo.update(id, patch)),
      removeProject: mut((id) => {
        // Proyek dihapus: task, time entry milik task itu, dan note ikut dihapus. Rilis tetap disimpan sebagai riwayat.
        taskRepo.list().filter((t) => t.projectId === id).forEach((t) => timeRepo.removeBy('taskId', t.id));
        taskRepo.removeBy('projectId', id);
        noteRepo.removeBy('projectId', id);
        projectRepo.remove(id);
      }),
      addTask: mut((data) => taskRepo.create(data)),
      updateTask: mut((id, patch) => taskRepo.update(id, patch)),
      removeTask: mut((id) => {
        timeRepo.removeBy('taskId', id);
        taskRepo.remove(id);
      }),
      addTimeEntry: mut((data) => timeRepo.create(data)),
      removeTimeEntry: mut((id) => timeRepo.remove(id)),
      addNote: mut((data) => noteRepo.create(data)),
      updateNote: mut((id, patch) => noteRepo.update(id, patch)),
      removeNote: mut((id) => noteRepo.remove(id)),
      addRelease: mut((data) => releaseRepo.create(data)),
      updateRelease: mut((id, patch) => releaseRepo.update(id, patch)),
      removeRelease: mut((id) => releaseRepo.remove(id)),
      addTemplate: mut((data) => templateRepo.create(data)),
      updateTemplate: mut((id, patch) => templateRepo.update(id, patch)),
      removeTemplate: mut((id) => templateRepo.remove(id)),
      replaceAll: mut((data) => replaceAll(data)),
    };
  }, []);

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
