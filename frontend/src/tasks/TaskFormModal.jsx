import { useEffect, useState } from 'react';
import { App, Col, DatePicker, Form, Input, Modal, Row, Segmented, Select } from 'antd';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { fromApiDate, toApiDate } from '../lib/dates';
import { PRIORITY, STATUS, toOptions } from '../lib/labels';
import { rules, showApiError } from '../lib/forms';

const PERSONAL = 'personal';

export default function TaskFormModal({ open, task, defaults, onClose, onSaved }) {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);
  const editing = Boolean(task);
  const projectValue = Form.useWatch('projectId', form);

  // Valeurs de départ : la Modal est détruite à la fermeture, le formulaire repart donc de zéro à chaque ouverture.
  const initialValues = task
    ? {
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
        dueDate: fromApiDate(task.dueDate),
        projectId: task.project?.id ?? PERSONAL,
        assigneeId: task.assignee?.id ?? null,
        tags: task.tags,
      }
    : {
        priority: 'normal',
        status: 'todo',
        projectId: defaults?.projectId ?? PERSONAL,
        assigneeId: defaults?.projectId ? null : user?.id,
        tags: [],
        ...defaults,
      };

  useEffect(() => {
    if (!open) return;
    api
      .projects()
      .then((res) => setProjects(res.items))
      .catch(() => setProjects([]));
  }, [open]);

  // Les responsables possibles dépendent du projet choisi.
  useEffect(() => {
    if (!open || projectValue === undefined) return;
    if (projectValue === PERSONAL) {
      setMembers(user ? [user] : []);
      return;
    }
    let cancelled = false;
    api
      .project(projectValue)
      .then((res) => !cancelled && setMembers(res.project.members))
      .catch(() => !cancelled && setMembers([]));
    return () => {
      cancelled = true;
    };
  }, [open, projectValue, user]);

  const onProjectChange = (value) => {
    const current = form.getFieldValue('assigneeId');
    if (value === PERSONAL) form.setFieldValue('assigneeId', current === user?.id ? current : user?.id);
    else form.setFieldValue('assigneeId', null);
  };

  const submit = async () => {
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const body = {
      title: values.title,
      description: values.description || null,
      priority: values.priority,
      status: values.status,
      dueDate: toApiDate(values.dueDate),
      projectId: values.projectId === PERSONAL ? null : values.projectId,
      assigneeId: values.assigneeId ?? null,
      tags: values.tags ?? [],
    };
    setSaving(true);
    try {
      const res = editing ? await api.updateTask(task.id, body) : await api.createTask(body);
      message.success(editing ? 'Tâche mise à jour.' : 'Tâche créée.');
      onSaved?.(res.task);
      onClose();
    } catch (err) {
      showApiError(err, { form, message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={editing ? 'Modifier la tâche' : 'Nouvelle tâche'}
      okText={editing ? 'Enregistrer' : 'Créer la tâche'}
      cancelText="Annuler"
      onOk={submit}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnHidden
      width={640}
    >
      <Form form={form} layout="vertical" requiredMark="optional" onFinish={submit} preserve={false} initialValues={initialValues}>
        <Form.Item
          name="title"
          label="Titre"
          rules={[rules.required('Le titre est obligatoire.'), rules.max(200, 'Le titre')]}
        >
          <Input placeholder="Ex. Préparer la démo client" autoFocus maxLength={200} />
        </Form.Item>
        <Form.Item name="description" label="Description" rules={[rules.max(5000, 'La description')]}>
          <Input.TextArea rows={3} placeholder="Détails, liens, critères de fin…" />
        </Form.Item>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="priority" label="Priorité" required>
              <Segmented block options={['low', 'normal', 'high'].map((p) => ({ value: p, label: PRIORITY[p].label }))} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="status" label="Statut" required>
              <Select options={toOptions(STATUS)} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="projectId" label="Projet" required>
              <Select
                onChange={onProjectChange}
                showSearch={{ optionFilterProp: 'label' }}
                options={[
                  { value: PERSONAL, label: 'Aucun (tâche personnelle)' },
                  ...projects.map((p) => ({ value: p.id, label: p.name })),
                ]}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="assigneeId"
              label="Responsable"
              extra={projectValue === PERSONAL ? 'Une tâche personnelle ne peut être attribuée qu’à vous.' : null}
            >
              <Select
                allowClear
                placeholder="Non attribuée"
                showSearch={{ optionFilterProp: 'label' }}
                options={members.map((m) => ({ value: m.id, label: m.id === user?.id ? `${m.name} (moi)` : m.name }))}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="dueDate" label="Échéance">
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Choisir une date" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="tags"
              label="Étiquettes"
              rules={[{ type: 'array', max: 10, message: 'Dix étiquettes au maximum.' }]}
            >
              <Select mode="tags" placeholder="Ex. design, urgent" tokenSeparators={[',']} open={false} suffixIcon={null} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
