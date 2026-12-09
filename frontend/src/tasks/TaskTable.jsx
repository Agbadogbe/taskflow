import { Button, Card, Dropdown, Empty, Flex, Grid, Pagination, Select, Space, Table, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, MoreOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { STATUS, toOptions } from '../lib/labels';
import { DueDate, PriorityTag, StatusTag, TagList } from './TaskBits';
import { useTasks } from './TaskContext';

function TaskActions({ task, onChanged }) {
  const { openForm, confirmDelete } = useTasks();
  const items = [
    { key: 'edit', icon: <EditOutlined />, label: 'Modifier', disabled: !task.permissions.canEdit },
    { key: 'delete', icon: <DeleteOutlined />, label: 'Supprimer', danger: true, disabled: !task.permissions.canDelete },
  ];
  const onClick = ({ key, domEvent }) => {
    domEvent.stopPropagation();
    if (key === 'edit') openForm({ task, onSaved: onChanged });
    if (key === 'delete') confirmDelete(task, { onDeleted: onChanged });
  };
  return (
    <Dropdown menu={{ items, onClick }} trigger={['click']}>
      <Button type="text" icon={<MoreOutlined />} aria-label={`Actions pour ${task.title}`} onClick={(e) => e.stopPropagation()} />
    </Dropdown>
  );
}

function StatusSelect({ task, onChanged }) {
  const { setStatus } = useTasks();
  if (!task.permissions.canEdit) return <StatusTag status={task.status} />;
  return (
    <Select
      size="small"
      value={task.status}
      options={toOptions(STATUS)}
      style={{ width: 118 }}
      onClick={(e) => e.stopPropagation()}
      onChange={async (status) => {
        if (await setStatus(task, status)) onChanged?.();
      }}
      aria-label="Changer le statut"
    />
  );
}

/**
 * Liste de tâches : tableau sur grand écran, cartes empilées sur mobile.
 * `pagination` : { page, pageSize, total, onChange } pour une pagination côté serveur.
 */
export default function TaskTable({ tasks, loading, pagination, onChanged, hideProject = false, emptyText, emptyAction }) {
  const screens = Grid.useBreakpoint();
  const navigate = useNavigate();
  const empty = (
    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText ?? 'Aucune tâche ne correspond.'}>
      {emptyAction}
    </Empty>
  );

  if (!screens.md) {
    return (
      <Flex vertical gap={12}>
        {loading && !tasks.length ? <Card loading /> : null}
        {!loading && !tasks.length ? empty : null}
        {tasks.map((task) => (
          <Card
            key={task.id}
            size="small"
            hoverable
            onClick={() => navigate(`/tasks/${task.id}`)}
            className={task.overdue ? 'task-card task-card--overdue' : 'task-card'}
          >
            <Flex justify="space-between" align="start" gap={8}>
              <Typography.Text strong delete={task.status === 'done'} style={{ flex: 1 }}>
                {task.title}
              </Typography.Text>
              <TaskActions task={task} onChanged={onChanged} />
            </Flex>
            <Space size={[8, 8]} wrap style={{ marginTop: 8 }}>
              <StatusSelect task={task} onChanged={onChanged} />
              <PriorityTag priority={task.priority} />
              <DueDate task={task} compact />
            </Space>
            <Flex justify="space-between" style={{ marginTop: 8 }} wrap gap={4}>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {[!hideProject && (task.project?.name ?? 'Personnelle'), task.assignee?.name ?? 'Non attribuée']
                  .filter(Boolean)
                  .join(' · ')}
              </Typography.Text>
              <TagList tags={task.tags} />
            </Flex>
          </Card>
        ))}
        {pagination && pagination.total > pagination.pageSize ? (
          <Pagination
            align="center"
            current={pagination.page}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onChange={pagination.onChange}
            simple
          />
        ) : null}
      </Flex>
    );
  }

  const columns = [
    {
      title: 'Tâche',
      key: 'title',
      width: 300,
      render: (_, task) => (
        <Flex vertical gap={4}>
          <Link to={`/tasks/${task.id}`} onClick={(e) => e.stopPropagation()}>
            <Typography.Text strong delete={task.status === 'done'}>
              {task.title}
            </Typography.Text>
          </Link>
          <TagList tags={task.tags} />
        </Flex>
      ),
    },
    !hideProject && {
      title: 'Projet',
      key: 'project',
      width: 180,
      render: (_, task) =>
        task.project ? (
          <Link to={`/projects/${task.project.id}`} onClick={(e) => e.stopPropagation()}>
            {task.project.name}
          </Link>
        ) : (
          <Typography.Text type="secondary">Personnelle</Typography.Text>
        ),
    },
    { title: 'Statut', key: 'status', width: 140, render: (_, task) => <StatusSelect task={task} onChanged={onChanged} /> },
    { title: 'Priorité', key: 'priority', width: 100, render: (_, task) => <PriorityTag priority={task.priority} /> },
    { title: 'Échéance', key: 'due', width: 190, render: (_, task) => <DueDate task={task} /> },
    {
      title: 'Responsable',
      key: 'assignee',
      width: 160,
      render: (_, task) => task.assignee?.name ?? <Typography.Text type="secondary">Non attribuée</Typography.Text>,
    },
    { key: 'actions', width: 56, render: (_, task) => <TaskActions task={task} onChanged={onChanged} /> },
  ].filter(Boolean);

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={tasks}
      loading={loading}
      scroll={{ x: hideProject ? 820 : 1000 }}
      locale={{ emptyText: empty }}
      rowClassName={(task) => (task.overdue ? 'row-overdue' : '')}
      onRow={(task) => ({ onClick: () => navigate(`/tasks/${task.id}`), style: { cursor: 'pointer' } })}
      pagination={
        pagination
          ? {
              current: pagination.page,
              pageSize: pagination.pageSize,
              total: pagination.total,
              onChange: pagination.onChange,
              showSizeChanger: true,
              pageSizeOptions: [10, 20, 50],
              showTotal: (total) => `${total} tâche${total > 1 ? 's' : ''}`,
            }
          : false
      }
    />
  );
}
