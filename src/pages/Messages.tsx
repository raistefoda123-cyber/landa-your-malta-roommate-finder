import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useConversations, useMessages, useMessageActions, MessageWithStatus, MessageAttachmentWithUrl } from '@/hooks/useMessaging';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Send, ArrowLeft, ImagePlus, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type PendingAttachment = {
  id: string;
  file: File;
  previewUrl: string;
};

export default function Messages() {
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { conversations, loading: convsLoading } = useConversations();
  const { getOrCreateConversation } = useMessageActions();
  const { toast } = useToast();
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [pendingUploads, setPendingUploads] = useState<Record<string, PendingAttachment[]>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const maxAttachmentCount = 5;
  const maxAttachmentSize = 5 * 1024 * 1024;

  // Get selected conversation's other user
  const selectedConversation = conversations.find(c => c.id === conversationId);
  const otherUserId = selectedConversation?.other_user?.id || searchParams.get('userId');
  
  const { messages, loading: msgsLoading, setMessages, attachmentsByMessage, setAttachmentsByMessage } = useMessages(
    conversationId,
    otherUserId || undefined
  );

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    return () => {
      pendingAttachments.forEach((attachment) => URL.revokeObjectURL(attachment.previewUrl));
      Object.values(pendingUploads)
        .flat()
        .forEach((attachment) => URL.revokeObjectURL(attachment.previewUrl));
    };
  }, [pendingAttachments, pendingUploads]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sortMessages = useCallback((list: MessageWithStatus[]) => {
    return [...list].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, []);

  const getFileExtension = (file: File) => {
    const fromName = file.name.split('.').pop();
    if (fromName) return fromName.toLowerCase();
    if (file.type === 'image/jpeg') return 'jpg';
    if (file.type === 'image/png') return 'png';
    if (file.type === 'image/webp') return 'webp';
    return 'jpg';
  };

  const getImageDimensions = (file: File) =>
    new Promise<{ width: number | null; height: number | null }>((resolve) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        resolve({ width: image.width, height: image.height });
        URL.revokeObjectURL(url);
      };
      image.onerror = () => {
        resolve({ width: null, height: null });
        URL.revokeObjectURL(url);
      };
      image.src = url;
    });

  const handleAttachFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';

    if (files.length === 0) return;

    const availableSlots = maxAttachmentCount - pendingAttachments.length;
    if (availableSlots <= 0) {
      toast({
        title: 'Limit reached',
        description: `You can attach up to ${maxAttachmentCount} photos.`,
        variant: 'destructive',
      });
      return;
    }

    const accepted: PendingAttachment[] = [];
    files.slice(0, availableSlots).forEach((file) => {
      if (!allowedImageTypes.has(file.type)) {
        toast({
          title: 'Unsupported file',
          description: 'Only JPG, PNG, or WebP images are allowed.',
          variant: 'destructive',
        });
        return;
      }

      if (file.size > maxAttachmentSize) {
        toast({
          title: 'File too large',
          description: 'Each image must be 5MB or less.',
          variant: 'destructive',
        });
        return;
      }

      accepted.push({
        id: `pending-${Date.now()}-${file.name}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    });

    if (accepted.length < files.length) {
      if (files.length > availableSlots) {
        toast({
          title: 'Limit reached',
          description: `Only ${availableSlots} more photo(s) allowed.`,
        });
      }
    }

    if (accepted.length > 0) {
      setPendingAttachments((prev) => [...prev, ...accepted]);
    }
  };

  const removePendingAttachment = (id: string) => {
    setPendingAttachments((prev) => {
      const next = prev.filter((attachment) => attachment.id !== id);
      const removed = prev.find((attachment) => attachment.id === id);
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return next;
    });
  };

  const sendMessageOptimistic = useCallback(
    async (content: string, attachments: PendingAttachment[] = [], tempId?: string) => {
      if (!user || !otherUserId) return;
      const trimmed = content.trim();
      if (!trimmed && attachments.length === 0) return;
      if (trimmed.length > 2000) {
        toast({
          title: 'Message too long',
          description: 'Messages are limited to 2000 characters.',
          variant: 'destructive',
        });
        return;
      }

      const adId = searchParams.get('adId') || selectedConversation?.ad_id || null;
      const optimisticId = tempId || `temp-${Date.now()}`;
      const hasAttachments = attachments.length > 0;

      // Optimistic send: render immediately, then reconcile with DB row + uploads.
      if (!tempId) {
        const optimisticMessage: MessageWithStatus = {
          id: optimisticId,
          sender_id: user.id,
          receiver_id: otherUserId,
          content: trimmed,
          ad_id: adId,
          is_read: false,
          created_at: new Date().toISOString(),
          status: 'sending',
        };
        setMessages((prev) => sortMessages([...prev, optimisticMessage]));
        if (hasAttachments) {
          setPendingUploads((prev) => ({ ...prev, [optimisticId]: attachments }));
          setAttachmentsByMessage((prev) => ({
            ...prev,
            [optimisticId]: attachments.map((attachment) => ({
              id: attachment.id,
              message_id: optimisticId,
              url: attachment.previewUrl,
              isLocal: true,
            })),
          }));
        }
      } else {
        setMessages((prev) =>
          prev.map((msg) => (msg.id === optimisticId ? { ...msg, status: 'sending' } : msg))
        );
      }

      setSending(true);
      try {
        const conversationKey = await getOrCreateConversation(otherUserId, adId || undefined);
        if (!conversationKey) {
          throw new Error('Failed to create conversation.');
        }

        const { data, error } = await supabase
          .from('messages')
          .insert({
            sender_id: user.id,
            receiver_id: otherUserId,
            content: trimmed,
            ad_id: adId,
          })
          .select('*')
          .single();

        if (error || !data) {
          throw error || new Error('Failed to send message.');
        }

        await supabase
          .from('conversations')
          .update({ last_message_at: new Date().toISOString() })
          .eq('id', conversationKey);

        setMessages((prev) => {
          const next = prev.filter((msg) => msg.id !== optimisticId && msg.id !== data.id);
          next.push(hasAttachments ? { ...data, status: 'sending' } : data);
          return sortMessages(next);
        });

        if (hasAttachments) {
          const uploadedAttachments: MessageAttachmentWithUrl[] = [];
          const failedAttachments: string[] = [];

          for (const attachment of attachments) {
            try {
              const ext = getFileExtension(attachment.file);
              const path = `conversations/${conversationKey}/${data.id}/${crypto.randomUUID()}.${ext}`;
              const dimensions = await getImageDimensions(attachment.file);
              const uploadResult = await supabase.storage
                .from('message_attachments')
                .upload(path, attachment.file, { contentType: attachment.file.type });

              if (uploadResult.error) {
                failedAttachments.push(attachment.file.name);
                continue;
              }

              const { data: attachmentRow, error: attachmentError } = await supabase
                .from('message_attachments')
                .insert({
                  message_id: data.id,
                  conversation_id: conversationKey,
                  owner_id: user.id,
                  path,
                  mime_type: attachment.file.type,
                  size: attachment.file.size,
                  width: dimensions.width,
                  height: dimensions.height,
                })
                .select('*')
                .single();

              if (attachmentError || !attachmentRow) {
                failedAttachments.push(attachment.file.name);
                continue;
              }

              const { data: signedUrl } = await supabase.storage
                .from('message_attachments')
                .createSignedUrl(path, 60 * 60);

              if (signedUrl?.signedUrl) {
                uploadedAttachments.push({
                  ...attachmentRow,
                  url: signedUrl.signedUrl,
                });
              }
            } catch (uploadError) {
              failedAttachments.push(attachment.file.name);
            }
          }

          setAttachmentsByMessage((prev) => {
            const next = { ...prev };
            delete next[optimisticId];
            const existing = next[data.id] || [];
            const merged = [...existing, ...uploadedAttachments].filter(
              (item, index, list) => list.findIndex((entry) => entry.id === item.id) === index
            );
            if (merged.length > 0) {
              next[data.id] = merged;
            }
            return next;
          });

          setPendingUploads((prev) => {
            const next = { ...prev };
            delete next[optimisticId];
            return next;
          });

          attachments.forEach((attachment) => URL.revokeObjectURL(attachment.previewUrl));

          setMessages((prev) =>
            prev.map((msg) => (msg.id === data.id ? { ...msg, status: undefined } : msg))
          );

          if (failedAttachments.length > 0) {
            toast({
              title: 'Upload failed',
              description: `Failed to upload ${failedAttachments.length} photo(s).`,
              variant: 'destructive',
            });
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to send message.';
        setMessages((prev) =>
          prev.map((msg) => (msg.id === optimisticId ? { ...msg, status: 'error' } : msg))
        );
        toast({
          title: 'Error',
          description: message,
          variant: 'destructive',
        });
      } finally {
        setSending(false);
      }
    },
    [
      user,
      otherUserId,
      searchParams,
      selectedConversation?.ad_id,
      getOrCreateConversation,
      setMessages,
      sortMessages,
      toast,
      getFileExtension,
      getImageDimensions,
      setAttachmentsByMessage,
    ]
  );

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otherUserId) return;

    const trimmed = newMessage.trim();
    if (!trimmed && pendingAttachments.length === 0) return;
    setNewMessage('');
    const attachmentsToSend = pendingAttachments;
    setPendingAttachments([]);
    await sendMessageOptimistic(trimmed, attachmentsToSend);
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
      <div className="h-[100dvh] flex flex-col">
        <div className="landa-container py-6 flex flex-col flex-1 min-h-0">
          <div className="flex items-center gap-4 mb-6">
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold">Messages</h1>
          </div>

          {/* Fixed-height chat shell with internal scrolling */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0 min-w-0">
            {/* Conversations List */}
            <div className="landa-card p-4 lg:col-span-1 flex flex-col min-w-0">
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
                                {conv.other_user?.full_name || 'User'}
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
            <div className="landa-card p-4 lg:col-span-2 flex flex-col min-w-0">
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
                  <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
                    <ScrollArea className="h-full pr-4">
                      {msgsLoading ? (
                        <div className="text-center text-muted-foreground py-8">Loading messages...</div>
                      ) : messages.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8 px-4">
                          <p className="font-medium text-foreground mb-1">Start the conversation</p>
                          <p className="text-sm">Introduce yourself and mention what you're looking for. Be friendly!</p>
                        </div>
                      ) : (
                        <div className="space-y-4 min-w-0">
                          {messages.map((msg) => {
                            const isOwn = msg.sender_id === user.id;
                            const isError = msg.status === 'error';
                            const attachments = attachmentsByMessage[msg.id] || [];
                            const gridClass = attachments.length > 1 ? 'grid-cols-2' : 'grid-cols-1';
                            const singleImage = attachments.length === 1;
                            return (
                              <div
                                key={msg.id}
                                className={`flex min-w-0 ${isOwn ? 'justify-end' : 'justify-start'}`}
                              >
                                <div
                                  className={`max-w-[260px] sm:max-w-[340px] md:max-w-[420px] overflow-hidden rounded-xl px-4 py-2 ${
                                    isOwn
                                      ? 'bg-primary text-primary-foreground rounded-br-md'
                                      : 'bg-muted rounded-bl-md'
                                  }`}
                                >
                                  {attachments.length > 0 && (
                                    <div className={`grid ${gridClass} gap-2 mb-2 w-full`}>
                                      {attachments.map((attachment) => (
                                        <a
                                          key={attachment.id}
                                          href={attachment.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className={`block overflow-hidden rounded-lg ${singleImage ? 'aspect-video' : 'aspect-square'}`}
                                        >
                                          <img
                                            src={attachment.url}
                                            alt="Attachment"
                                            className="block w-full h-full object-cover"
                                          />
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                  {msg.content && <p className="break-words">{msg.content}</p>}
                                  <p className={`text-xs mt-1 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                    {msg.status === 'sending'
                                      ? 'Sending...'
                                      : msg.status === 'error'
                                      ? 'Failed to send'
                                      : formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                                  </p>
                                  {isError && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="mt-2 px-0 text-primary-foreground/80 hover:text-primary-foreground"
                                      onClick={() =>
                                        void sendMessageOptimistic(
                                          msg.content,
                                          pendingUploads[msg.id] || [],
                                          msg.id
                                        )
                                      }
                                    >
                                      Retry
                                    </Button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          <div ref={messagesEndRef} />
                        </div>
                      )}
                    </ScrollArea>
                  </div>

                  {/* Input */}
                  <div className="sticky bottom-0 bg-card pt-4 border-t border-border mt-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
                    {pendingAttachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pb-3">
                        {pendingAttachments.map((attachment) => (
                          <div key={attachment.id} className="relative">
                            <img
                              src={attachment.previewUrl}
                              alt="Preview"
                              className="h-16 w-16 rounded-md object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removePendingAttachment(attachment.id)}
                              className="absolute -top-2 -right-2 bg-background text-foreground border border-border rounded-full p-1 shadow-sm"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={handleAttachFiles}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={sending || pendingAttachments.length >= maxAttachmentCount}
                      >
                        <ImagePlus className="w-4 h-4" />
                      </Button>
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
                        disabled={sending || (!newMessage.trim() && pendingAttachments.length === 0)}
                        className="landa-btn-primary"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
