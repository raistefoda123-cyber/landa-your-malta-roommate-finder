import { useState, useRef, useEffect } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useConversations, useMessages, useMessageActions } from '@/hooks/useMessaging';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Send, ArrowLeft, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function Messages() {
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { conversations, loading: convsLoading } = useConversations();
  const { sendMessage, sending } = useMessageActions();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get selected conversation's other user
  const selectedConversation = conversations.find(c => c.id === conversationId);
  const otherUserId = selectedConversation?.other_user?.id || searchParams.get('userId');
  
  const { messages, loading: msgsLoading } = useMessages(conversationId, otherUserId || undefined);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otherUserId || !newMessage.trim()) return;

    const adId = searchParams.get('adId') || selectedConversation?.ad_id || undefined;
    const success = await sendMessage(otherUserId, newMessage, adId);
    if (success) {
      setNewMessage('');
    }
  };

  if (authLoading || !user) {
    return (
      <Layout>
        <div className="landa-container py-12">
          <div className="text-center text-muted-foreground">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="landa-container py-6">
        <div className="flex items-center gap-4 mb-6">
          <Link to="/" className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold">Messages</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)] min-h-[500px]">
          {/* Conversations List */}
          <div className="landa-card p-4 lg:col-span-1 flex flex-col">
            <h2 className="font-semibold mb-4">Conversations</h2>
            
            {convsLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading...</div>
            ) : conversations.length === 0 ? (
              <div className="text-center text-muted-foreground py-8 px-4">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium text-foreground mb-1">No messages yet</p>
                <p className="text-sm">When you message someone about their ad, it will appear here.</p>
                <Link to="/ads" className="inline-block mt-4">
                  <Button variant="outline" size="sm">Browse Listings</Button>
                </Link>
              </div>
            ) : (
              <ScrollArea className="flex-1">
                <div className="space-y-2">
                  {conversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => navigate(`/messages/${conv.id}`)}
                      className={`w-full p-3 rounded-lg text-left transition-colors ${
                        conversationId === conv.id 
                          ? 'bg-primary/10 border-l-2 border-primary' 
                          : 'hover:bg-muted'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={conv.other_user?.avatar_url || undefined} />
                          <AvatarFallback>
                            {conv.other_user?.full_name?.charAt(0) || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-medium truncate">
                              {conv.other_user?.full_name || 'Unknown User'}
                            </span>
                            {conv.unread_count && conv.unread_count > 0 && (
                              <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">
                                {conv.unread_count}
                              </span>
                            )}
                          </div>
                          {conv.last_message && (
                            <p className="text-sm text-muted-foreground truncate">
                              {conv.last_message.content}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Messages Panel */}
          <div className="landa-card p-4 lg:col-span-2 flex flex-col">
            {!otherUserId ? (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Select a conversation to view messages</p>
                </div>
              </div>
            ) : (
              <>
                {/* Header */}
                {selectedConversation?.other_user && (
                  <div className="flex items-center gap-3 pb-4 border-b border-border mb-4">
                    <Link to={`/profile/${selectedConversation.other_user.id}`}>
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={selectedConversation.other_user.avatar_url || undefined} />
                        <AvatarFallback>
                          {selectedConversation.other_user.full_name?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                    </Link>
                    <div>
                      <Link 
                        to={`/profile/${selectedConversation.other_user.id}`}
                        className="font-semibold hover:underline"
                      >
                        {selectedConversation.other_user.full_name}
                      </Link>
                      {selectedConversation.ad && (
                        <p className="text-sm text-muted-foreground">
                          Re: {selectedConversation.ad.title}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Messages */}
                <ScrollArea className="flex-1 pr-4">
                  {msgsLoading ? (
                    <div className="text-center text-muted-foreground py-8">Loading messages...</div>
                  ) : messages.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8 px-4">
                      <p className="font-medium text-foreground mb-1">Start the conversation</p>
                      <p className="text-sm">Introduce yourself and mention what you're looking for. Be friendly!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msg) => {
                        const isOwn = msg.sender_id === user.id;
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                                isOwn
                                  ? 'bg-primary text-primary-foreground rounded-br-md'
                                  : 'bg-muted rounded-bl-md'
                              }`}
                            >
                              <p className="break-words">{msg.content}</p>
                              <p className={`text-xs mt-1 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>

                {/* Input */}
                <form onSubmit={handleSendMessage} className="flex gap-2 pt-4 border-t border-border mt-4">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1"
                    maxLength={2000}
                    disabled={sending}
                  />
                  <Button 
                    type="submit" 
                    disabled={sending || !newMessage.trim()}
                    className="landa-btn-primary"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
