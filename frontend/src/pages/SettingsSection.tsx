import { Button, Card, Col, Form, InputNumber, Row } from "antd";
import type { FormInstance } from "antd";
import { SaveOutlined } from "@ant-design/icons";
import type { Settings } from "../types";

type Props = {
  form: FormInstance<Settings>;
  saving: boolean;
  onSave: () => void;
};

export function SettingsSection({ form, saving, onSave }: Props) {
  return (
    <section className="section-block">
      <Card className="panel">
        <Form layout="vertical" form={form} requiredMark={false} onFinish={onSave}>
          <Row gutter={16}>
            <Col xs={24} md={12} xl={8}>
              <Form.Item label="目标温度（℃）" name="target_temperature" rules={[{ required: true, message: "请输入目标温度" }]}>
                <InputNumber className="full-width" step={0.1} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Form.Item label="安全余量（℃）" name="safety_margin" rules={[{ required: true, message: "请输入安全余量" }]}>
                <InputNumber className="full-width" step={0.1} min={0.1} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Form.Item label="温度上限（℃）" name="alarm_high_temperature" rules={[{ required: true, message: "请输入温度上限" }]}>
                <InputNumber className="full-width" step={0.1} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Form.Item label="温度下限（℃）" name="alarm_low_temperature" rules={[{ required: true, message: "请输入温度下限" }]}>
                <InputNumber className="full-width" step={0.1} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Form.Item label="压力阈值（kPa）" name="low_pressure_threshold" rules={[{ required: true, message: "请输入压力阈值" }]}>
                <InputNumber className="full-width" step={0.1} min={0} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={8}>
              <Form.Item label="压缩机周期（分钟）" name="compressor_cycle_minutes" rules={[{ required: true, message: "请输入压缩机周期" }]}>
                <InputNumber className="full-width" min={1} max={240} />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>
            保存配置
          </Button>
        </Form>
      </Card>
    </section>
  );
}
