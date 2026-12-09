import { useState } from 'react';
import { App, Button, Card, Flex, Form, Input, Select, Skeleton, Table, Tabs, Tag, Typography } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined, PlusOutlined, UserAddOutlined } from '@ant-design/icons';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useApi } from '../lib/useApi';
import { formatDate } from '../lib/dates';
import { ROLE } from '../lib/labels';
import { rules, showApiError } from '../lib/forms';
import { useTasks } from '../tasks/TaskContext';
import TaskTable from '../tasks/TaskTable';
import ProjectFormModal from '../projects/ProjectFormModal';
import PageHeader from '../components/PageHeader';
import LoadError from '../components/LoadError';

const roleOptions = Object.entries(ROLE).map(([value, label]) => ({ value, label }));

function Members({ project, onChange }) {
  const { user } = useAuth();
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [adding, setAdding] = useState(false);
  const isAdmin = project.myRole === 'admin';

  const add = async (values) => {
    setAdding(true);
    try {
      const res = await api.addMember(project.id, values);
      form.resetFields();
      message.success('Membre ajouté au projet.');
      onChange(res.project);
    } catch (err) {
      if (err.status === 404 || err.status === 409) form.setFields([{ name: 'email', errors: [err.message] }]);
      else showApiError(err, { form, message });
    } finally {
      setAdding(false);
    }
  };

  const setRole = async (member, role) => {
    try {
      const res = await api.setMemberRole(project.id, member.id, role);
      message.success(`${member.name} est maintenant ${ROLE[role].toLowerCase()}.`);
      onChange(res.project);
    } catch (err) {
      message.error(err.message);
    }
  };

  const remove = (member) => {
    const self = member.id === user.id;
    modal.confirm({
      title: self ? 'Quitter ce projet ?' : `Retirer ${member.name} du projet ?`,
      content: self
        ? 'Vous ne verrez plus ses tâches. Vos tâches attribuées dans ce projet deviendront non attribuées.'
        : 'Ses tâches dans ce projet deviendront non attribuées.',
      okText: self ? 'Quitter' : 'Retirer',
      okButtonProps: { danger: true },
      cancelText: 'Annuler',
      onOk: async () => {
        try {
          await api.removeMember(project.id, member.id);
          message.success(self ? 'Vous avez quitté le projet.' : 'Membre retiré.');
          if (self) navigate('/projects', { replace: true });
          else onChange((await api.project(project.id)).project);
        } catch (err) {
          message.error(err.message);
        }
      },
    });
  };

  const columns = [
    {
      title: 'Membre',
      key: 'name',
      render: (_, m) => (
        <Flex vertical>
          <Typography.Text strong>
            {m.name} {m.id === user.id && <Typography.Text type="secondary">(moi)</Typography.Text>}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {m.email}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: 'Rôle',
      key: 'role',
      width: 180,
      render: (_, m) =>
        isAdmin ? (
          <Select value={m.role} options={roleOptions} onChange={(r) => setRole(m, r)} style={{ width: 160 }} aria-label="Rôle" />
        ) : (
          <Tag color={m.role === 'admin' ? 'blue' : 'default'}>{ROLE[m.role]}</Tag>
        ),
    },
    {
      key: 'actions',
      width: 120,
      render: (_, m) =>
        (isAdmin || m.id === user.id) && (
          <Button type="link" danger onClick={() => remove(m)}>
            {m.id === user.id ? 'Quitter' : 'Retirer'}
          </Button>
        ),
    },
  ];

  return (
    <Flex vertical gap={16}>
      {isAdmin && (
        <Card size="small" title="Ajouter un membre">
          <Form form={form} layout="inline" noValidate onFinish={add} initialValues={{ role: 'member' }} style={{ rowGap: 8 }}>
            <Form.Item name="email" rules={[rules.required("L'adresse e-mail est obligatoire."), rules.email]} style={{ flex: '1 1 240px' }}>
              <Input placeholder="Adresse e-mail d'un compte TaskFlow" type="email" />
            </Form.Item>
            <Form.Item name="role">
              <Select options={roleOptions} style={{ width: 160 }} />
            </Form.Item>
            <Button type="primary" htmlType="submit" icon={<UserAddOutlined />} loading={adding}>
              Ajouter
            </Button>
          </Form>
        </Card>
      )}
      <Table rowKey="id" columns={columns} dataSource={project.members} pagination={false} scroll={{ x: 520 }} />
    </Flex>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const { version, openForm } = useTasks();
  const [editing, setEditing] = useState(false);
  const project = useApi(() => api.project(id), [id, version]);
  const tasks = useApi(() => api.tasks({ projectId: id, pageSize: 100 }), [id, version]);

  if (project.error) return <LoadError error={project.error} onRetry={project.reload} backTo="/projects" backLabel="Retour aux projets" />;
  if (!project.data) return <Skeleton active />;
  const p = project.data.project;
  const isAdmin = p.myRole === 'admin';

  const remove = () =>
    modal.confirm({
      title: 'Supprimer ce projet ?',
      content: `« ${p.name} » et ses ${p.stats.todo + p.stats.inProgress + p.stats.done} tâches seront supprimés définitivement.`,
      okText: 'Supprimer',
      okButtonProps: { danger: true },
      cancelText: 'Annuler',
      onOk: async () => {
        try {
          await api.deleteProject(p.id);
          message.success('Projet supprimé.');
          navigate('/projects', { replace: true });
        } catch (err) {
          message.error(err.message);
        }
      },
    });

  return (
    <>
      <PageHeader
        back={
          <Link to="/projects">
            <Button type="link" icon={<ArrowLeftOutlined />} style={{ paddingLeft: 0 }}>
              Projets
            </Button>
          </Link>
        }
        title={p.name}
        subtitle={[p.description, p.endDate && `Fin prévue le ${formatDate(p.endDate)}`].filter(Boolean).join(' · ')}
        extra={
          isAdmin && (
            <>
              <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
                Modifier
              </Button>
              <Button danger icon={<DeleteOutlined />} onClick={remove}>
                Supprimer
              </Button>
            </>
          )
        }
      />
      <Tabs
        items={[
          {
            key: 'tasks',
            label: `Tâches (${p.stats.todo + p.stats.inProgress + p.stats.done})`,
            children: (
              <Flex vertical gap={12}>
                <Flex justify="flex-end">
                  <Button icon={<PlusOutlined />} onClick={() => openForm({ defaults: { projectId: p.id } })}>
                    Ajouter une tâche au projet
                  </Button>
                </Flex>
                <TaskTable
                  tasks={tasks.data?.items ?? []}
                  loading={tasks.loading}
                  onChanged={tasks.reload}
                  hideProject
                  emptyText="Ce projet n’a pas encore de tâche."
                />
              </Flex>
            ),
          },
          {
            key: 'members',
            label: `Membres (${p.members.length})`,
            children: <Members project={p} onChange={(next) => project.setData({ project: next })} />,
          },
        ]}
      />
      <ProjectFormModal open={editing} project={p} onClose={() => setEditing(false)} onSaved={(next) => project.setData({ project: next })} />
    </>
  );
}
