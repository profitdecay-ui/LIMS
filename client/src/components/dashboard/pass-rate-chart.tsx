import React, { useEffect, useRef } from "react";
import { Chart, registerables } from "chart.js";
import { ChartData } from "@/lib/types";
import { CHART_COLORS } from "@/lib/constants";

// Register all Chart.js components
Chart.register(...registerables);

interface PassRateChartProps {
  chartData: ChartData;
}

const PassRateChart: React.FC<PassRateChartProps> = ({ chartData }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    // Destroy existing chart
    const chartInstance = Chart.getChart(chartRef.current);
    if (chartInstance) {
      chartInstance.destroy();
    }

    // Create new chart
    const ctx = chartRef.current.getContext("2d");
    if (ctx) {
      new Chart(ctx, {
        type: "doughnut",
        data: chartData,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "70%",
          plugins: {
            legend: {
              display: false
            }
          }
        }
      });
    }
  }, [chartData]);

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Tỷ lệ đạt tiêu chuẩn</h3>
      </div>
      <div className="flex flex-col items-center">
        <div className="chart-container" style={{ height: "200px" }}>
          <canvas ref={chartRef}></canvas>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 w-full">
          <div className="flex items-center">
            <span className="w-3 h-3 bg-success rounded-full mr-2"></span>
            <span className="text-sm text-gray-600">
              Đạt tiêu chuẩn ({chartData.datasets[0].data[0]}%)
            </span>
          </div>
          <div className="flex items-center">
            <span className="w-3 h-3 bg-danger rounded-full mr-2"></span>
            <span className="text-sm text-gray-600">
              Không đạt ({chartData.datasets[0].data[1]}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PassRateChart;
