import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ComplaintData {
  title: string;
  description: string;
  category: string;
  location: string;
}

export const useChatbot = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I'm here to help you file a complaint. Could you please tell me what issue you'd like to report?",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [complaintData, setComplaintData] = useState<ComplaintData | null>(null);

  const sendMessage = async (userMessage: string) => {
    const newMessages: Message[] = [...messages, { role: "user", content: userMessage }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/complaint-chatbot`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ messages: newMessages }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to get response from chatbot");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  assistantMessage += content;
                  setMessages([...newMessages, { role: "assistant", content: assistantMessage }]);
                }
              } catch (e) {
                // Ignore parsing errors for incomplete chunks
              }
            }
          }
        }
      }

      // Check if the message contains COMPLAINT_READY
      if (assistantMessage.includes("COMPLAINT_READY:")) {
        const jsonMatch = assistantMessage.match(/COMPLAINT_READY:\s*(\{[^}]+\})/);
        if (jsonMatch) {
          try {
            const data = JSON.parse(jsonMatch[1]);
            setComplaintData(data);
          } catch (e) {
            console.error("Failed to parse complaint data:", e);
          }
        }
      }
    } catch (error) {
      console.error("Error in chatbot:", error);
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: "I'm sorry, I encountered an error. Please try using the manual form instead.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setMessages([
      {
        role: "assistant",
        content: "Hello! I'm here to help you file a complaint. Could you please tell me what issue you'd like to report?",
      },
    ]);
    setComplaintData(null);
  };

  return { messages, sendMessage, isLoading, complaintData, reset };
};
