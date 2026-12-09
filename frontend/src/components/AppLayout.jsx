import { Suspense, useState } from 'react';
import { Avatar, Button, Drawer, Dropdown, Flex, Grid, Layout, Menu, Skeleton, Typography } from 'antd';
import {
  AppstoreOutlined,
  DashboardOutlined,
  LogoutOutlined,
  MenuOutlined,
  PlusOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useTasks } from '../tasks/TaskContext';
import Logo from './Logo';

const NAV = [
  { key: '/', icon: <DashboardOutlined />, label: 'Tableau de bord' },
  { key: '/tasks', icon: <UnorderedListOutlined />, label: 'Tâches' },
  { key: '/projects', icon: <AppstoreOutlined />, label: 'Projets' },
  { key: '/profile', icon: <UserOutlined />, label: 'Mon profil' },
];

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { openForm } = useTasks();
  const navigate = useNavigate();
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const desktop = screens.lg;

  const selected = NAV.filter((n) => n.key !== '/')
    .map((n) => n.key)
    .find((k) => location.pathname.startsWith(k)) ?? (location.pathname === '/' ? '/' : '');

  const go = ({ key }) => {
    navigate(key);
    setDrawerOpen(false);
  };

  const menu = <Menu mode="inline" selectedKeys={[selected]} items={NAV} onClick={go} className="app-nav" />;

  const userMenu = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: 'Mon profil' },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Se déconnecter', danger: true },
    ],
    onClick: ({ key }) => {
      if (key === 'profile') navigate('/profile');
      if (key === 'logout') {
        logout();
        navigate('/login', { replace: true });
      }
    },
  };

  return (
    <Layout className="app-shell" hasSider={desktop}>
      {desktop && (
        <Layout.Sider width={232} theme="light" className="app-sider">
          <div className="app-brand">
            <Logo />
          </div>
          {menu}
        </Layout.Sider>
      )}
      <Layout>
        <Layout.Header className="app-header">
          <Flex align="center" gap={12}>
            {!desktop && (
              <>
                <Button type="text" icon={<MenuOutlined />} aria-label="Ouvrir le menu" onClick={() => setDrawerOpen(true)} />
                <Logo compact />
              </>
            )}
          </Flex>
          <Flex align="center" gap={12} style={{ marginLeft: 'auto' }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm()}>
              {screens.sm ? 'Nouvelle tâche' : null}
            </Button>
            <Dropdown menu={userMenu} trigger={['click']} placement="bottomRight">
              <Button type="text" className="app-user" aria-label="Menu du compte">
                <Avatar size={28} className="app-avatar">
                  {initials(user?.name)}
                </Avatar>
                {screens.md && <Typography.Text>{user?.name}</Typography.Text>}
              </Button>
            </Dropdown>
          </Flex>
        </Layout.Header>
        <Layout.Content className="app-content">
          <Suspense fallback={<Skeleton active />}>
            <Outlet />
          </Suspense>
        </Layout.Content>
      </Layout>
      <Drawer
        placement="left"
        open={!desktop && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        size={260}
        title={<Logo />}
        styles={{ body: { padding: 8 } }}
      >
        {menu}
        <Button block danger icon={<LogoutOutlined />} style={{ marginTop: 24 }} onClick={() => userMenu.onClick({ key: 'logout' })}>
          Se déconnecter
        </Button>
      </Drawer>
    </Layout>
  );
}
