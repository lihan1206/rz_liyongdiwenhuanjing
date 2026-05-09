import { Alert, Card, Col, Row, Space, Statistic, Tag, Typography } from "antd";
import type { OverviewResponse } from "../types";

type Props = {
  overview: OverviewResponse;
};

function statusColor(status: string) {
  if (status.includes("制冷")) return "blue";
  if (status.includes("异常")) return "red";
  if (status.includes("平衡")) return "green";
  return "default";
}

export function OverviewSection({ overview }: Props) {
  const latest = overview.latest_reading;
  const activeAlarms = overview.active_alarms;

  return (
    <section className="section-block">
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
          <Card className="stat-card stat-card--primary">
            <Statistic title="当前舱温" value={latest?.cabinet_temperature ?? "--"} suffix="℃" />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="stat-card">
            <Statistic title="环境温度" value={latest?.ambient_temperature ?? "--"} suffix="℃" />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="stat-card">
            <Statistic title="夹层压力" value={latest?.pressure_kpa ?? "--"} suffix="kPa" />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="stat-card">
            <Statistic title="活跃告警" value={activeAlarms.length} />
          </Card>
        </Col>
      </Row>

      <Card className="panel panel--notice" style={{ marginTop: 16 }}>
        <Space direction="vertical" size={10} style={{ width: "100%" }}>
          <Space wrap>
            <Tag color={statusColor(latest?.control_state ?? "")}>{latest?.control_state ?? "无状态"}</Tag>
            <Tag color={latest?.cooling_on ? "blue" : "default"}>
              {latest?.cooling_on ? "制冷机运行中" : "制冷机待机"}
            </Tag>
            <Tag color="gold">目标 {overview.settings.target_temperature.toFixed(1)} ℃</Tag>
          </Space>
          <Alert type="info" showIcon message={overview.control_hint} />
          <div className="meta-grid">
            <div className="meta-grid__item">
              <span>安全余量</span>
              <strong>{overview.settings.safety_margin.toFixed(1)} ℃</strong>
            </div>
            <div className="meta-grid__item">
              <span>告警上限</span>
              <strong>{overview.settings.alarm_high_temperature.toFixed(1)} ℃</strong>
            </div>
            <div className="meta-grid__item">
              <span>告警下限</span>
              <strong>{overview.settings.alarm_low_temperature.toFixed(1)} ℃</strong>
            </div>
            <div className="meta-grid__item">
              <span>压力阈值</span>
              <strong>{overview.settings.low_pressure_threshold.toFixed(1)} kPa</strong>
            </div>
          </div>
        </Space>
      </Card>
    </section>
  );
}
