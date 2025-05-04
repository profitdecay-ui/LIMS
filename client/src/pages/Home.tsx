import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { FileText, Download, ExternalLink } from "lucide-react";

export default function Home() {
  const [currentTime, setCurrentTime] = useState<string>(new Date().toLocaleTimeString());

  useEffect(() => {
    // Update time every second
    const intervalId = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);

    // Clean up interval on component unmount
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="bg-gray-50 min-h-screen flex flex-col items-center justify-center p-4 font-sans">
      <div className="bg-white shadow-md rounded-lg p-8 md:p-12 text-center max-w-4xl w-full transition-all duration-300 hover:shadow-lg mb-6">
        <h1 className="text-4xl md:text-6xl font-medium text-indigo-500 mb-4 tracking-tight">
          Tiêu chuẩn Azenat VBF
        </h1>
        <p className="text-gray-600 text-lg md:text-xl mb-6">
          Hệ thống quản lý tiêu chuẩn dược phẩm
        </p>
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          <Button asChild size="lg" className="bg-indigo-600 hover:bg-indigo-700">
            <Link href="/standards/documents">
              <FileText className="mr-2 h-5 w-5" />
              Xem tất cả tài liệu
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/standards">
              <ExternalLink className="mr-2 h-5 w-5" />
              Quản lý tiêu chuẩn
            </Link>
          </Button>
        </div>
        <p className="text-sm text-gray-400 mt-4">
          Thời gian hiện tại: {currentTime}
        </p>
      </div>

      <div className="bg-white shadow-md rounded-lg p-8 max-w-4xl w-full mb-6">
        <h2 className="text-2xl font-semibold text-indigo-600 mb-4">Tài liệu Tiêu chuẩn Azenat VBF</h2>
        <div className="p-6 border rounded-lg mb-4 hover:border-indigo-300 transition-colors">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xl font-medium">Tiêu chuẩn Azenat VBF (duyệt 15.10.21)</h3>
              <p className="text-gray-500 mt-1">Tiêu chuẩn dược phẩm cho sản phẩm Azenat VBF</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex items-center">
                <FileText className="mr-2 h-4 w-4" />
                Xem
              </Button>
              <Button variant="outline" size="sm" className="flex items-center">
                <Download className="mr-2 h-4 w-4" />
                Tải xuống
              </Button>
            </div>
          </div>
        </div>
        
        <div className="mt-6">
          <h3 className="text-lg font-medium mb-3">Thông tin tiêu chuẩn</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm font-medium text-gray-500">Tên sản phẩm</p>
              <p className="font-medium">Azenat VBF</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm font-medium text-gray-500">Phiên bản</p>
              <p className="font-medium">2.0</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm font-medium text-gray-500">Ngày phê duyệt</p>
              <p className="font-medium">15/10/2021</p>
            </div>
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm font-medium text-gray-500">Trạng thái</p>
              <p className="font-medium">
                <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                  Đã phê duyệt
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}