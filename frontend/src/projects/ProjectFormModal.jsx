import { useState } from 'react';
import { App, DatePicker, Form, Input, Modal } from 'antd';
import { api } from '../api/client';
import { fromApiDate, toApiDate } from '../lib/dates';
import { rules, showApiError } from '../lib/forms';

export default function ProjectFormModal({ open, project, onClose, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const editing = Boolean(project);

  const initialValues = project ? { name: project.name, description: project.description, endDate: fromApiDate(project.endDate) } : {};

  const submit = async () => {
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    const body = { name: values.name, description: values.description || null, endDate: toApiDate(values.endDate) };
    setSaving(true);
    try {
      const res = editing ? await api.updateProject(project.id, body) : await api.createProject(body);
      message.success(editing ? 'Projet mis à jour.' : 'Projet créé.');
      onSaved?.(res.project);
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
      title={editing ? 'Modifier le projet' : 'Nouveau projet'}
      okText={editing ? 'Enregistrer' : 'Créer le projet'}
      cancelText="Annuler"
      onOk={submit}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark="optional" preserve={false} initialValues={initialValues}>
        <Form.Item name="name" label="Nom" rules={[rules.required('Le nom du projet est obligatoire.'), rules.max(120, 'Le nom du projet')]}>
          <Input placeholder="Ex. Refonte du site" autoFocus />
        </Form.Item>
        <Form.Item name="description" label="Description" rules={[rules.max(2000, 'La description')]}>
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item name="endDate" label="Date de fin">
          <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} placeholder="Facultative" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
