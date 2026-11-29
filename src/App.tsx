// src/App.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Apartment,
  ChatThread,
  NavTab,
  SearchFilters,
  UserProfile,
} from './types/rentio';
import { INITIAL_USER } from './data/mockData';
import {
  addCommunityNote,
  createApartment,
  fetchApartments,
  fetchChats,
  fetchUserProfile,
  sendChatMessage,
  updateUserProfile,
} from './services/rentioService';
import { supabase } from './lib/supabaseClient';
import { useTheme } from './hooks/useTheme';
import { useAccentTheme } from './hooks/useAccentTheme';
import { FloatingNavbar } from './components/FloatingNavbar';
import { AuthView, type AuthSessionUser } from './views/AuthView';
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { MapView } from './views/MapView';
import { MessagesView } from './views/MessagesView';
import { ProfileView } from './views/ProfileView';
import { AptDetailsView } from './views/AptDetailsView';
import { PublishAptView } from './views/PublishAptView';

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  operation: 'all',
  neighborhood: 'Todos',
  minBedrooms: 0,
  maxPrice: null,
  currency: 'UYU',
  guarantees: [],
  amenities: [],
};

const TAB_TO_PATH: Record<NavTab, string> = {
  home: '/',
  search: '/buscar',
  map: '/mapa',
  messages: '/mensajes',
  profile: '/perfil',
};

function normalizePath(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  return rawPath.length > 1 && rawPath.endsWith('/')
    ? rawPath.slice(0, -1)
    : rawPath;
}

function getTabFromPath(path: string): NavTab {
  switch (path) {
    case '/buscar':
      return 'search';
    case '/mapa':
      return 'map';
    case '/mensajes':
      return 'messages';
    case '/perfil':
    case '/perfil/publicar':
      return 'profile';
    default:
      return 'home';
  }
}

