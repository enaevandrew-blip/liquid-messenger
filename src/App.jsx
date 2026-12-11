import { useState, useEffect, useRef } from 'react';
import { pb } from './pb';

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

function App() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [user, setUser] = useState(pb.authStore.model);
  const [isRegistering, setIsRegistering] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved !== 'light';
  });

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  
  // 👍 Состояние для реакций
  const [reactionMenuId, setReactionMenuId] = useState(null);

  useEffect(() => {
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const theme = {
    bodyBg: isDark ? 'bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50',
    text: isDark ? 'text-white' : 'text-slate-800',
    textMuted: isDark ? 'text-white/60' : 'text-slate-500',
    textPlaceholder: isDark ? 'placeholder-white/40' : 'placeholder-slate-400',
    panelBg: isDark ? 'bg-white/5' : 'bg-white/60',
    panelBorder: isDark ? 'border-white/10' : 'border-slate-200/60',
    panelShadow: isDark ? 'shadow-2xl' : 'shadow-xl shadow-slate-200/50',
    chatBg: isDark ? 'bg-black/20' : 'bg-white/40',
    chatBorder: isDark ? 'border-white/10' : 'border-slate-200/60',
    headerGrad: isDark ? 'from-black/40 to-transparent' : 'from-white/60 to-transparent',
    msgMe: isDark ? 'bg-blue-500/30 border-blue-400/30' : 'bg-blue-500/20 border-blue-400/40',
    msgThem: isDark ? 'bg-white/10 border-white/20' : 'bg-white/70 border-slate-200',
    msgText: isDark ? 'text-white' : 'text-slate-800',
    msgTime: isDark ? 'text-white/50' : 'text-slate-400',
    inputBg: isDark ? 'bg-white/10' : 'bg-white/80',
    inputBorder: isDark ? 'border-white/20' : 'border-slate-200',
    inputText: isDark ? 'text-white' : 'text-slate-800',
    btnHover: isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200/50',
    userCard: isDark ? 'bg-blue-500/20 border-blue-400/30' : 'bg-blue-50 border-blue-200',
    titleGrad: isDark ? 'from-blue-300 to-purple-300' : 'from-blue-600 to-purple-600',
    reactionBg: isDark ? 'bg-white/10 border-white/20' : 'bg-white/80 border-slate-200',
    reactionActive: isDark ? 'bg-blue-500/30 border-blue-400/50' : 'bg-blue-100 border-blue-300',
  };

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const records = await pb.collection('messages').getList(1, 50, {
          sort: 'created',
          expand: 'author',
        });
        setMessages(records.items);
      } catch (err) {
        console.error('Ошибка загрузки сообщений:', err);
      }
    };
    
    if (user) {
      fetchMessages();
    }

    let unsubscribe = null;
    if (user) {
      unsubscribe = pb.collection('messages').subscribe('*', (e) => {
        if (e.action === 'create') {
          setMessages((prev) => [...prev, e.record]);
        } else if (e.action === 'update') {
          setMessages((prev) => prev.map(m => m.id === e.record.id ? e.record : m));
        } else if (e.action === 'delete') {
          setMessages((prev) => prev.filter(m => m.id !== e.record.id));
        }
      });
    }

    return () => {
      if (unsubscribe) {
        pb.collection('messages').unsubscribe('*');
      }
    };
  }, [user]);

  useEffect(() => {
    pb.authStore.onChange((auth) => {
      setUser(pb.authStore.model);
    });
  }, []);

  // Закрыть меню реакций при клике вне
  useEffect(() => {
    const handleClickOutside = () => setReactionMenuId(null);
    if (reactionMenuId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [reactionMenuId]);

  const handleSend = async () => {
    if (!message.trim() || !user) return;
    try {
      await pb.collection('messages').create({
        text: message,
        author: user.id,
        reactions: {},
      });
      setMessage('');
    } catch (err) {
      console.error('Ошибка отправки:', err);
      alert('Не удалось отправить сообщение');
    }
  };

  const handleDelete = async (msgId) => {
    if (!confirm('Удалить сообщение?')) return;
    try {
      await pb.collection('messages').delete(msgId);
    } catch (err) {
      console.error('Ошибка удаления:', err);
      alert('Не удалось удалить сообщение');
    }
  };

  const handleEditStart = (msg) => {
    setEditingId(msg.id);
    setEditText(msg.text);
  };

  const handleEditSave = async (msgId) => {
    if (!editText.trim()) return;
    try {
      await pb.collection('messages').update(msgId, { text: editText });
      setEditingId(null);
      setEditText('');
    } catch (err) {
      console.error('Ошибка редактирования:', err);
      alert('Не удалось редактировать сообщение');
    }
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditText('');
  };

  // 👍 Добавить/убрать реакцию
  const handleReaction = async (msgId, emoji) => {
    if (!user) return;
    
    const msg = messages.find(m => m.id === msgId);
    const reactions = msg.reactions || {};
    const users = reactions[emoji] || [];
    
    // Если пользователь уже reacted — убираем, иначе добавляем
    const newUsers = users.includes(user.id)
      ? users.filter(id => id !== user.id)
      : [...users, user.id];
    
    const newReactions = { ...reactions, [emoji]: newUsers };
    
    // Удаляем пустые реакции
    Object.keys(newReactions).forEach(key => {
      if (newReactions[key].length === 0) delete newReactions[key];
    });
    
    try {
      await pb.collection('messages').update(msgId, { reactions: newReactions });
      setReactionMenuId(null);
    } catch (err) {
      console.error('Ошибка реакции:', err);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      if (isRegistering) {
        await pb.collection('users').create({
          email, password, passwordConfirm: password, name,
        });
        await pb.collection('users').authWithPassword(email, password);
      } else {
        await pb.collection('users').authWithPassword(email, password);
      }
    } catch (err) {
      alert('Ошибка: ' + err.message);
    }
  };

  if (!user) {
    return (
      <div className={`flex items-center justify-center h-screen ${theme.bodyBg}`}>
        <div className={`w-96 p-8 rounded-3xl ${theme.panelBg} backdrop-blur-xl border ${theme.panelBorder} ${theme.panelShadow}`}>
          <h2 className={`text-2xl font-bold text-center mb-6 bg-gradient-to-r ${theme.titleGrad} bg-clip-text text-transparent`}>
            Liquid Chat
          </h2>
          <form onSubmit={handleAuth} className="space-y-4">
            {isRegistering && (
              <input type="text" placeholder="Имя" value={name} onChange={(e) => setName(e.target.value)}
                className={`w-full p-3 rounded-xl bg-white/5 border ${theme.panelBorder} ${theme.text} ${theme.textPlaceholder} outline-none focus:border-blue-400/50`} required />
            )}
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
              className={`w-full p-3 rounded-xl bg-white/5 border ${theme.panelBorder} ${theme.text} ${theme.textPlaceholder} outline-none focus:border-blue-400/50`} required />
            <input type="password" placeholder="Пароль" value={password} onChange={(e) => setPassword(e.target.value)}
              className={`w-full p-3 rounded-xl bg-white/5 border ${theme.panelBorder} ${theme.text} ${theme.textPlaceholder} outline-none focus:border-blue-400/50`} required />
            <button type="submit" className="w-full p-3 rounded-xl bg-blue-500/80 hover:bg-blue-500 text-white font-semibold transition-all shadow-lg hover:shadow-blue-500/30">
              {isRegistering ? 'Зарегистрироваться' : 'Войти'}
            </button>
          </form>
          <p className={`text-center mt-4 text-sm ${theme.textMuted} cursor-pointer hover:text-blue-400`} onClick={() => setIsRegistering(!isRegistering)}>
            {isRegistering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-full p-4 md:p-8 gap-4 max-w-7xl mx-auto ${theme.bodyBg}`}>
      
      {/* Левая панель */}
      <div className={`hidden md:flex flex-col w-80 rounded-3xl border ${theme.panelBorder} ${theme.panelBg} backdrop-blur-xl ${theme.panelShadow}`}>
        <div className={`p-6 border-b ${theme.panelBorder} flex justify-between items-center`}>
          <h1 className={`text-xl font-bold bg-gradient-to-r ${theme.titleGrad} bg-clip-text text-transparent`}>Чаты</h1>
          <button onClick={() => pb.authStore.clear()} className={`text-xs ${theme.textMuted} hover:text-blue-400`}>Выйти</button>
        </div>
        <div className="p-4">
          <div className={`flex items-center gap-3 p-3 rounded-2xl ${theme.userCard} border`}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center font-bold text-white">
              {user.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div>
              <h3 className={`font-semibold ${theme.text}`}>{user.name || 'Пользователь'}</h3>
              <p className={`text-xs ${theme.textMuted}`}>{user.email}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Правая панель: Чат */}
      <div className={`flex-1 flex flex-col rounded-3xl border ${theme.chatBorder} ${theme.chatBg} backdrop-blur-2xl ${theme.panelShadow} relative overflow-hidden`}>
        
        <div className={`absolute top-0 left-0 right-0 h-20 bg-gradient-to-b ${theme.headerGrad} z-10 flex items-center justify-between px-6`}>
          <div>
            <h2 className={`font-semibold text-lg ${theme.text}`}>Общий чат</h2>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
              <span className={`text-xs ${theme.textMuted}`}>в сети</span>
            </div>
          </div>
          
          <button onClick={() => setIsDark(!isDark)}
            className={`p-3 rounded-xl ${theme.panelBg} border ${theme.panelBorder} ${theme.btnHover} transition-all shadow-lg`}
            title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}>
            <span className="text-xl">{isDark ? '☀️' : '🌙'}</span>
          </button>
        </div>

        {/* Сообщения */}
        <div className="flex-1 overflow-y-auto p-6 pt-24 pb-24 space-y-4">
          {messages.map((msg) => {
            const isMe = msg.author === user.id;
            const authorName = msg.expand?.author?.name || 'Неизвестный';
            const isEditing = editingId === msg.id;
            const reactions = msg.reactions || {};
            
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[75%] relative group">
                  <div className={`px-5 py-3 rounded-2xl shadow-lg backdrop-blur-md transition-all border
                    ${isMe ? `${theme.msgMe} rounded-br-sm` : `${theme.msgThem} rounded-bl-sm}`}`}>
                    
                    {!isMe && <p className="text-xs text-blue-400 mb-1 font-semibold">{authorName}</p>}
                    
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea value={editText} onChange={(e) => setEditText(e.target.value)}
                          className={`w-full p-2 rounded-lg ${theme.inputBg} border ${theme.inputBorder} ${theme.inputText} outline-none resize-none`}
                          rows="3" autoFocus />
                        <div className="flex gap-2 justify-end">
                          <button onClick={handleEditCancel}
                            className={`px-3 py-1 rounded-lg ${theme.panelBg} border ${theme.panelBorder} ${theme.text} text-sm hover:opacity-70`}>
                            Отмена
                          </button>
                          <button onClick={() => handleEditSave(msg.id)}
                            className="px-3 py-1 rounded-lg bg-blue-500/80 text-white text-sm hover:bg-blue-500">
                            Сохранить
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className={`text-sm md:text-base leading-relaxed ${theme.msgText}`}>{msg.text}</p>
                        <div className="flex items-center justify-end gap-1.5 mt-1.5">
                          <span className={`text-[10px] ${theme.msgTime}`}>
                            {new Date(msg.created).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isMe && <span className="text-sm text-blue-400">✓✓</span>}
                        </div>
                        
                        {/* Кнопки управления */}
                        {isMe && (
                          <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleEditStart(msg)}
                              className={`p-1.5 rounded-lg ${theme.panelBg} border ${theme.panelBorder} ${theme.btnHover} shadow-md`}
                              title="Редактировать">✏️</button>
                            <button onClick={() => handleDelete(msg.id)}
                              className={`p-1.5 rounded-lg ${theme.panelBg} border ${theme.panelBorder} ${theme.btnHover} shadow-md`}
                              title="Удалить">🗑️</button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* 👍 Кнопка добавления реакции */}
                  <div className="absolute -bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setReactionMenuId(reactionMenuId === msg.id ? null : msg.id);
                      }}
                      className={`p-1.5 rounded-full ${theme.panelBg} border ${theme.panelBorder} shadow-md hover:scale-110 transition-transform`}
                      title="Добавить реакцию">
                      <span className="text-sm">+</span>
                    </button>
                  </div>

                  {/* 👍 Popover с эмодзи */}
                  {reactionMenuId === msg.id && (
                    <div className={`absolute -bottom-14 right-0 flex gap-1 p-2 rounded-2xl ${theme.panelBg} backdrop-blur-xl border ${theme.panelBorder} ${theme.panelShadow} z-30 animate-in fade-in slide-in-from-top-2`}>
                      {EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReaction(msg.id, emoji);
                          }}
                          className="text-2xl hover:scale-125 transition-transform p-1"
                          title={emoji}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* 👍 Отображение реакций под сообщением */}
                  {Object.keys(reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {Object.entries(reactions).map(([emoji, users]) => {
                        const isActive = users.includes(user.id);
                        return (
                          <button
                            key={emoji}
                            onClick={() => handleReaction(msg.id, emoji)}
                            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs border transition-all hover:scale-105
                              ${isActive ? theme.reactionActive : theme.reactionBg} ${theme.text}`}
                          >
                            <span>{emoji}</span>
                            <span className="font-semibold">{users.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Панель ввода */}
        <div className="absolute bottom-6 left-6 right-6 z-20">
          <div className={`flex items-center gap-3 p-2 rounded-2xl ${theme.inputBg} backdrop-blur-xl border ${theme.inputBorder} ${theme.panelShadow}`}>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Написать сообщение..."
              className={`flex-1 bg-transparent border-none outline-none ${theme.inputText} ${theme.textPlaceholder} px-3`}
            />
            <button onClick={handleSend}
              className="p-3 rounded-xl bg-blue-500/80 hover:bg-blue-500 text-white transition-all shadow-lg hover:shadow-blue-500/30">
              ➤
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;