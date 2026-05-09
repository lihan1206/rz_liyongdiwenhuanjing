import { Card, Form, Input, Space, Statistic, Typography, Button } from "antd";
import { LoginOutlined } from "@ant-design/icons";

type Props = {
  initialUsername: string;
  sampleCount: number;
  activeAlarmCount: number;
  onLogin: (values: { username: string; password: string }) => Promise<void> | void;
};

export function LoginPage({ initialUsername, sampleCount, activeAlarmCount, onLogin }: Props) {
  const [form] = Form.useForm<{ username: string; password: string }>();

  return (
    <div className="login-page">
      <div className="login-page__visual">
        <div className="login-page__badge">保温舱</div>
        <Typography.Title level={1} className="login-page__title">
          低温环境充气真空夹层藏冷冷源保温舱控制系统
        </Typography.Title>
        <Typography.Paragraph className="login-page__desc">
          这里可以实时查看舱温、环境温度、压力、制冷状态和告警信息，适合值守人员快速判断设备运行情况。
        </Typography.Paragraph>
        <div className="login-page__cards">
          <Card size="small" className="mini-card">
            <Statistic title="实时采样" value={sampleCount} suffix="条" />
          </Card>
          <Card size="small" className="mini-card">
            <Statistic title="活跃告警" value={activeAlarmCount} />
          </Card>
          <Card size="small" className="mini-card">
            <Statistic title="默认账号" value="admin / 123456" />
          </Card>
        </div>
      </div>

      <Card className="login-panel">
        <Space direction="vertical" size={18} style={{ width: "100%" }}>
          <div>
            <Typography.Title level={3} style={{ marginBottom: 6 }}>
              登录系统
            </Typography.Title>
            <Typography.Text type="secondary">请输入账号信息后进入监控后台。</Typography.Text>
          </div>
          <Form form={form} layout="vertical" initialValues={{ username: initialUsername }} onFinish={onLogin}>
            <Form.Item label="用户名" name="username" rules={[{ required: true, message: "请输入用户名" }]}>
              <Input placeholder="请输入用户名" />
            </Form.Item>
            <Form.Item label="密码" name="password" rules={[{ required: true, message: "请输入密码" }]}>
              <Input.Password placeholder="请输入密码" />
            </Form.Item>
            <Button type="primary" htmlType="submit" icon={<LoginOutlined />} block>
              登录
            </Button>
          </Form>
        </Space>
      </Card>
    </div>
  );
}
