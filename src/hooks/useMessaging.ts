import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Message, Conversation, PublicProfile, MessageAttachment } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

/**
 * Hook for managing conversations list
 * Fetches all conversations for the current user with last message and unread count
 */
export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchConversations = useCallback(async () => {
    if (!user) {
      setConversations([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          ad:ads(id, title)
        `)
        .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
        .order('last_message_at', { ascending: false });

      if (error) throw error;

      if (data) {
        let profileNotified = false;
        // Fetch other user profiles and unread counts for each conversation
        const conversationsWithDetails = await Promise.all(
          data.map(async (conv) => {
            const otherUserId = conv.participant_1 === user.id 
              ? conv.participant_2 
              : conv.participant_1;

            // Get other user profile
            const { data: profileData, error: profileError } = await supabase
              .from('profiles_public')
              .select('id, full_name, bio, avatar_url, created_at')
              .eq('id', otherUserId)
              .maybeSingle();
            if (profileError) {
              console.warn('Public profile unavailable:', profileError);
              if (!profileNotified) {
                toast({
                  title: 'Profile data unavailable',
                  description: 'Public profile info is not accessible yet. Showing limited details.',
                  variant: 'destructive',
                });
                profileNotified = true;
              }
            }
            const fallbackProfile = {
              id: otherUserId,
              full_name: 'User',
              bio: null,
              avatar_url: null,
              created_at: new Date(0).toISOString(),
            };

            // Get unread count
            const { count } = await supabase
              .from('messages')
              .select('*', { count: 'exact', head: true })
              .eq('receiver_id', user.id)
              .eq('is_read', false)
              .or(`sender_id.eq.${otherUserId}`);

            // Get last message
            const { data: lastMessageData } = await supabase
              .from('messages')
              .select('*')
              .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            return {
              ...conv,
              other_user: (profileData || fallbackProfile) as PublicProfile,
              unread_count: count || 0,
              last_message: lastMessageData as Message | undefined,
            } as Conversation;
          })
        );

        setConversations(conversationsWithDetails);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast({
        title: 'Error',
        description: 'Failed to load conversations.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Subscribe to new messages to update conversations list
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('conversations-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchConversations]);

  return { conversations, loading, refetch: fetchConversations };
}

/**
 * Hook for managing a single conversation's messages
 * Includes real-time updates
 */
export function useMessages(conversationId: string | undefined, otherUserId: string | undefined) {
  const [messages, setMessages] = useState<MessageWithStatus[]>([]);
  const [attachmentsByMessage, setAttachmentsByMessage] = useState<Record<string, MessageAttachmentWithUrl[]>>({});
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchMessages = useCallback(async () => {
    if (!user || !otherUserId) {
      setMessages([]);
      setAttachmentsByMessage({});
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages((data || []) as MessageWithStatus[]);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        title: 'Error',
        description: 'Failed to load messages.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, otherUserId, toast]);

  const createSignedUrl = useCallback(async (path: string) => {
    const { data, error } = await supabase
      .storage
      .from('message_attachments')
      .createSignedUrl(path, 60 * 60);
    if (error) {
      throw error;
    }
    return data?.signedUrl || '';
  }, []);

  const fetchAttachments = useCallback(async () => {
    if (!user || !conversationId) {
      setAttachmentsByMessage({});
      return;
    }

    try {
      const { data, error } = await supabase
        .from('message_attachments')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const attachments = await Promise.all(
        (data || []).map(async (attachment) => {
          try {
            const url = await createSignedUrl(attachment.path);
            return { ...attachment, url } as MessageAttachmentWithUrl;
          } catch (err) {
            console.warn('Failed to sign attachment', err);
            return null;
          }
        })
      );

      const grouped: Record<string, MessageAttachmentWithUrl[]> = {};
      attachments.filter(Boolean).forEach((attachment) => {
        const item = attachment as MessageAttachmentWithUrl;
        if (!item.url) return;
        const key = item.message_id;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(item);
      });
      setAttachmentsByMessage(grouped);
    } catch (error) {
      console.error('Error fetching attachments:', error);
      toast({
        title: 'Error',
        description: 'Failed to load attachments.',
        variant: 'destructive',
      });
    }
  }, [user, conversationId, toast, createSignedUrl]);

  // Mark messages as read when viewing conversation
  const markAsRead = useCallback(async () => {
    if (!user || !otherUserId) return;

    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('receiver_id', user.id)
      .eq('sender_id', otherUserId)
      .eq('is_read', false);
  }, [user, otherUserId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    fetchAttachments();
  }, [fetchAttachments]);

  // Mark as read when messages load
  useEffect(() => {
    if (messages.length > 0) {
      markAsRead();
    }
  }, [messages.length, markAsRead]);

  // Subscribe to new messages
  useEffect(() => {
    if (!user || !otherUserId) return;

    const channel = supabase
      .channel(`messages-${conversationId || otherUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const newMessage = payload.new as Message;
          // Only add if it's part of this conversation
          if (
            (newMessage.sender_id === user.id && newMessage.receiver_id === otherUserId) ||
            (newMessage.sender_id === otherUserId && newMessage.receiver_id === user.id)
          ) {
            setMessages((prev) => {
              if (prev.some((msg) => msg.id === newMessage.id)) {
                return prev;
              }

              const tempIndex = prev.findIndex(
                (msg) =>
                  msg.status &&
                  msg.sender_id === newMessage.sender_id &&
                  msg.receiver_id === newMessage.receiver_id &&
                  msg.content === newMessage.content &&
                  msg.ad_id === newMessage.ad_id
              );

              const next = [...prev];
              if (tempIndex >= 0) {
                next[tempIndex] = newMessage;
              } else {
                next.push(newMessage);
              }

              return next.sort(
                (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
              );
            });
            markAsRead();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, otherUserId, conversationId, markAsRead]);

  useEffect(() => {
    if (!user || !conversationId) return;

    const channel = supabase
      .channel(`message-attachments-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'message_attachments',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const attachment = payload.new as MessageAttachment;
          void (async () => {
            try {
              const url = await createSignedUrl(attachment.path);
              setAttachmentsByMessage((prev) => {
                const existing = prev[attachment.message_id] || [];
                if (existing.some((item) => item.id === attachment.id)) {
                  return prev;
                }
                return {
                  ...prev,
                  [attachment.message_id]: [...existing, { ...attachment, url }],
                };
              });
            } catch (error) {
              console.warn('Failed to sign attachment from realtime', error);
            }
          })();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, conversationId, createSignedUrl]);

  return { messages, loading, refetch: fetchMessages, setMessages, attachmentsByMessage, setAttachmentsByMessage };
}

export type MessageWithStatus = Message & {
  status?: 'sending' | 'error';
};

export type MessageAttachmentWithUrl = {
  id: string;
  message_id: string;
  url: string;
  path?: string;
  mime_type?: string;
  size?: number;
  width?: number | null;
  height?: number | null;
  created_at?: string;
  conversation_id?: string;
  owner_id?: string;
  isLocal?: boolean;
};

/**
 * Hook for sending messages and managing conversations
 */
export function useMessageActions() {
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  /**
   * Get or create a conversation with another user
   */
  const getOrCreateConversation = async (otherUserId: string, adId?: string): Promise<string | null> => {
    if (!user) return null;

    try {
      // Check for existing conversation
      const { data: existingConv } = await supabase
        .from('conversations')
        .select('id')
        .or(`and(participant_1.eq.${user.id},participant_2.eq.${otherUserId}),and(participant_1.eq.${otherUserId},participant_2.eq.${user.id})`)
        .maybeSingle();

      if (existingConv) {
        return existingConv.id;
      }

      // Create new conversation
      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert({
          participant_1: user.id,
          participant_2: otherUserId,
          ad_id: adId || null,
        })
        .select('id')
        .single();

      if (error) throw error;
      return newConv.id;
    } catch (error) {
      console.error('Error getting/creating conversation:', error);
      return null;
    }
  };

  /**
   * Send a message to another user
   */
  const sendMessage = async (
    receiverId: string,
    content: string,
    adId?: string
  ): Promise<boolean> => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to send messages.',
        variant: 'destructive',
      });
      return false;
    }

    // Validate content
    const trimmedContent = content.trim();
    if (!trimmedContent) {
      toast({
        title: 'Error',
        description: 'Message cannot be empty.',
        variant: 'destructive',
      });
      return false;
    }

    if (trimmedContent.length > 2000) {
      toast({
        title: 'Error',
        description: 'Message is too long (max 2000 characters).',
        variant: 'destructive',
      });
      return false;
    }

    setSending(true);
    try {
      // Ensure conversation exists
      const conversationId = await getOrCreateConversation(receiverId, adId);
      if (!conversationId) {
        throw new Error('Failed to create conversation');
      }

      // Send message
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: receiverId,
          content: trimmedContent,
          ad_id: adId || null,
        });

      if (messageError) throw messageError;

      // Update conversation's last_message_at
      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversationId);

      return true;
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to send message.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSending(false);
    }
  };

  return { sendMessage, getOrCreateConversation, sending };
}

/**
 * Hook to get total unread message count
 */
export function useUnreadCount() {
  const [count, setCount] = useState(0);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setCount(0);
      return;
    }

    const fetchCount = async () => {
      const { count: unreadCount } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('is_read', false);

      setCount(unreadCount || 0);
    };

    fetchCount();

    // Subscribe to changes
    const channel = supabase
      .channel('unread-count')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => {
          fetchCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return count;
}
