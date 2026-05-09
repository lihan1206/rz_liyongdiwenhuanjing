import React from "react";
import ReactDOM from "react-dom/client";
import { ConfigProvider, theme, App as AntdApp } from "antd";
import zhCN from "antd/locale/zh_CN";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { App } from "./App";
import "antd/dist/reset.css";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: "#1778d1",
          colorSuccess: "#1f9d68",
          colorWarning: "#d9822b",
          colorError: "#cf4a4a",
          colorBgBase: "#f7f9fc",
          colorBgContainer: "#ffffff",
          colorBgLayout: "#eef3f8",
          colorTextBase: "#122033",
          borderRadius: 16,
          fontFamily:
            '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
        },
      }}
    >
      <AntdApp>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </AntdApp>
    </ConfigProvider>
  </React.StrictMode>,
);
