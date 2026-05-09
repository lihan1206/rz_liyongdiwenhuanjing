import { Alert, Modal, Space, Tag, Typography } from "antd";
import type { ReactNode } from "react";

type Props = {
  open: boolean;
  title: string;
  content: string;
  extraInfo?: ReactNode;
  confirmText?: string;
  confirmLoading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteConfirmModal({
  open,
  title,
  content,
  extraInfo,
  confirmText = "确认删除",
  confirmLoading = false,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <Modal
      centered
      open={open}
      title={null}
      onCancel={onCancel}
      onOk={onConfirm}
      okText={confirmText}
      cancelText="取消"
      confirmLoading={confirmLoading}
      okButtonProps={{ danger: true, size: "large" }}
      cancelButtonProps={{ size: "large" }}
      wrapClassName="danger-modal"
      width={560}
    >
      <div className="danger-modal__panel">
        <Space direction="vertical" size={16} style={{ width: "100%" }}>
          <Tag color="red" style={{ width: "fit-content", margin: 0 }}>
            删除确认
          </Tag>
          <div className="danger-modal__headline">
            <Typography.Title level={4} style={{ margin: 0 }}>
              {title}
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
              {content}
            </Typography.Paragraph>
          </div>
          <Alert
            type="warning"
            showIcon
            message="该操作不可撤销"
            description="删除后记录会立即从列表中移除，后续统计将不再包含这条数据，请确认不会影响你的排查和留档。"
          />
          {extraInfo}
        </Space>
      </div>
    </Modal>
  );
}
