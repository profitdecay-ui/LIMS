import React, { useEffect, useRef, useState } from "react";
import { Chart, registerables } from "chart.js";
import { ChartData } from "@/lib/types";
import { CHART_COLORS } from "@/lib/constants";

// Register all Chart.js components
Chart.register(...registerables);

interface TestRequestsChartProps {
  chartData: ChartData;
}

const TestRequestsChart: React.FC<TestRequestsChartProps> = ({ chartData }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const [activeFilter, setActiveFilter] = useState<string>("month");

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
        type: "line",
        data: chartData,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "top",
              labels: {
                usePointStyle: true,
                boxWidth: 6
              }
            },
            tooltip: {
              mode: "index",
              intersect: false
            }
          },
          scales: {
            x: {
              grid: {
                display: false
              }
            },
            y: {
              beginAtZero: true,
              grid: {
                borderDash: [2, 4],
                drawBorder: false
              }
            }
          }
        }
      });
    }
  }, [chartData]);

  // Filter buttons for the chart
  const handleFilterChange = (filter: string) => {
    setActiveFilter(filter);
    // In a real app, this would fetch different data based on the filter
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Xu hướng kiểm nghiệm</h3>
        <div className="flex space-x-2">
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              activeFilter === "month"
                ? "bg-primary-100 text-primary-600"
                : "bg-white text-gray-600"
            }`}
            onClick={() => handleFilterChange("month")}
          >
            Tháng
          </button>
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              activeFilter === "quarter"
                ? "bg-primary-100 text-primary-600"
                : "bg-white text-gray-600"
            }`}
            onClick={() => handleFilterChange("quarter")}
          >
            Quý
          </button>
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              activeFilter === "year"
                ? "bg-primary-100 text-primary-600"
                : "bg-white text-gray-600"
            }`}
            onClick={() => handleFilterChange("year")}
          >
            Năm
          </button>
        </div>
      </div>
      <div className="chart-container" style={{ position: "relative", height: "300px", width: "100%" }}>
        <canvas ref={chartRef}></canvas>
      </div>
    </div>
  );
};

export default TestRequestsChart;
