import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Button, Card, Form, Layout, Menu, Skeleton, Space, Spin, Tag, Typography, message } from "antd";
import {
  DashboardOutlined,
  DatabaseOutlined,
  LineChartOutlined,
  LogoutOutlined,
  ReloadOutlined,
  SettingOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  clearToken,
  createSample,
  deleteAlarm,
  deleteReading,
  fetchMe,
  fetchOverview,
  login,
  resolveAlarm,
  saveSettings,
  setToken,
} from "./api";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import { AlarmsSection } from "./pages/AlarmsSection";
import { LoginPage } from "./pages/LoginPage";
import { OverviewSection } from "./pages/OverviewSection";
import { ReadingsSection } from "./pages/ReadingsSection";
import { SettingsSection } from "./pages/SettingsSection";
import { TrendSection } from "./pages/TrendSection";
import type { Alarm, LoginUser, OverviewResponse, Reading, Settings } from "./types";

const { Sider, Content } = Layout;

type SectionKey = "overview" | "trend" | "readings" | "alarms" | "settings";
type DeleteTarget = { kind: "reading"; item: Reading } | { kind: "alarm"; item: Alarm };

const sections: Array<{ key: SectionKey; label: string; icon: ReactNode }> = [
  { key: "overview", label: "总览", icon: <DashboardOutlined /> },
  { key: "trend", label: "趋势", icon: <LineChartOutlined /> },
  { key: "readings", label: "采样", icon: <DatabaseOutlined /> },
  { key: "alarms", label: "告警", icon: <WarningOutlined /> },
  { key: "settings", label: "配置", icon: <SettingOutlined /> },
];

const sectionCopy: Record<SectionKey, { title: string; description: string }> = {
  overview: {
    title: "运行总览",
    description: "查看关键指标、系统状态和控制提示。",
  },
  trend: {
    title: "温度趋势",
    description: "查看最近 24 小时的舱温、环境温度和目标温度。",
  },
  readings: {
    title: "采样记录",
    description: "查看采样明细，并支持手动采样和删除记录。",
  },
  alarms: {
    title: "告警中心",
    description: "查看告警信息、处理状态和删除操作。",
  },
  settings: {
    title: "控制配置",
    description: "调整系统目标温度、压力阈值和告警范围。",
  },
};

