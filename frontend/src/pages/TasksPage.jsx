import { useMemo } from 'react';
import { Badge, Button, Card, Checkbox, DatePicker, Flex, Input, Select } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApi } from '../lib/useApi';
import { PRIORITY, SORTS, STATUS, toOptions } from '../lib/labels';
import { fromApiDate, toApiDate } from '../lib/dates';
import { useTasks } from '../tasks/TaskContext';
import TaskTable from '../tasks/TaskTable';
import PageHeader from '../components/PageHeader';
import LoadError from '../components/LoadError';

const FILTER_KEYS = ['q', 'status', 'priority', 'projectId', 'assigneeId', 'dueFrom', 'dueTo', 'overdue', 'tag'];

/**
 * Les filtres vivent dans l'URL : la page est partageable, le bouton « retour » fonctionne,
 * et chaque changement de filtre ramène à la page 1 pour éviter une page vide incohérente.
 */
export default function TasksPage() {
  const [params, setParams] = useSearchParams();
  const { version, openForm } = useTasks();
  const query = useMemo(() => Object.fromEntries(params.entries()), [params]);
  const page = Number(query.page ?? 1);
  const pageSize = Number(query.pageSize ?? 20);

  const { data, loading, error, reload } = useApi(() => api.tasks(query), [params.toString(), version]);
  const projects = useApi(() => api.projects(), []);
  const contacts = useApi(() => api.contacts(), []);

  const update = (changes, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === undefined || v === null || v === '' || v === false) next.delete(k);
      else next.set(k, String(v));
    }
    if (resetPage) next.delete('page');
    setParams(next);
  };

  const activeFilters = FILTER_KEYS.filter((k) => query[k]).length;

  return (
    <>
      <PageHeader
        title="Tâches"
        subtitle="Recherchez et filtrez toutes les tâches auxquelles vous avez accès."
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm()}>
            Nouvelle tâche
          </Button>
        }
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Flex className="filters" gap={8} wrap align="center">
          <Input.Search
            key={query.q ?? ''}
            defaultValue={query.q}
            placeholder="Rechercher dans les titres"
            allowClear
            onSearch={(q) => update({ q: q.trim() })}
            style={{ width: 260 }}
            aria-label="Rechercher une tâche"
          />
          <Select
            placeholder="Statut"
            allowClear
            value={query.status}
            onChange={(status) => update({ status })}
            options={toOptions(STATUS)}
            aria-label="Filtrer par statut"
          />
          <Select
            placeholder="Priorité"
            allowClear
            value={query.priority}
            onChange={(priority) => update({ priority })}
            options={toOptions(PRIORITY)}
            aria-label="Filtrer par priorité"
          />
          <Select
            placeholder="Projet"
            allowClear
            showSearch={{ optionFilterProp: 'label' }}
            value={query.projectId ? (query.projectId === 'none' ? 'none' : Number(query.projectId)) : undefined}
            onChange={(projectId) => update({ projectId })}
            options={[
              { value: 'none', label: 'Tâches personnelles' },
              ...(projects.data?.items ?? []).map((p) => ({ value: p.id, label: p.name })),
            ]}
            aria-label="Filtrer par projet"
          />
          <Select
            placeholder="Responsable"
            allowClear
            showSearch={{ optionFilterProp: 'label' }}
            value={query.assigneeId && !['me', 'none'].includes(query.assigneeId) ? Number(query.assigneeId) : query.assigneeId}
            onChange={(assigneeId) => update({ assigneeId })}
            options={[
              { value: 'me', label: 'Moi' },
              { value: 'none', label: 'Non attribuées' },
              ...(contacts.data?.items ?? []).map((u) => ({ value: u.id, label: u.name })),
            ]}
            aria-label="Filtrer par responsable"
          />
          <DatePicker.RangePicker
            format="DD/MM/YYYY"
            placeholder={['Échéance du', 'au']}
            allowEmpty={[true, true]}
            value={[fromApiDate(query.dueFrom), fromApiDate(query.dueTo)]}
            onChange={(range) => update({ dueFrom: toApiDate(range?.[0]), dueTo: toApiDate(range?.[1]) })}
          />
          <Checkbox checked={query.overdue === 'true'} onChange={(e) => update({ overdue: e.target.checked ? 'true' : null })}>
            En retard uniquement
          </Checkbox>
          <Select
            value={query.sort ?? 'dueDate'}
            onChange={(sort) => update({ sort: sort === 'dueDate' ? null : sort })}
            options={SORTS}
            style={{ minWidth: 210 }}
            aria-label="Trier"
          />
          {activeFilters > 0 && (
            <Badge count={activeFilters} size="small">
              <Button icon={<ReloadOutlined />} onClick={() => setParams(new URLSearchParams())}>
                Réinitialiser
              </Button>
            </Badge>
          )}
        </Flex>
        {query.tag && (
          <div style={{ marginTop: 8 }}>
            Étiquette : <b>#{query.tag}</b>{' '}
            <Button type="link" size="small" onClick={() => update({ tag: null })}>
              retirer
            </Button>
          </div>
        )}
      </Card>

      {error && error.status === 422 ? (
        <LoadError error={{ message: error.fields ? Object.values(error.fields).join(' ') : error.message }} />
      ) : error ? (
        <LoadError error={error} onRetry={reload} />
      ) : (
        <TaskTable
          tasks={data?.items ?? []}
          loading={loading}
          onChanged={reload}
          emptyText={activeFilters ? 'Aucune tâche ne correspond à ces critères.' : 'Aucune tâche pour l’instant.'}
          emptyAction={
            activeFilters ? (
              <Button onClick={() => setParams(new URLSearchParams())}>Effacer les filtres</Button>
            ) : (
              <Button type="primary" onClick={() => openForm()}>
                Créer une tâche
              </Button>
            )
          }
          pagination={{
            page,
            pageSize,
            total: data?.total ?? 0,
            onChange: (p, size) => update({ page: p === 1 ? null : p, pageSize: size === 20 ? null : size }, false),
          }}
        />
      )}
    </>
  );
}
