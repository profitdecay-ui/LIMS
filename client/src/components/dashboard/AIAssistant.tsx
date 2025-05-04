import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Brain, SendHorizontal } from "lucide-react";

export default function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [conversation, setConversation] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Hello! I'm your lab assistant. How can I help you today?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = () => {
    if (!query.trim()) return;
    
    // Add user message to conversation
    setConversation([...conversation, { role: "user", content: query }]);
    
    // In a real implementation, this would call the FastAPI service
    setIsLoading(true);
    
    // Simulate API response
    setTimeout(() => {
      setConversation(prev => [
        ...prev, 
        { 
          role: "assistant", 
          content: "I'll need to integrate with the FastAPI service to provide real assistance. For now, I'm just a placeholder." 
        }
      ]);
      setIsLoading(false);
      setQuery("");
    }, 1000);
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button 
              className="h-14 w-14 rounded-full shadow-lg" 
              size="icon"
            >
              <Brain className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <SheetContent className="sm:max-w-md p-0 flex flex-col">
            <SheetHeader className="p-4 border-b">
              <SheetTitle>Lab AI Assistant</SheetTitle>
              <SheetDescription>
                Ask questions about standards, test methods, or data analysis
              </SheetDescription>
            </SheetHeader>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {conversation.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`rounded-lg px-4 py-2 max-w-[80%] ${
                      message.role === "assistant"
                        ? "bg-neutral-100 text-neutral-900"
                        : "bg-primary-600 text-white"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="rounded-lg px-4 py-2 bg-neutral-100 text-neutral-900">
                    <div className="flex space-x-1">
                      <div className="h-2 w-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                      <div className="h-2 w-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                      <div className="h-2 w-2 bg-neutral-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <SheetFooter className="border-t p-4">
              <div className="flex w-full space-x-2">
                <Textarea
                  placeholder="Ask a question..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  className="min-h-10 flex-1"
                />
                <Button 
                  onClick={handleSubmit} 
                  disabled={!query.trim() || isLoading}
                  size="icon"
                >
                  <SendHorizontal className="h-5 w-5" />
                </Button>
              </div>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
