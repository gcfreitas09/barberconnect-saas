import React, { useState, useEffect, useRef } from 'react';
import { User, Message, ChatContact } from '../types';
import { api } from '../services/mockService';
import { Icons } from '../constants';

interface ShopChatProps {
  user: User;
}

export const ShopChat: React.FC<ShopChatProps> = ({ user }) => {
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadContacts();
    const interval = setInterval(loadContacts, 10000); 
    return () => clearInterval(interval);
  }, [user.id]);

  useEffect(() => {
    if (activeContactId) {
        loadMessages(activeContactId);
        const interval = setInterval(() => loadMessages(activeContactId), 3000);
        return () => clearInterval(interval);
    }
  }, [activeContactId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadContacts = async () => {
      const data = await api.getChatContacts(user.id);
      setContacts(data);
      setLoadingContacts(false);
  };

  const loadMessages = async (contactId: string) => {
      const data = await api.getMessages(user.id, contactId);
      setMessages(data);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!newMessage.trim() || !activeContactId) return;

      const tempContent = newMessage;
      setNewMessage(''); 

      const msg = await api.sendMessage(user.id, activeContactId, tempContent);
      if (msg) {
          setMessages(prev => [...prev, msg]);
          loadContacts();
      }
  };

  const activeContact = contacts.find(c => c.user.id === activeContactId);

  const formatTime = (isoString: string) => {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-[calc(100vh-140px)] max-h-[850px] flex rounded-lg overflow-hidden shadow-2xl animate-fade-in border border-zinc-800">
        
        {/* ESQUERDA - LISTA DE CONTATOS (Estilo WhatsApp: #111b21) */}
        <div className={`w-full md:w-[400px] bg-[#111b21] border-r border-[#222d34] flex flex-col ${activeContactId ? 'hidden md:flex' : 'flex'}`}>
            
            {/* Header Sidebar */}
            <div className="bg-[#202c33] px-4 h-[59px] flex justify-between items-center flex-shrink-0">
                <div className="w-10 h-10 rounded-full bg-zinc-600 flex items-center justify-center text-zinc-300 overflow-hidden cursor-pointer">
                    <Icons.User className="w-6 h-6" />
                </div>
                <div className="flex gap-6 text-[#aebac1]">
                    <button title="Comunidades"><Icons.Users className="w-6 h-6" /></button>
                    <button title="Status"><div className="w-5 h-5 rounded-full border-2 border-[#aebac1] border-dashed"></div></button>
                    <button title="Nova Conversa"><Icons.MessageCircle className="w-6 h-6" /></button>
                    <button title="Mais opções"><Icons.MoreVertical className="w-6 h-6" /></button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="p-2 bg-[#111b21] border-b border-[#222d34]">
                <div className="bg-[#202c33] rounded-lg flex items-center px-3 h-[35px]">
                    <button className={`p-1 mr-4 text-[#aebac1] transition-transform`}>
                        <Icons.Search className="w-4 h-4" />
                    </button>
                    <input 
                        type="text" 
                        placeholder="Pesquisar ou começar uma nova conversa" 
                        className="bg-transparent border-none outline-none text-[#d1d7db] text-sm w-full placeholder-[#8696a0]"
                    />
                </div>
            </div>

            {/* Contact List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {loadingContacts ? (
                    <div className="text-center py-10 text-[#8696a0] text-sm">Carregando conversas...</div>
                ) : contacts.length === 0 ? (
                    <div className="text-center py-10 text-[#8696a0] text-sm px-4">
                        Nenhuma conversa. Agende um serviço para iniciar.
                    </div>
                ) : (
                    contacts.map(contact => (
                        <div 
                            key={contact.user.id}
                            onClick={() => setActiveContactId(contact.user.id)}
                            className={`flex items-center gap-3 px-3 py-3 cursor-pointer hover:bg-[#202c33] transition relative group ${activeContactId === contact.user.id ? 'bg-[#2a3942]' : ''}`}
                        >
                            <div className="w-12 h-12 rounded-full bg-zinc-700 flex-shrink-0 flex items-center justify-center text-zinc-400 overflow-hidden">
                                <Icons.User className="w-8 h-8" />
                            </div>
                            <div className="flex-1 min-w-0 pr-2 border-b border-[#222d34] pb-3 group-hover:border-transparent">
                                <div className="flex justify-between items-baseline mb-0.5">
                                    <h4 className="text-[#e9edef] text-[17px] font-normal truncate">{contact.user.name}</h4>
                                    {contact.lastMessage && (
                                        <span className="text-xs text-[#8696a0] flex-shrink-0 ml-2 font-normal">
                                            {formatTime(contact.lastMessage.createdAt)}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center">
                                    {contact.lastMessage?.senderId === user.id && (
                                        <Icons.CheckDouble className="w-4 h-4 text-[#53bdeb] mr-1" />
                                    )}
                                    <p className="text-sm text-[#8696a0] truncate flex-1">
                                        {contact.lastMessage ? contact.lastMessage.content : 'Clique para iniciar a conversa'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>

        {/* DIREITA - ÁREA DE CHAT (Estilo WhatsApp) */}
        <div className={`flex-1 flex flex-col bg-[#0b141a] relative ${!activeContactId ? 'hidden md:flex' : 'flex'}`}>
            
            {/* Background Pattern */}
            <div 
                className="absolute inset-0 opacity-[0.06] pointer-events-none z-0"
                style={{backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundSize: '400px'}}
            ></div>

            {activeContactId ? (
                <>
                    {/* Header Chat */}
                    <div className="bg-[#202c33] px-4 h-[59px] flex items-center justify-between z-10 shadow-sm flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setActiveContactId(null)} className="md:hidden text-[#aebac1] mr-1">
                                <Icons.ChevronRight className="w-6 h-6 rotate-180" />
                            </button>
                            <div className="w-10 h-10 rounded-full bg-zinc-600 flex items-center justify-center text-zinc-300 cursor-pointer">
                                <Icons.User className="w-6 h-6" />
                            </div>
                            <div className="flex flex-col justify-center cursor-pointer">
                                <h4 className="text-[#e9edef] font-normal leading-tight">{activeContact?.user.name}</h4>
                                <p className="text-xs text-[#8696a0] mt-0.5">visto por último hoje às 10:30</p>
                            </div>
                        </div>
                        <div className="flex gap-5 text-[#aebac1]">
                            <button><Icons.Search className="w-5 h-5" /></button>
                            <button><Icons.MoreVertical className="w-5 h-5" /></button>
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 sm:p-9 space-y-2 z-10 custom-scrollbar">
                        {messages.map((msg, idx) => {
                            const isMe = msg.senderId === user.id;
                            // Checa se a msg anterior é do mesmo sender para ajustar bordas (efeito agrupado)
                            const isFirstInGroup = idx === 0 || messages[idx-1].senderId !== msg.senderId;

                            return (
                                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} mb-1`}>
                                    <div className={`max-w-[85%] sm:max-w-[65%] p-1.5 px-2.5 rounded-lg text-[14.2px] relative shadow-sm flex flex-col ${
                                        isMe 
                                        ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-none' 
                                        : 'bg-[#202c33] text-[#e9edef] rounded-tl-none'
                                    } ${!isFirstInGroup ? (isMe ? 'rounded-tr-lg mt-0.5' : 'rounded-tl-lg mt-0.5') : 'mt-2'}`}>
                                        
                                        {/* Triângulo (Tail) na primeira mensagem do grupo */}
                                        {isFirstInGroup && (
                                            <span className={`absolute top-0 w-3 h-3 ${isMe ? '-right-2' : '-left-2'}`}>
                                                <svg viewBox="0 0 8 13" height="13" width="8" className="block fill-current" style={{color: isMe ? '#005c4b' : '#202c33', transform: isMe ? 'scaleX(1)' : 'scaleX(-1)'}}>
                                                    <path opacity="0.13" d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"></path>
                                                    <path d="M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z"></path>
                                                </svg>
                                            </span>
                                        )}

                                        <div className="flex flex-wrap items-end gap-2 pl-1">
                                            <span className="leading-relaxed break-words">{msg.content}</span>
                                            <div className="flex items-center gap-1 ml-auto h-4 self-end">
                                                <span className={`text-[11px] ${isMe ? 'text-[#8696a0] text-opacity-80' : 'text-[#8696a0]'}`}>
                                                    {formatTime(msg.createdAt)}
                                                </span>
                                                {isMe && <Icons.CheckDouble className="w-3.5 h-3.5 text-[#53bdeb]" />}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="bg-[#202c33] px-4 py-2 z-20 flex items-center gap-2 flex-shrink-0">
                         <div className="flex gap-3 text-[#8696a0]">
                             <button><Icons.Smile className="w-6 h-6" /></button>
                             <button><Icons.Paperclip className="w-6 h-6" /></button>
                         </div>
                         
                         <form onSubmit={handleSendMessage} className="flex-1 flex items-center gap-2 mx-2">
                            <div className="flex-1 bg-[#2a3942] rounded-lg flex items-center px-4 py-2.5">
                                <input 
                                    type="text" 
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Mensagem" 
                                    className="w-full bg-transparent border-none outline-none text-[#d1d7db] placeholder-[#8696a0] text-[15px]"
                                />
                            </div>
                         </form>

                         {newMessage.trim() ? (
                            <button 
                                onClick={handleSendMessage}
                                className="p-2.5 text-[#8696a0] hover:text-white transition"
                            >
                                <Icons.Send className="w-6 h-6" />
                            </button>
                         ) : (
                            <button className="p-2.5 text-[#8696a0]">
                                <Icons.Mic className="w-6 h-6" />
                            </button>
                         )}
                    </div>
                </>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-b-[6px] border-[#00a884] z-10">
                    <div className="mb-8 opacity-90">
                         <div className="w-[300px] h-[200px] bg-no-repeat bg-contain mx-auto opacity-40" style={{backgroundImage: "url('https://static.whatsapp.net/rsrc.php/v3/yO/r/FsWUqRoOsXY.png')"}}></div>
                    </div>
                    <h2 className="text-3xl font-light text-[#e9edef] mb-4">BarberConnect Web</h2>
                    <p className="text-[#8696a0] max-w-md text-sm leading-relaxed">
                        Envie e receba mensagens sem precisar manter seu celular conectado.<br/>
                        Use o BarberConnect em até 4 aparelhos e 1 celular ao mesmo tempo.
                    </p>
                    <div className="mt-8 flex items-center gap-2 text-[#667781] text-xs">
                         <Icons.CheckDouble className="w-3 h-3" /> Protegido com criptografia de ponta a ponta
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};