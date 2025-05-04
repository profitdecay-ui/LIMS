import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"

interface AuditLog {
  id: number
  createdAt: string
  userId: number
  username: string
  fullName: string
  action: string
  entityType: string
  details: any
}

interface AuditTrailProps {
  itemId: number
  itemType: string
}

export function AuditTrail({ itemId, itemType }: AuditTrailProps) {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const { toast } = useToast()

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/inventory/${itemId}/logs`)
        
        if (!response.ok) {
          throw new Error('Không thể tải nhật ký hoạt động')
        }
        
        const data = await response.json()
        setLogs(data)
      } catch (error) {
        console.error('Lỗi khi tải nhật ký hoạt động:', error)
        toast({
          title: "Lỗi",
          description: "Không thể tải nhật ký hoạt động",
          variant: "destructive"
        })
      } finally {
        setLoading(false)
      }
    }
    
    if (itemId) {
      fetchLogs()
    }
  }, [itemId, toast])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(date)
  }

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'create':
        return 'Tạo mới'
      case 'update':
        return 'Cập nhật'
      case 'delete':
        return 'Xóa'
      case 'scan':
        return 'Quét QR'
      default:
        return action
    }
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case 'create':
        return 'text-green-600'
      case 'update':
        return 'text-blue-600'
      case 'delete':
        return 'text-red-600'
      case 'scan':
        return 'text-purple-600'
      default:
        return 'text-gray-600'
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Nhật ký hoạt động</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nhật ký hoạt động</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] pr-4">
          {logs.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              Không có hoạt động nào được ghi nhận
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => (
                <div key={log.id} className="border-b pb-2 last:border-0">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className={`font-medium ${getActionColor(log.action)}`}>
                        {getActionLabel(log.action)}
                      </span>
                      <span className="ml-2 text-sm">bởi</span>
                      <span className="ml-1 font-medium">
                        {log.fullName || log.username || `User #${log.userId}`}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(log.createdAt)}
                    </span>
                  </div>
                  
                  {log.details && (
                    <div className="mt-1 text-sm text-muted-foreground">
                      {log.action === 'update' && log.details.changes && (
                        <div className="text-xs mt-1">
                          <div className="font-medium mb-1">Thay đổi:</div>
                          <ul className="list-disc pl-4">
                            {Object.entries(log.details.changes).map(([key, value]: [string, any]) => (
                              <li key={key}>
                                {key}: {typeof value === 'object' ? (
                                  <>
                                    {value.from !== undefined && <span>từ "{value.from}" </span>}
                                    {value.to !== undefined && <span>thành "{value.to}"</span>}
                                  </>
                                ) : (
                                  String(value)
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {log.action === 'delete' && (
                        <div className="text-xs mt-1">
                          Đã xóa {itemType} "{log.details.itemName}" (mã: {log.details.itemType})
                        </div>
                      )}
                      
                      {log.action === 'scan' && (
                        <div className="text-xs mt-1">
                          Lần đầu quét {itemType} và ghi nhận ngày mở
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}