import { Button, Card, Col, Row, Space, Table, Tag, Typography } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import type { Alarm } from "../types";

type Props = {
  alarms: Alarm[];
  activeAlarms: Alarm[];
  onResolve: (alarm: Alarm) => void;
  onDeleteAlarm: (alarm: Alarm) => void;
  formatTime: (value: string) => string;
  alarmColor: (value: string) => string;
};

export function AlarmsSection({ alarms, activeAlarms, onResolve, onDeleteAlarm, formatTime, alarmColor }: Props) {
  return (
    <section className="section-block">
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card className="panel">
            <Table
              rowKey="id"
              pagination={false}
              dataSource={alarms}
              columns={[
                { title: "时间", dataIndex: "created_at", render: (value: string) => formatTime(value) },
                { title: "类型", dataIndex: "category" },
                { title: "级别", dataIndex: "level", render: (value: string) => <Tag color={alarmColor(value)}>{value}</Tag> },
                { title: "内容", dataIndex: "message" },
                {
                  title: "状态",
                  dataIndex: "resolved",
                  render: (value: boolean) => <Tag color={value ? "green" : "red"}>{value ? "已处理" : "未处理"}</Tag>,
                },
                {
                  title: "操作",
                  render: (_: unknown, record: Alarm) => (
                    <Space>
                      {!record.resolved ? (
                        <Button size="small" onClick={() => onResolve(record)}>
                          标记已处理
                        </Button>
                      ) : null}
                      <Button type="link" danger icon={<DeleteOutlined />} onClick={() => onDeleteAlarm(record)}>
                        删除
                      </Button>
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Space direction="vertical" size={16} style={{ width: "100%" }}>
            {activeAlarms.length === 0 ? (
              <Card className="panel">
                <Typography.Text type="secondary">当前没有活跃告警。</Typography.Text>
              </Card>
            ) : (
              activeAlarms.slice(0, 3).map((item) => (
                <Card key={item.id} className="panel alarm-card" size="small">
                  <Space direction="vertical" size={6} style={{ width: "100%" }}>
                    <Space>
                      <Tag color={alarmColor(item.level)}>{item.level}</Tag>
                      <span>{item.category}</span>
                    </Space>
                    <Typography.Text>{item.message}</Typography.Text>
                    <Typography.Text type="secondary">{formatTime(item.created_at)}</Typography.Text>
                  </Space>
                </Card>
              ))
            )}
          </Space>
        </Col>
      </Row>
    </section>
  );
}
