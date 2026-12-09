import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { App } from 'antd';
import { api } from '../api/client';
import TaskFormModal from './TaskFormModal';

const TaskContext = createContext(null);

/**
 * Point central des actions sur les tâches : formulaire de création/modification, suppression confirmée,
 * changement de statut. `version` augmente après chaque modification, ce qui fait recharger
 * le tableau de bord et les listes affichées.
 */
export function TaskProvider({ children }) {
  const { modal, message } = App.useApp();
  const [version, setVersion] = useState(0);
  const [form, setForm] = useState({ open: false, task: null, defaults: null, onSaved: null });

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const openForm = useCallback((options = {}) => {
    setForm({ open: true, task: options.task ?? null, defaults: options.defaults ?? null, onSaved: options.onSaved ?? null });
  }, []);

  const confirmDelete = useCallback(
    (task, { onDeleted } = {}) =>
      modal.confirm({
        title: 'Supprimer cette tâche ?',
        content: `« ${task.title} » sera supprimée définitivement, avec ses commentaires.`,
        okText: 'Supprimer',
        okButtonProps: { danger: true },
        cancelText: 'Annuler',
        onOk: async () => {
          try {
            await api.deleteTask(task.id);
            message.success('Tâche supprimée.');
            bump();
            onDeleted?.();
          } catch (err) {
            message.error(err.message);
          }
        },
      }),
    [modal, message, bump],
  );

  const setStatus = useCallback(
    async (task, status) => {
      try {
        const res = await api.updateTask(task.id, { status });
        message.success(status === 'done' ? 'Tâche terminée, bravo !' : 'Statut mis à jour.');
        bump();
        return res.task;
      } catch (err) {
        message.error(err.message);
        return null;
      }
    },
    [message, bump],
  );

  const value = useMemo(
    () => ({ version, bump, openForm, confirmDelete, setStatus }),
    [version, bump, openForm, confirmDelete, setStatus],
  );

  return (
    <TaskContext.Provider value={value}>
      {children}
      <TaskFormModal
        open={form.open}
        task={form.task}
        defaults={form.defaults}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSaved={(task) => {
          bump();
          form.onSaved?.(task);
        }}
      />
    </TaskContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTasks() {
  return useContext(TaskContext);
}
