import { Button, Card, Space, Table, Tag } from "antd";
import { DeleteOutlined, ThunderboltOutlined } from "@ant-design/icons";
import type { Reading } from "../types";

type Props = {
  readings: Reading[];
  sampling: boolean;
  onSample: () => void;
  onDeleteReading: (record: Reading) => void;
  formatTime: (value: string) => string;
  statusColor: (value: string) => string;
};

export function ReadingsSection({ readings, sampling, onSample, onDeleteReading, formatTime, statusColor }: Props) {
  return (
    <section className="section-block">
      <Card className="panel">
        <Space style={{ marginBottom: 12 }}>
          <Button type="primary" icon={<ThunderboltOutlined />} onClick={onSample} loading={sampling}>
            立即采样
          </Button>
        </Space>
        <Table
          rowKey="id"
          pagination={false}
          dataSource={readings}
          columns={[
            { title: "时间", dataIndex: "created_at", render: (value: string) => formatTime(value) },
            { title: "舱温", dataIndex: "cabinet_temperature", render: (value: number) => `${value.toFixed(1)} ℃` },
            { title: "环境温度", dataIndex: "ambient_temperature", render: (value: number) => `${value.toFixed(1)} ℃` },
            { title: "压力", dataIndex: "pressure_kpa", render: (value: number) => `${value.toFixed(1)} kPa` },
            {
              title: "状态",
              dataIndex: "control_state",
              render: (value: string) => <Tag color={statusColor(value)}>{value}</Tag>,
            },
            { title: "备注", dataIndex: "note" },
            {
              title: "操作",
              render: (_: unknown, record: Reading) => (
                <Button type="link" danger icon={<DeleteOutlined />} onClick={() => onDeleteReading(record)}>
                  删除
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </section>
  );
}
