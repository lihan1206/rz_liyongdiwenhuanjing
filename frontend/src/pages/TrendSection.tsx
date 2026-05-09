import { Card } from "antd";
import { TrendChart } from "../components/TrendChart";
import type { Reading } from "../types";

type Props = {
  readings: Reading[];
  targetTemperature: number;
};

export function TrendSection({ readings, targetTemperature }: Props) {
  return (
    <section className="section-block">
      <Card className="panel panel--chart">
        <TrendChart readings={readings} targetTemperature={targetTemperature} />
      </Card>
    </section>
  );
}
