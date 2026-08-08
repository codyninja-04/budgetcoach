import { createClient } from '@/lib/supabase/server';
import { ChatMessage } from '@/lib/types';
import ChatInterface from '@/components/chat/ChatInterface';

export const dynamic = 'force-dynamic';

// The chat is the app. We load the most recent rolling session so the conversation
// picks up where it left off, then hand everything to the client interface.
export default async function ChatPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let initialMessages: ChatMessage[] = [];
  if (user) {
    const { data: session } = await supabase
      .from('chat_sessions')
      .select('messages')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (session?.messages) initialMessages = session.messages as ChatMessage[];
  }

  return <ChatInterface initialMessages={initialMessages} />;
}
