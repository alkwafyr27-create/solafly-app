import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Gamepad2, Heart, Home, MessageCircle, Settings } from 'lucide-react';
import { DialectPickerModal } from './components/DialectPickerModal';
import { FloatingHearts } from './components/FloatingHearts';
import { FavoritesView } from './components/FavoritesView';
import { HomeView } from './components/HomeView';
import { IntroSplash } from './components/IntroSplash';
import { OnlineView } from './components/OnlineView';
import { PlayView } from './components/PlayView';
import { SawlefliLogo } from './components/SawlefliLogo';
import { SettingsView } from './components/SettingsView';
import { getActiveDialectFlag } from './data/dialects';
import { ALL_QUESTIONS, QUESTIONS_BY_CATEGORY } from './data/questions';
import type { CategoryId, TabId, UserSettings } from './types';
import {
  loadDecks,
  loadFavorites,
  loadSettings,
  saveDecks,
  saveFavorites,
  saveSettings,
  shuffleIds,
  type DecksMap,
} from './utils/storage';

function buildFreshDeck(key: CategoryId | 'random') {
  const pool = key === 'random' ? ALL_QUESTIONS : QUESTIONS_BY_CATEGORY[key];
  return {
    order: shuffleIds(pool.map((q) => q.id)),
    index: 0,
  };
}

