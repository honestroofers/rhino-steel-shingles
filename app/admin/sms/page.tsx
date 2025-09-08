'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Search, Phone, User, Clock, Check, CheckCheck, Archive, RefreshCw, MessageCircle, X, Inbox, MoreVertical, Image, Paperclip, Trash2 } from 'lucide-react';

interface Quote {
  id: string;
  customer_name: string;
  address: string;
}

interface Conversation {
  id: string;
  phone_number: string;
  customer_name: string | null;
  quote_id: string | null;
  last_message_at: string | null;
  unread_count: number;
  status: string;
  created_at: string;
  updated_at: string;
  quotes?: Quote;
}

interface Message {
  id: string;
  conversation_id: string;
  direction: 'inbound' | 'outbound';
  from_phone: string;
  to_phone: string;
  message_body: string;
  status: string;
  twilio_sid: string;
  error_message: string | null;
  read_at: string | null;
  created_at: string;
  media_urls?: string[];
  media_types?: string[];
  media_count?: number;
}

const SMSMessageCenter = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newPhoneNumber, setNewPhoneNumber] = useState('');
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null);
  const [attachedImages, setAttachedImages] = useState<{ url: string; file?: File; preview: string }[]>([]);
  const [uploading, setUploading] = useState(false);

  // Fetch conversations based on active tab
  const fetchConversations = async () => {
    try {
      const response = await fetch(`/api/sms/conversations?status=${activeTab === 'active' ? 'active' : 'archived'}`);
      if (!response.ok) throw new Error('Failed to fetch conversations');
      const data = await response.json();
      setConversations(data || []);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setError('Failed to load conversations');
    }
  };

  // Archive or unarchive conversation
  const toggleArchiveStatus = async (conversationId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'active' ? 'archived' : 'active';
      const response = await fetch('/api/sms/conversations/archive', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          status: newStatus
        }),
      });

      if (!response.ok) throw new Error('Failed to update conversation');
      
      await fetchConversations();
      
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null);
        setMessages([]);
      }
      
      setShowActionMenu(null);
    } catch (error) {
      console.error('Error updating conversation:', error);
      setError('Failed to update conversation');
    }
  };

  // Fetch messages for selected conversation
  const fetchMessages = async (conversationId: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/sms/messages?conversationId=${conversationId}`);
      if (!response.ok) throw new Error('Failed to fetch messages');
      const data = await response.json();
      setMessages(data || []);
      scrollToBottom();
    } catch (error) {
      console.error('Error fetching messages:', error);
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  // Handle image upload
  const handleImageUpload = async (files: FileList) => {
    setUploading(true);
    const newImages: { url: string; file?: File; preview: string }[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;

      // Create preview
      const preview = URL.createObjectURL(file);
      
      // Upload to storage
      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await fetch('/api/sms/upload', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();
        
        if (data.success) {
          newImages.push({ url: data.url, file, preview });
        }
      } catch (error) {
        console.error('Error uploading image:', error);
        setError('Failed to upload image');
      }
    }

    setAttachedImages([...attachedImages, ...newImages]);
    setUploading(false);
  };

  // Remove attached image
  const removeAttachedImage = (index: number) => {
    const newImages = [...attachedImages];
    URL.revokeObjectURL(newImages[index].preview);
    newImages.splice(index, 1);
    setAttachedImages(newImages);
  };

  // Send SMS/MMS
  const sendMessage = async () => {
    if (!newMessage.trim() && attachedImages.length === 0) return;
    if (showNewConversation && !newPhoneNumber.trim()) {
      setError('Please enter a phone number');
      return;
    }

    setSending(true);
    setError(null);
    
    try {
      const mediaUrls = attachedImages.map(img => img.url);
      
      const response = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selectedConversation?.phone_number || newPhoneNumber,
          message: newMessage,
          conversationId: selectedConversation?.id,
          customerName: selectedConversation?.customer_name,
          quoteId: selectedConversation?.quote_id,
          mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send message');
      }
      
      if (data.success) {
        setNewMessage('');
        setAttachedImages([]);
        
        // Add message to UI immediately
        const newMsg: Message = {
          ...data.message,
          direction: 'outbound',
          status: data.message.status || 'sent'
        };
        setMessages(prev => [...prev, newMsg]);
        
        // Refresh conversations if new
        if (!selectedConversation || showNewConversation) {
          await fetchConversations();
          setTimeout(() => {
            const newConv = conversations.find(c => c.id === data.conversationId);
            if (newConv) {
              setSelectedConversation(newConv);
              setShowNewConversation(false);
              setNewPhoneNumber('');
            }
          }, 500);
        }
        
        scrollToBottom();
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      setError(error.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Start new conversation
  const startNewConversation = () => {
    setSelectedConversation(null);
    setMessages([]);
    setShowNewConversation(true);
    setNewPhoneNumber('');
    setError(null);
    setAttachedImages([]);
  };

  // Format phone number for display
  const formatPhoneNumber = (phone: string) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 11 && cleaned.startsWith('1')) {
      return `+${cleaned.slice(0, 1)} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
    } else if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
  };

  // Format timestamp
  const formatTime = (timestamp: string) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    } else if (diffInHours < 168) {
      return date.toLocaleDateString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      conv.phone_number.includes(searchTerm) ||
      conv.customer_name?.toLowerCase().includes(searchLower) ||
      conv.quotes?.address?.toLowerCase().includes(searchLower)
    );
  });

  // Initial load
  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 30000);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Load messages when conversation selected
  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
      const interval = setInterval(() => {
        fetchMessages(selectedConversation.id);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [selectedConversation?.id]);

  // Close action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setShowActionMenu(null);
    if (showActionMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showActionMenu]);

  return (
    <div className="flex h-full bg-gray-50">
      {/* Conversations Sidebar */}
      <div className="w-96 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-blue-600" />
              <h2 className="text-xl font-bold text-gray-900">Messages</h2>
            </div>
            <button
              onClick={startNewConversation}
              className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
            >
              New Message
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-gray-100 rounded-lg mb-3">
            <button
              onClick={() => setActiveTab('active')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'active'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Inbox className="w-4 h-4" />
              Active
              {activeTab === 'active' && conversations.filter(c => c.unread_count > 0).length > 0 && (
                <span className="px-1.5 py-0.5 bg-blue-600 text-white text-xs rounded-full">
                  {conversations.reduce((sum, c) => sum + c.unread_count, 0)}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('archived')}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'archived'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Archive className="w-4 h-4" />
              Archived
            </button>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500 text-sm">
              {searchTerm ? 'No conversations found' : `No ${activeTab} conversations`}
            </div>
          ) : (
            filteredConversations.map((conv) => (
              <div
                key={conv.id}
                className={`relative border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                  selectedConversation?.id === conv.id ? 'bg-blue-50 hover:bg-blue-50' : ''
                }`}
              >
                <div
                  onClick={() => {
                    setSelectedConversation(conv);
                    setShowNewConversation(false);
                    setError(null);
                    setAttachedImages([]);
                  }}
                  className="p-4 cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Phone className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="font-medium text-sm text-gray-900 truncate">
                          {formatPhoneNumber(conv.phone_number)}
                        </span>
                        {conv.unread_count > 0 && (
                          <span className="px-1.5 py-0.5 bg-blue-600 text-white text-xs rounded-full flex-shrink-0">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                      {conv.customer_name && (
                        <p className="text-sm text-gray-600 truncate">{conv.customer_name}</p>
                      )}
                      {conv.quotes?.address && (
                        <p className="text-xs text-gray-500 truncate">{conv.quotes.address}</p>
                      )}
                    </div>
                    <div className="flex items-start gap-2">
                      {conv.last_message_at && (
                        <span className="text-xs text-gray-400 flex-shrink-0">
                          {formatTime(conv.last_message_at)}
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowActionMenu(showActionMenu === conv.id ? null : conv.id);
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                      >
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Action Menu Dropdown */}
                {showActionMenu === conv.id && (
                  <div className="absolute right-2 top-12 z-10 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[120px]">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleArchiveStatus(conv.id, conv.status);
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                    >
                      <Archive className="w-4 h-4" />
                      {conv.status === 'active' ? 'Archive' : 'Unarchive'}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Message Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedConversation || showNewConversation ? (
          <>
            {/* Message Header */}
            <div className="px-6 py-4 bg-white border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {showNewConversation ? (
                    <>
                      <MessageCircle className="w-5 h-5 text-gray-400 flex-shrink-0" />
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-gray-900">New Conversation</span>
                        <input
                          type="tel"
                          placeholder="Enter phone number (e.g., 555-123-4567)"
                          value={newPhoneNumber}
                          onChange={(e) => setNewPhoneNumber(e.target.value)}
                          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <Phone className="w-5 h-5 text-gray-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {formatPhoneNumber(selectedConversation.phone_number)}
                        </h3>
                        {selectedConversation.customer_name && (
                          <p className="text-sm text-gray-600 truncate">{selectedConversation.customer_name}</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {selectedConversation && (
                    <button
                      onClick={() => toggleArchiveStatus(selectedConversation.id, selectedConversation.status)}
                      className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      title={selectedConversation.status === 'active' ? 'Archive' : 'Unarchive'}
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={fetchConversations}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Refresh"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mx-6 mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between">
                <span className="text-sm text-red-600">{error}</span>
                <button
                  onClick={() => setError(null)}
                  className="text-red-400 hover:text-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-gray-500">Loading messages...</div>
                </div>
              ) : messages.length > 0 ? (
                <div className="space-y-4 max-w-3xl mx-auto">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-sm ${
                          msg.direction === 'outbound'
                            ? 'bg-blue-600 text-white rounded-2xl rounded-br-sm'
                            : 'bg-white text-gray-800 border border-gray-200 rounded-2xl rounded-bl-sm'
                        }`}
                      >
                        {/* Images */}
                        {msg.media_urls && msg.media_urls.length > 0 && (
                          console.log('DEBUG - Message data:', { 
                            direction: msg.direction, 
                            directionType: typeof msg.direction,
                            urls: msg.media_urls,
                            firstUrl: msg.media_urls[0],
                            hasTwilioUrl: msg.media_urls[0]?.includes('twilio.com')
                          }),
                          <div className={`${msg.message_body ? 'p-2' : 'p-2'}`}>
                            <div className={`grid ${msg.media_urls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                              {msg.media_urls.map((url, idx) => {
                                // DEBUG: Log each image processing
                                console.log(`Processing image ${idx}:`, {
                                  originalUrl: url,
                                  direction: msg.direction,
                                  isTwilioUrl: url.includes('api.twilio.com')
                                });
                                
                                // Use proxy for ALL Twilio images (simpler check)
                                const imageSrc = url.includes('api.twilio.com')
                                  ? `/api/sms/media?url=${encodeURIComponent(url)}`
                                  : url;
                                
                                console.log(`Image ${idx} will use:`, imageSrc);
                                
                                return (
                                  <a
                                    key={idx}
                                    href={imageSrc}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block"
                                  >
                                    <img
                                      src={imageSrc}
                                      alt={`Media ${idx + 1}`}
                                      className="w-full h-auto rounded-lg object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                      style={{ maxHeight: '200px' }}
                                      onError={(e) => {
                                        console.error('Image failed to load:', url);
                                        console.error('Was trying to use:', imageSrc);
                                        e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2VlZSIvPjx0ZXh0IHRleHQtYW5jaG9yPSJtaWRkbGUiIHg9IjEwMCIgeT0iMTAwIiBzdHlsZT0iZmlsbDojYWFhO2ZvbnQtd2VpZ2h0OmJvbGQ7Zm9udC1zaXplOjEzcHg7Zm9udC1fYW1pbHk6QXJpYWwsSGVsdmV0aWNhLHNhbnMtc2VyaWY7ZG9taW5hbnQtYmFzZWxpbmU6Y2VudHJhbCI+SW1hZ2UgTm90IEF2YWlsYWJsZTwvdGV4dD48L3N2Zz4=';
                                      }}
                                    />
                                  </a>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        
                        {/* Text message */}
                        {msg.message_body && !msg.message_body.startsWith('[') && (
                          <div className="px-4 py-2.5">
                            <p className="whitespace-pre-wrap break-words text-sm">{msg.message_body}</p>
                          </div>
                        )}
                        
                        {/* Timestamp and status */}
                        <div className={`px-4 pb-2 ${!msg.message_body || msg.message_body.startsWith('[') ? 'pt-0' : ''}`}>
                          <div className={`flex items-center gap-2 text-xs ${
                            msg.direction === 'outbound' ? 'text-blue-100' : 'text-gray-400'
                          }`}>
                            <span>{formatTime(msg.created_at)}</span>
                            {msg.direction === 'outbound' && (
                              <>
                                {msg.status === 'delivered' ? (
                                  <CheckCheck className="w-3.5 h-3.5" />
                                ) : msg.status === 'sent' ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : msg.status === 'failed' ? (
                                  <X className="w-3.5 h-3.5" />
                                ) : null}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <MessageCircle className="w-12 h-12 text-gray-300 mb-3" />
                  <p className="text-sm">
                    {showNewConversation ? 'Start a new conversation' : 'No messages yet'}
                  </p>
                </div>
              )}
            </div>

            {/* Attached Images Preview */}
            {attachedImages.length > 0 && (
              <div className="px-4 py-2 bg-gray-100 border-t border-gray-200">
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-gray-600">Attached:</span>
                  <div className="flex gap-2 flex-1 overflow-x-auto">
                    {attachedImages.map((img, idx) => (
                      <div key={idx} className="relative group flex-shrink-0">
                        <img
                          src={img.preview}
                          alt={`Attachment ${idx + 1}`}
                          className="w-16 h-16 object-cover rounded-lg border border-gray-300"
                        />
                        <button
                          onClick={() => removeAttachedImage(idx)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Message Input */}
            <div className="p-4 bg-white border-t border-gray-200 flex-shrink-0">
              <div className="flex gap-3 max-w-3xl mx-auto">
                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) {
                      handleImageUpload(e.target.files);
                    }
                  }}
                />
                
                {/* Attachment button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  title="Attach image"
                >
                  {uploading ? (
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  ) : (
                    <Paperclip className="w-5 h-5" />
                  )}
                </button>

                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={2}
                  disabled={sending || (showNewConversation && !newPhoneNumber)}
                />
                <button
                  onClick={sendMessage}
                  disabled={sending || (!newMessage.trim() && attachedImages.length === 0) || (showNewConversation && !newPhoneNumber)}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
                >
                  {sending ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span className="text-sm">Send</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 bg-gray-50">
            <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
            <p className="text-lg font-medium text-gray-700">Select a conversation</p>
            <p className="text-sm text-gray-500 mt-1">Choose a conversation from the list or start a new one</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SMSMessageCenter;