import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilterX, Clock } from "lucide-react";
import { TestAssignment } from "@shared/schema";

interface AssignmentsListProps {
  todayAssignments: TestAssignment[];
  tomorrowAssignments: TestAssignment[];
  isLoading?: boolean;
}

const priorityColorMap = {
  high: "bg-red-100 text-red-800",
  medium: "bg-amber-100 text-amber-800",
  low: "bg-blue-100 text-blue-800",
};

export default function AssignmentsList({ 
  todayAssignments, 
  tomorrowAssignments, 
  isLoading = false 
}: AssignmentsListProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <Card>
      <CardHeader className="px-6 py-4 flex flex-row items-center justify-between border-b border-neutral-200">
        <CardTitle className="text-base font-medium">Your Assignments</CardTitle>
        <Button variant="ghost" size="icon">
          <FilterX className="h-5 w-5 text-neutral-500" />
        </Button>
      </CardHeader>
      <CardContent className="px-6 py-4">
        {isLoading ? (
          <div className="text-center py-4">Loading assignments...</div>
        ) : (
          <>
            <div className="mb-4">
              <div className="text-sm text-neutral-500 mb-2">Today</div>
              <div className="space-y-3">
                {todayAssignments.length === 0 ? (
                  <div className="text-sm text-neutral-500 italic">No assignments for today</div>
                ) : (
                  todayAssignments.map((assignment) => (
                    <div key={assignment.id} className="p-3 border border-neutral-200 rounded-lg hover:bg-neutral-50">
                      <div className="flex justify-between items-start mb-2">
                        <div className="text-sm font-medium">Test Method #{assignment.testMethodId}</div>
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${priorityColorMap[assignment.priority as keyof typeof priorityColorMap] || priorityColorMap.medium}`}>
                          {assignment.priority.charAt(0).toUpperCase() + assignment.priority.slice(1)}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 mb-1">Test Request #{assignment.testRequestId}</div>
                      <div className="flex justify-between items-center mt-2">
                        <div className="flex items-center">
                          <Clock className="h-3 w-3 text-neutral-500 mr-1" />
                          <span className="text-xs">Due {formatTime(new Date(assignment.dueDate))}</span>
                        </div>
                        <Button variant="link" className="text-xs text-primary-600 p-0 h-auto">
                          Start
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div>
              <div className="text-sm text-neutral-500 mb-2">Tomorrow</div>
              <div className="space-y-3">
                {tomorrowAssignments.length === 0 ? (
                  <div className="text-sm text-neutral-500 italic">No assignments for tomorrow</div>
                ) : (
                  tomorrowAssignments.map((assignment) => (
                    <div key={assignment.id} className="p-3 border border-neutral-200 rounded-lg hover:bg-neutral-50">
                      <div className="flex justify-between items-start mb-2">
                        <div className="text-sm font-medium">Test Method #{assignment.testMethodId}</div>
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${priorityColorMap[assignment.priority as keyof typeof priorityColorMap] || priorityColorMap.medium}`}>
                          {assignment.priority.charAt(0).toUpperCase() + assignment.priority.slice(1)}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 mb-1">Test Request #{assignment.testRequestId}</div>
                      <div className="flex justify-between items-center mt-2">
                        <div className="flex items-center">
                          <Clock className="h-3 w-3 text-neutral-500 mr-1" />
                          <span className="text-xs">Due {formatTime(new Date(assignment.dueDate))}</span>
                        </div>
                        <Button variant="link" className="text-xs text-neutral-500 p-0 h-auto">
                          Prepare
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