function getAptIdFromPath(path: string): string | null {
  const match = path.match(/^\/apartamento\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function App() {
  const { isDark, toggleTheme } = useTheme();
  const { accent, setAccent } = useAccentTheme('blue');
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);

  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );

  const navigateTo = useCallback((nextPath: string, replace = false) => {
    const cleanPath = normalizePath(nextPath);
    if (typeof window !== 'undefined') {
      const currentClean = normalizePath(window.location.pathname);
      if (currentClean !== cleanPath) {
        if (replace) {
          window.history.replaceState(null, '', cleanPath);
        } else {
          window.history.pushState(null, '', cleanPath);
        }
      }
    }
    setPathname(cleanPath);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Siempre enfocar el inicio de la página al abrir o cambiar de vista/ruta
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant' as ScrollBehavior,
    });
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [pathname]);

  const activeTab = useMemo(() => getTabFromPath(pathname), [pathname]);
  const selectedAptId = useMemo(() => getAptIdFromPath(pathname), [pathname]);
  const isPublishRoute = pathname === '/perfil/publicar';

  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [apartments, setApartments] = useState<Apartment[]>([]);
  const [isLoadingApartments, setIsLoadingApartments] = useState(true);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);

  const syncAuthenticatedUser = async (authUser: AuthSessionUser) => {
    const remoteProfile = await fetchUserProfile(authUser.id);
    setUser({
      ...remoteProfile,
      id: authUser.id,
      name:
        remoteProfile.id === authUser.id && remoteProfile.name
          ? remoteProfile.name
          : authUser.name || remoteProfile.name,
    });
    setIsAuthenticated(true);
  };

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user;
      if (sessionUser) {
        void syncAuthenticatedUser({
          id: sessionUser.id,
          email: sessionUser.email ?? '',
          name: sessionUser.user_metadata?.full_name as string | undefined,
        }).finally(() => {
          if (active) setIsCheckingAuth(false);
        });
      } else {
        setIsAuthenticated(false);
        setIsCheckingAuth(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        const sessionUser = session?.user;
        if (sessionUser) {
          void syncAuthenticatedUser({
            id: sessionUser.id,
            email: sessionUser.email ?? '',
            name: sessionUser.user_metadata?.full_name as string | undefined,
          });
        } else {
          setIsAuthenticated(false);
          navigateTo('/', true);
        }
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [navigateTo]);

  const reloadApartments = useCallback(async () => {
    const remoteApartments = await fetchApartments();
    setApartments(remoteApartments);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    setIsLoadingApartments(true);
    fetchApartments()
      .then((remoteApartments) => {
        if (!active) return;
        setApartments(remoteApartments);
      })
      .finally(() => {
        if (active) setIsLoadingApartments(false);
      });

    fetchChats().then((remoteChats) => {
      if (active) setChats(remoteChats);
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const selectedApartment = useMemo(
    () => apartments.find((a) => a.id === selectedAptId) ?? null,
    [apartments, selectedAptId]
  );

  const unreadMessages = useMemo(
    () => chats.reduce((acc, c) => acc + c.unreadCount, 0),
    [chats]
  );

  const handleOpenDetails = (id: string) => {
    navigateTo(`/apartamento/${encodeURIComponent(id)}`);
  };

  const handleSelectTab = (tab: NavTab) => {
    navigateTo(TAB_TO_PATH[tab]);
    if (tab === 'messages') {
      setChats((prev) => prev.map((c) => ({ ...c, unreadCount: 0 })));
    }
  };

  const handleStartChat = (apt: Apartment) => {
    const existing = chats.find((c) => c.apartmentId === apt.id);
    if (existing) {
      setActiveChatId(existing.id);
      navigateTo('/mensajes');
      return;
    }
    const newThreadId = `chat-${Date.now()}`;
    const initialText = `Hola ${apt.seller.name}, me interesa "${apt.title}" en ${apt.neighborhood}.`;
    const newThread: ChatThread = {
      id: newThreadId,
      apartmentId: apt.id,
      apartmentTitle: apt.title,
      partnerName: apt.seller.name,
      partnerAvatar: apt.seller.avatar,
      partnerPhone: apt.seller.phone,
      unreadCount: 0,
      messages: [
        {
          id: `m-${Date.now()}`,
          senderId: 'me',
          text: initialText,
          timestamp: 'Ahora',
        },
      ],
    };
    setChats((prev) => [newThread, ...prev]);
    setActiveChatId(newThread.id);
    navigateTo('/mensajes');
    void sendChatMessage(newThreadId, initialText, 'me');
  };

  const handleSendMessage = async (chatId: string, text: string) => {
    const savedMessage = await sendChatMessage(chatId, text, 'me');
    const messageToAppend = savedMessage ?? {
      id: `msg-${Date.now()}`,
      senderId: 'me' as const,
      text,
      timestamp: new Date().toLocaleTimeString('es-UY', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: [...c.messages, messageToAppend],
            }
          : c
      )
    );
  };

  const handleAddCommunityNote = async (apartmentId: string, note: string) => {
    const savedNote = await addCommunityNote(apartmentId, {
      author: user.name,
      role: 'Miembro Rentio',
      note,
    });

    const newNote = savedNote ?? {
      id: `note-${Date.now()}`,
      author: user.name,
      role: 'Miembro Rentio',
      note,
      createdAt: 'Justo ahora',
    };

    setApartments((prev) =>
      prev.map((apt) =>
        apt.id === apartmentId
          ? {
              ...apt,
              communityNotes: [...apt.communityNotes, newNote],
            }
          : apt
      )
    );
  };

  const handleCreateApartment = async (newApt: Apartment) => {
    const {
      id: _ignoredId,
      seller: _ignoredSeller,
      communityNotes: _ignoredNotes,
      ...payload
    } = newApt;
    const created = await createApartment(payload, user.id);
    const apartmentToAdd: Apartment = created ?? newApt;

    setApartments((prev) => [apartmentToAdd, ...prev]);
  };

  const handleUpdateApartment = useCallback(
    async (apartmentId: string, updates: Partial<Apartment>) => {
      setApartments((prev) =>
        prev.map((apt) =>
          apt.id === apartmentId ? { ...apt, ...updates } : apt
        )
      );
      await reloadApartments();
    },
    [reloadApartments]
  );

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updates }));
    await updateUserProfile(user.id, updates);
  };

  const handleToggleSellerMode = async (enabled: boolean) => {
    setUser((prev) => ({ ...prev, isSellerMode: enabled }));
    await updateUserProfile(user.id, { isSellerMode: enabled });
  };

  const handleLogout = () => {
    void supabase.auth.signOut();
    setIsAuthenticated(false);
    navigateTo('/', true);
  };

  const userApartments = useMemo(
    () => apartments.filter((a) => a.seller.id === user.id),
    [apartments, user.id]
  );

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 text-xs font-medium">
        Verificando sesión...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthView onAuthenticated={syncAuthenticatedUser} />;
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-300">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 opacity-60 blur-3xl transition-colors duration-500"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, var(--accent-soft), transparent 70%)',
        }}
      />

      <main
        ref={mainRef}
        className={`relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-6 ${
          isPublishRoute ? 'pb-10' : 'pb-28'
        }`}
      >
        {isPublishRoute ? (
          <PublishAptView
            user={user}
            onBack={() => navigateTo('/perfil')}
            onPublish={async (newApt) => {
              await handleCreateApartment(newApt);
              navigateTo('/perfil');
            }}
          />
        ) : selectedApartment ? (
          <AptDetailsView
            apartment={selectedApartment}
            currentUserId={user.id}
            onBack={() => navigateTo('/buscar')}
            onStartChat={handleStartChat}
            onAddCommunityNote={handleAddCommunityNote}
            onUpdateApartment={handleUpdateApartment}
            onRefreshApartment={reloadApartments}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeView
                apartments={apartments}
                isLoading={isLoadingApartments}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                accent={accent}
                onChangeAccent={setAccent}
                onOpenDetails={handleOpenDetails}
                onSelectNeighborhood={(hood) => {
                  setFilters({ ...DEFAULT_FILTERS, neighborhood: hood });
                  navigateTo('/buscar');
                }}
                onGoToSearch={() => navigateTo('/buscar')}
              />
            )}

            {activeTab === 'search' && (
              <SearchView
                apartments={apartments}
                filters={filters}
                onChangeFilters={setFilters}
                onOpenDetails={handleOpenDetails}
              />
            )}

            {activeTab === 'map' && (
              <MapView
                apartments={apartments}
                onOpenDetails={handleOpenDetails}
              />
            )}

            {activeTab === 'messages' && (
              <MessagesView
                chats={chats}
                activeChatId={activeChatId}
                onSelectChat={setActiveChatId}
                onSendMessage={handleSendMessage}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                user={user}
                userApartments={userApartments}
                isDark={isDark}
                onToggleTheme={toggleTheme}
                accent={accent}
                onChangeAccent={setAccent}
                onUpdateProfile={handleUpdateProfile}
                onToggleSellerMode={handleToggleSellerMode}
                onLogout={handleLogout}
                onCreateApartment={handleCreateApartment}
                onOpenDetails={handleOpenDetails}
                onNavigatePublish={() => navigateTo('/perfil/publicar')}
              />
            )}
          </>
        )}
      </main>

      {!isPublishRoute && (
        <FloatingNavbar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          unreadMessages={unreadMessages}
        />
      )}
    </div>
  );
}

export default App;