function isTextInputElement(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
  }
  return el.isContentEditable;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [decks, setDecks] = useState<DecksMap>(() => loadDecks());
  const [activeDeckKey, setActiveDeckKey] = useState<CategoryId | 'random'>('engaged');
  const [partnerMode, setPartnerMode] = useState<boolean>(true);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [showDialectModal, setShowDialectModal] = useState<boolean>(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const mainRef = useRef<HTMLElement | null>(null);
  const [baseHeight, setBaseHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 0
  );
  const baseHeightRef = useRef<number>(baseHeight);
  const lastWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 0
  );
  const activeTabRef = useRef<TabId>(activeTab);
  activeTabRef.current = activeTab;
  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);

  const scrollMainToTop = useCallback(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const ensureFocusedInputVisible = useCallback((target: HTMLElement | null) => {
    const main = mainRef.current;
    if (!main || !target || !main.contains(target)) return;

    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }

    const vv = window.visualViewport;
    const vvTop = vv ? vv.offsetTop : 0;
    const vvHeight = vv ? vv.height : window.innerHeight;
    const headerBottom = vvTop + (activeTabRef.current === 'home' ? 58 : 12);
    const rect = target.getBoundingClientRect();

    if (activeTabRef.current === 'home') {
      const targetTop = headerBottom + 14;
      if (rect.top > targetTop + 8) {
        const delta = Math.min(rect.top - targetTop, 110);
        if (delta > 0) {
          main.scrollBy({ top: delta, behavior: 'smooth' });
        }
      } else if (rect.top < headerBottom) {
        main.scrollBy({ top: rect.top - headerBottom - 12, behavior: 'smooth' });
      }
      return;
    }

    const desiredBottom = Math.max(headerBottom + rect.height + 12, vvTop + vvHeight - 68);

    if (rect.bottom > desiredBottom) {
      const maxScrollToKeepTop = Math.max(0, rect.top - (headerBottom + 12));
      const delta = Math.min(rect.bottom - desiredBottom, maxScrollToKeepTop);
      if (delta > 0) {
        main.scrollBy({ top: delta, behavior: 'smooth' });
      }
    } else if (rect.top < headerBottom) {
      main.scrollBy({ top: rect.top - headerBottom - 12, behavior: 'smooth' });
    }
  }, []);

  useLayoutEffect(() => {
    const initialH = window.innerHeight;
    const initialW = window.innerWidth;
    baseHeightRef.current = initialH;
    lastWidthRef.current = initialW;
    setBaseHeight(initialH);
  }, []);

  useEffect(() => {
    const isTouchDevice =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;
    let focusTimers: number[] = [];

    const clearFocusTimers = () => {
      focusTimers.forEach((id) => window.clearTimeout(id));
      focusTimers = [];
    };

    const syncViewport = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }

      const vv = window.visualViewport;
      const vvHeight = vv ? vv.height : window.innerHeight;
      const vvOffsetTop = vv ? vv.offsetTop : 0;
      const currentInner = window.innerHeight;
      const currentWidth = window.innerWidth;
      const focused = isTextInputElement(document.activeElement);

      if (Math.abs(currentWidth - lastWidthRef.current) > 40) {
        lastWidthRef.current = currentWidth;
        const nextBase = Math.max(currentInner, vvHeight);
        baseHeightRef.current = nextBase;
        setBaseHeight(nextBase);
      } else if (!isTouchDevice && !focused && Math.abs(currentInner - vvHeight) < 80) {
        baseHeightRef.current = currentInner;
        setBaseHeight(currentInner);
      } else if (currentInner > baseHeightRef.current) {
        baseHeightRef.current = currentInner;
        setBaseHeight(currentInner);
      }

      const delta = Math.max(0, Math.round(baseHeightRef.current - vvHeight - vvOffsetTop));
      setKeyboardHeight(delta > 90 ? delta : 0);

      if (focused) {
        window.requestAnimationFrame(() => {
          ensureFocusedInputVisible(document.activeElement as HTMLElement);
        });
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as Element | null;
      if (!isTextInputElement(target)) return;

      clearFocusTimers();
      window.requestAnimationFrame(() => ensureFocusedInputVisible(target));
      focusTimers.push(
        window.setTimeout(() => {
          syncViewport();
          ensureFocusedInputVisible(target);
        }, 140),
        window.setTimeout(() => {
          syncViewport();
          ensureFocusedInputVisible(target);
        }, 340)
      );
    };

    const handleFocusOut = () => {
      clearFocusTimers();
      focusTimers.push(
        window.setTimeout(() => {
          if (!isTextInputElement(document.activeElement)) {
            syncViewport();
            if (activeTabRef.current === 'home' && mainRef.current && mainRef.current.scrollTop <= 130) {
              mainRef.current.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
        }, 140)
      );
    };

    const preventWindowScroll = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', preventWindowScroll);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('scroll', preventWindowScroll, { passive: true });
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      clearFocusTimers();
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', preventWindowScroll);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('scroll', preventWindowScroll);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, [ensureFocusedInputVisible]);

  useEffect(() => {
    if (keyboardHeight > 0 && isTextInputElement(document.activeElement)) {
      const id = window.requestAnimationFrame(() => {
        ensureFocusedInputVisible(document.activeElement as HTMLElement);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [keyboardHeight, ensureFocusedInputVisible]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    saveDecks(decks);
  }, [decks]);

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleFavorite = (questionId: string) => {
    setFavorites((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [questionId, ...prev]
    );
  };

  const ensureDeckExists = useCallback((key: CategoryId | 'random') => {
    setDecks((prev) => {
      if (prev[key] && prev[key]!.order.length > 0) return prev;
      return {
        ...prev,
        [key]: buildFreshDeck(key),
      };
    });
  }, []);

  const handlePrepareIntroExit = useCallback(() => {
    ensureDeckExists(activeDeckKey);
    setActiveTab('play');
    scrollMainToTop();
  }, [activeDeckKey, ensureDeckExists, scrollMainToTop]);

  const handleIntroFinish = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleSelectDeckKey = (key: CategoryId | 'random', enablePartner?: boolean) => {
    setActiveDeckKey(key);
    if (typeof enablePartner === 'boolean') {
      setPartnerMode(enablePartner);
      if (enablePartner) setTurnIndex(0);
    }
    ensureDeckExists(key);
    setActiveTab('play');
    scrollMainToTop();
  };

  const handleStartPartnerPlay = () => {
    setPartnerMode(true);
    setTurnIndex(0);
    ensureDeckExists(activeDeckKey);
    setActiveTab('play');
    scrollMainToTop();
  };

  const handleNextQuestion = () => {
    setDecks((prev) => {
      const current = prev[activeDeckKey] ?? buildFreshDeck(activeDeckKey);
      return {
        ...prev,
        [activeDeckKey]: {
          ...current,
          index: current.index + 1,
        },
      };
    });
    if (partnerMode) {
      setTurnIndex((t) => t + 1);
    }
  };

  const handlePrevQuestion = () => {
    setDecks((prev) => {
      const current = prev[activeDeckKey];
      if (!current || current.index <= 0) return prev;
      return {
        ...prev,
        [activeDeckKey]: {
          ...current,
          index: current.index - 1,
        },
      };
    });
    if (partnerMode) {
      setTurnIndex((t) => Math.max(0, t - 1));
    }
  };

  const handleRestartDeck = () => {
    setDecks((prev) => ({
      ...prev,
      [activeDeckKey]: buildFreshDeck(activeDeckKey),
    }));
    setTurnIndex(0);
  };

  const activeDeck = useMemo(() => {
    return decks[activeDeckKey] ?? buildFreshDeck(activeDeckKey);
  }, [decks, activeDeckKey]);

  const isDeckFinished = activeDeck.index >= activeDeck.order.length;
  const currentQuestion = useMemo(() => {
    if (isDeckFinished) return null;
    const id = activeDeck.order[activeDeck.index];
    return ALL_QUESTIONS.find((q) => q.id === id) ?? null;
  }, [activeDeck, isDeckFinished]);

  const navItems: { id: TabId; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'الرئيسية', icon: Home },
    { id: 'play', label: 'العب', icon: Gamepad2 },
    { id: 'online', label: 'دردشة اونلاين', icon: MessageCircle },
    { id: 'favorites', label: 'المفضلة', icon: Heart },
    { id: 'settings', label: 'الاعدادات', icon: Settings },
  ];

  return (
    <div
      style={baseHeight ? { height: `${baseHeight}px` } : undefined}
      className="fixed top-0 left-0 right-0 h-full flex flex-col bg-[#FFF8F0] text-slate-800 overflow-hidden"
    >
      {showIntro && (
        <IntroSplash
          onBeforeExit={handlePrepareIntroExit}
          onFinish={handleIntroFinish}
        />
      )}
      <FloatingHearts />

      {/* Top Translucent iOS Navigation Bar (Visible only on Home page: Logo on right, Dialect button on left) */}
      {activeTab === 'home' && (
        <header className="relative z-30 shrink-0 h-[52px] w-full bg-white/80 backdrop-blur-md border-b border-black/[0.04]">
          <div className="max-w-2xl mx-auto h-full px-[20px] flex items-center justify-between relative">
            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                scrollMainToTop();
              }}
              className="min-h-[40px] flex items-center cursor-pointer rounded-xl"
              aria-label="سولفلي - الرئيسية"
            >
              <SawlefliLogo variant="compact" />
            </button>

            <button
              type="button"
              onClick={() => setShowDialectModal(true)}
              className="min-h-[36px] px-3 py-1 rounded-full bg-pink-50 hover:bg-pink-100 text-[#E91E63] border border-[#E91E63]/15 flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              aria-label="اختر لهجتك"
            >
              <span className="text-[14px] leading-none" aria-hidden="true">
                {getActiveDialectFlag(settings.dialect)}
              </span>
              <span>اختر لهجتك</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>
          </div>
        </header>
      )}

      <DialectPickerModal
        open={showDialectModal}
        settings={settings}
        onSelectDialect={(dialect) => {
          handleUpdateSettings({ dialect });
        }}
        onClose={() => setShowDialectModal(false)}
      />

      {/* Sole Scrollable Content Region above the fixed Bottom Bar */}
      <main
        ref={mainRef}
        className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden app-scroll-region"
      >
        <div
          className="w-full max-w-2xl mx-auto px-[20px] pt-[16px]"
          style={{
            paddingBottom: keyboardHeight > 0 ? `${keyboardHeight + 28}px` : '24px',
          }}
        >
          {activeTab === 'home' && (
            <HomeView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              decks={decks}
              onSelectCategory={(cat, partner) => handleSelectDeckKey(cat, partner)}
              onStartRandomMix={(partner) => handleSelectDeckKey('random', partner)}
              onStartPartnerPlay={handleStartPartnerPlay}
            />
          )}

          {activeTab === 'online' && (
            <OnlineView
              settings={settings}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onBackHome={() => {
                setActiveTab('home');
                scrollMainToTop();
              }}
            />
          )}

          {activeTab === 'play' && (
            <PlayView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              activeDeckKey={activeDeckKey}
              onSelectDeckKey={(key) => handleSelectDeckKey(key)}
              currentQuestion={currentQuestion}
              currentIndex={activeDeck.index}
              totalCount={activeDeck.order.length}
              isDeckFinished={isDeckFinished}
              onNextQuestion={handleNextQuestion}
              onPrevQuestion={handlePrevQuestion}
              onRestartDeck={handleRestartDeck}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              turnIndex={turnIndex}
              onSelectTurn={(t) => setTurnIndex(t)}
            />
          )}

          {activeTab === 'favorites' && (
            <FavoritesView
              settings={settings}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onGoPlay={() => {
                ensureDeckExists(activeDeckKey);
                setActiveTab('play');
                scrollMainToTop();
              }}
            />
          )}

          {activeTab === 'settings' && <SettingsView />}
        </div>
      </main>

      {/* Bottom White iOS Tab Bar - Locked at the bottom of the screen */}
      <nav
        aria-label="التنقل الرئيسي"
        className="relative z-30 shrink-0 h-[58px] w-full bg-white/95 backdrop-blur-md border-t border-black/[0.05]"
      >
        <div className="max-w-2xl mx-auto h-full px-[6px] grid grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'play') {
                    ensureDeckExists(activeDeckKey);
                  }
                  setActiveTab(item.id);
                  scrollMainToTop();
                }}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap px-0.5 ${
                  active ? 'text-[#E91E63]' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] ${
                    active && item.id === 'favorites' ? 'fill-[#E91E63]' : ''
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