function formatTime(value: string) {
  return new Date(value).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function statusColor(status: string) {
  if (status.includes("制冷")) return "blue";
  if (status.includes("异常")) return "red";
  if (status.includes("平衡")) return "green";
  return "default";
}

function alarmColor(level: string) {
  if (level === "严重") return "red";
  if (level === "警告") return "orange";
  return "blue";
}

export function App() {
  const [authState, setAuthState] = useState<"checking" | "signedOut" | "signedIn">("checking");
  const [user, setUser] = useState<LoginUser | null>(null);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sampling, setSampling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [activeSection, setActiveSection] = useState<SectionKey>("overview");
  const [form] = Form.useForm<Settings>();

  const initialUsername = useMemo(() => "admin", []);
  const activeCopy = sectionCopy[activeSection];
  const readings = overview?.recent_readings ?? [];
  const latest = overview?.latest_reading ?? null;
  const alarms = overview?.recent_alarms ?? [];
  const activeAlarms = overview?.active_alarms ?? [];
  const sampleCount = Number(overview?.statistics["近24小时采样数"] ?? 0);

  async function loadOverview(silent = false) {
    if (!silent) setLoading(true);
    try {
      const data = await fetchOverview();
      setOverview(data);
      form.setFieldsValue(data.settings);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "加载失败";
      if (detail.includes("登录")) {
        handleSignOut(false);
      } else {
        message.error(detail);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

  async function bootstrapSession() {
    try {
      const me = await fetchMe();
      setUser(me);
      setAuthState("signedIn");
      await loadOverview();
    } catch {
      clearToken();
      setUser(null);
      setOverview(null);
      setAuthState("signedOut");
      setLoading(false);
    }
  }

  useEffect(() => {
    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (authState !== "signedIn") return;
    const timer = window.setInterval(() => {
      void loadOverview(true);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [authState]);

  async function handleLogin(values: { username: string; password: string }) {
    try {
      const result = await login(values.username, values.password);
      setToken(result.access_token);
      setUser(result.user);
      setAuthState("signedIn");
      message.success("登录成功");
      await loadOverview();
    } catch (error) {
      const detail = error instanceof Error ? error.message : "登录失败";
      message.error(detail);
    }
  }

  function handleSignOut(showToast = true) {
    clearToken();
    setUser(null);
    setOverview(null);
    setAuthState("signedOut");
    setLoading(false);
    if (showToast) message.success("已退出登录");
  }

  async function handleSave() {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const updated = await saveSettings(values as Settings);
      setOverview((current) => (current ? { ...current, settings: updated } : current));
      form.setFieldsValue(updated);
      message.success("配置已保存");
      await loadOverview(true);
    } catch (error) {
      if (error instanceof Error && error.message) {
        message.error(error.message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSample() {
    try {
      setSampling(true);
      await createSample();
      message.success("已生成一条新的采样数据");
      await loadOverview(true);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "采样失败";
      message.error(detail);
    } finally {
      setSampling(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "reading") {
        await deleteReading(deleteTarget.item.id);
        message.success("采样记录已删除");
      } else {
        await deleteAlarm(deleteTarget.item.id);
        message.success("告警记录已删除");
      }
      setDeleteTarget(null);
      await loadOverview(true);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "删除失败";
      message.error(detail);
    } finally {
      setDeleting(false);
    }
  }

  async function handleResolve(alarm: Alarm) {
    try {
      await resolveAlarm(alarm.id);
      message.success("告警已标记为处理完成");
      await loadOverview(true);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "处理失败";
      message.error(detail);
    }
  }

  function renderSection() {
    if (!overview) {
      return (
        <Card className="panel">
          <Skeleton active paragraph={{ rows: 10 }} />
        </Card>
      );
    }

    switch (activeSection) {
      case "overview":
        return <OverviewSection overview={overview} />;
      case "trend":
        return <TrendSection readings={readings} targetTemperature={overview.settings.target_temperature} />;
      case "readings":
        return (
          <ReadingsSection
            readings={readings}
            sampling={sampling}
            onSample={handleSample}
            onDeleteReading={(item) => setDeleteTarget({ kind: "reading", item })}
            formatTime={formatTime}
            statusColor={statusColor}
          />
        );
      case "alarms":
        return (
          <AlarmsSection
            alarms={alarms}
            activeAlarms={activeAlarms}
            onResolve={handleResolve}
            onDeleteAlarm={(item) => setDeleteTarget({ kind: "alarm", item })}
            formatTime={formatTime}
            alarmColor={alarmColor}
          />
        );
      case "settings":
        return <SettingsSection form={form} saving={saving} onSave={handleSave} />;
    }
  }

  if (authState === "checking") {
    return (
      <div className="boot-screen">
        <Spin size="large" />
        <Typography.Text type="secondary">正在校验登录状态...</Typography.Text>
      </div>
    );
  }

  if (authState === "signedOut") {
    return (
      <LoginPage
        initialUsername={initialUsername}
        sampleCount={sampleCount}
        activeAlarmCount={activeAlarms.length}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <Layout className="dashboard-shell">
      <Sider width={264} className="dashboard-sider" breakpoint="lg" collapsedWidth={0}>
        <div className="sider-brand">
          <div className="sider-brand__mark">低温</div>
          <div>
            <Typography.Title level={4} className="sider-brand__title">
              低温环境充气真空夹层藏冷冷源保温舱控制系统
            </Typography.Title>
          </div>
        </div>

        <div className="sider-status">
          <Tag color="green">数据库在线</Tag>
          <Tag color={latest?.cooling_on ? "blue" : "default"}>
            {latest?.cooling_on ? "制冷运行" : "待机监测"}
          </Tag>
        </div>

        <Menu
          className="sider-menu"
          mode="inline"
          theme="light"
          items={sections}
          selectedKeys={[activeSection]}
          onClick={({ key }) => setActiveSection(key as SectionKey)}
        />
      </Sider>

      <Layout className="dashboard-main">
        <Content className="dashboard-content">
          <div className="topbar">
            <div>
              <Typography.Text className="topbar__eyebrow">运行总览</Typography.Text>
              <Typography.Title level={2} className="topbar__title">
                {activeCopy.title}
              </Typography.Title>
              <Typography.Paragraph className="topbar__desc">{activeCopy.description}</Typography.Paragraph>
            </div>

            <Space wrap className="topbar__actions">
              <Tag color="blue">当前用户：{user?.full_name ?? "系统管理员"}</Tag>
              <Button icon={<ReloadOutlined />} onClick={() => loadOverview()} loading={loading}>
                刷新数据
              </Button>
              <Button icon={<LogoutOutlined />} onClick={() => handleSignOut()}>
                退出登录
              </Button>
            </Space>
          </div>

          {loading ? (
            <Card className="panel">
              <Skeleton active paragraph={{ rows: 10 }} />
            </Card>
          ) : (
            renderSection()
          )}
        </Content>
      </Layout>

      <DeleteConfirmModal
        open={deleteTarget !== null}
        title={deleteTarget?.kind === "reading" ? "确认删除这条采样记录吗？" : "确认删除这条告警记录吗？"}
        content={
          deleteTarget?.kind === "reading"
            ? `采样时间：${deleteTarget.item ? formatTime(deleteTarget.item.created_at) : ""}`
            : `告警类型：${deleteTarget?.item.category ?? ""}`
        }
        confirmLoading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        extraInfo={
          deleteTarget ? (
            <div className="danger-meta">
              <div>
                <span>记录编号</span>
                <strong>{deleteTarget.item.id}</strong>
              </div>
              <div>
                <span>删除后</span>
                <strong>无法恢复</strong>
              </div>
            </div>
          ) : null
        }
      />
    </Layout>
  );
}
