import { useEffect, useState } from 'react';
import { App, Button, Card, Col, Form, Input, Row, Typography } from 'antd';
import { LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { rules, showApiError } from '../lib/forms';
import { formatDate } from '../lib/dates';
import PageHeader from '../components/PageHeader';

export default function ProfilePage() {
  const { user, setUser, startSession, logout } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    profileForm.setFieldsValue({ name: user.name, email: user.email });
  }, [user, profileForm]);

  const saveProfile = async (values) => {
    setSaving(true);
    try {
      const res = await api.updateProfile(values);
      setUser(res.user);
      message.success('Profil mis à jour.');
    } catch (err) {
      if (err.code === 'EMAIL_TAKEN') profileForm.setFields([{ name: 'email', errors: [err.message] }]);
      else showApiError(err, { form: profileForm, message });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    setChanging(true);
    try {
      // Le serveur révoque les anciennes sessions et renvoie un nouveau jeton pour celle-ci.
      startSession(await api.changePassword({ currentPassword, newPassword }));
      passwordForm.resetFields();
      message.success('Mot de passe modifié. Vos autres sessions ont été déconnectées.');
    } catch (err) {
      showApiError(err, { form: passwordForm, message });
    } finally {
      setChanging(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Mon profil"
        subtitle={`Membre depuis le ${formatDate(user.createdAt)}`}
        extra={
          <Button
            danger
            icon={<LogoutOutlined />}
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            Se déconnecter
          </Button>
        }
      />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Informations personnelles">
            <Form form={profileForm} layout="vertical" noValidate onFinish={saveProfile} requiredMark={false}>
              <Form.Item name="name" label="Nom" rules={[rules.required('Le nom est obligatoire.'), rules.max(100, 'Le nom')]}>
                <Input autoComplete="name" />
              </Form.Item>
              <Form.Item name="email" label="Adresse e-mail" rules={[rules.required("L'adresse e-mail est obligatoire."), rules.email]}>
                <Input type="email" autoComplete="email" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={saving}>
                Enregistrer
              </Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Mot de passe">
            <Form form={passwordForm} layout="vertical" onFinish={changePassword} requiredMark={false}>
              <Form.Item name="currentPassword" label="Mot de passe actuel" rules={[{ required: true, message: 'Le mot de passe actuel est obligatoire.' }]}>
                <Input.Password autoComplete="current-password" />
              </Form.Item>
              <Form.Item
                name="newPassword"
                label="Nouveau mot de passe"
                extra="8 caractères minimum."
                rules={[{ required: true, message: 'Le nouveau mot de passe est obligatoire.' }, rules.password]}
              >
                <Input.Password autoComplete="new-password" />
              </Form.Item>
              <Button htmlType="submit" loading={changing}>
                Changer le mot de passe
              </Button>
              <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 13 }}>
                Changer de mot de passe déconnecte vos autres appareils.
              </Typography.Paragraph>
            </Form>
          </Card>
        </Col>
      </Row>
    </>
  );
}
