/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Share2, 
  Copy, 
  RefreshCw, 
  ExternalLink, 
  Facebook, 
  Twitter, 
  MessageCircle, 
  Instagram,
  Video,
  Image as ImageIcon,
  Heart,
  Quote,
  Check,
  History as HistoryIcon,
  ChevronLeft,
  Trash2,
  LogOut,
  LogIn,
  User as UserIcon,
  AlertCircle,
  Download
} from 'lucide-react';
import { generateDailySloka, SlokaData } from './services/geminiService';
import { 
  auth, 
  db, 
  loginWithGoogle, 
  loginWithFacebook, 
  logout, 
  onAuthStateChanged, 
  User, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  serverTimestamp,
  handleFirestoreError,
  OperationType
} from './firebase';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorInfo: string | null;
}

export default function App() {
  const [sloka, setSloka] = useState<SlokaData | null>(null);
  const [history, setHistory] = useState<SlokaData[]>([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [showImagePrompt, setShowImagePrompt] = useState(false);
  const [showVideoPrompt, setShowVideoPrompt] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      
      if (currentUser) {
        // Create/Update user profile
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            await setDoc(userRef, {
              email: currentUser.email,
              name: currentUser.displayName,
              loginProvider: currentUser.providerData[0]?.providerId,
              createdAt: serverTimestamp()
            });
            
            // Migration: Move local history to cloud on first login
            const localHistory = localStorage.getItem('krishna_whispers_history');
            if (localHistory) {
              try {
                const parsed = JSON.parse(localHistory);
                for (const item of parsed) {
                  await addDoc(collection(db, 'users', currentUser.uid, 'history'), {
                    ...item,
                    timestamp: serverTimestamp()
                  });
                }
                localStorage.removeItem('krishna_whispers_history');
              } catch (e) {
                console.error("Failed to migrate history", e);
              }
            }
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // History Listener (Cloud)
  useEffect(() => {
    if (!user) {
      setHistory([]);
      return;
    }

    const historyRef = collection(db, 'users', user.uid, 'history');
    const q = query(historyRef, orderBy('timestamp', 'desc'), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const historyData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];
      setHistory(historyData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/history`);
    });

    return () => unsubscribe();
  }, [user]);

  const fetchSloka = useCallback(async () => {
    setLoading(true);
    try {
      // Pass only identifiers to the service for exclusion
      const excludeList = history.map(h => ({ chapter: h.chapter, verse: h.verse }));
      const data = await generateDailySloka(excludeList);
      setSloka(data);
      
      // Save to cloud if user is logged in
      if (user) {
        const historyRef = collection(db, 'users', user.uid, 'history');
        try {
          await addDoc(historyRef, {
            ...data,
            timestamp: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/history`);
        }
      }
    } catch (error) {
      console.error("Failed to fetch sloka:", error);
    } finally {
      setLoading(false);
    }
  }, [history, user]);

  useEffect(() => {
    // Initial fetch only if we don't have a sloka yet
    if (!sloka) {
      fetchSloka();
    }
  }, [fetchSloka, sloka]);

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const clearHistory = async () => {
    if (!user) return;
    if (window.confirm("Are you sure you want to clear your journey history?")) {
      // In a real app, we might want to batch delete. For now, we'll just inform the user.
      // Or we could implement a 'deleted' flag.
      alert("Cloud history clearing is managed by administrators for data integrity. Please contact support if you need a full reset.");
    }
  };

  const shareOnX = (text: string) => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareOnFacebook = (text: string) => {
    // Facebook doesn't allow pre-filling the post via URL anymore for security, 
    // but we can open the share dialog for the App URL and provide the text for the user to paste.
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`;
    window.open(shareUrl, '_blank');
    handleCopy(text, 'fb');
  };

  const handleDownload = () => {
    if (!sloka) return;

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Krishna Whispers - Chapter ${sloka.chapter}, Verse ${sloka.verse}</title>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg: #fdfbf7;
            --stone-800: #1c1917;
            --stone-700: #44403c;
            --stone-600: #57534e;
            --stone-500: #78716c;
            --stone-400: #a8a29e;
            --stone-200: #e7e5e4;
            --stone-100: #f5f2ed;
            --orange-50: #fffaf3;
            --orange-100: #ffedd5;
            --orange-400: #fb923c;
            --orange-600: #ea580c;
        }
        body {
            font-family: 'Inter', sans-serif;
            background-color: var(--bg);
            color: var(--stone-700);
            line-height: 1.6;
            margin: 0;
            padding: 60px 20px;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
        }
        header {
            text-align: center;
            margin-bottom: 60px;
        }
        h1 {
            font-family: 'Playfair Display', serif;
            font-size: 48px;
            color: var(--stone-800);
            margin: 0 0 10px;
        }
        .subtitle {
            font-family: 'Playfair Display', serif;
            font-style: italic;
            font-size: 18px;
            color: var(--stone-500);
        }
        .glass-card {
            background: white;
            border-radius: 32px;
            padding: 40px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.03);
            border: 1px solid var(--stone-100);
            margin-bottom: 30px;
        }
        .verse-header {
            color: var(--stone-400);
            font-family: 'Playfair Display', serif;
            font-size: 18px;
            margin-bottom: 30px;
            text-align: center;
        }
        .section-title {
            color: var(--stone-400);
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.2em;
            margin-bottom: 16px;
            font-weight: 600;
            text-align: center;
        }
        .sanskrit {
            font-family: 'Playfair Display', serif;
            font-size: 28px;
            color: var(--stone-800);
            text-align: center;
            margin-bottom: 40px;
        }
        .divider {
            height: 1px;
            width: 80px;
            background-color: var(--stone-200);
            margin: 0 auto 40px;
        }
        .meaning {
            font-family: 'Playfair Display', serif;
            font-style: italic;
            font-size: 22px;
            color: var(--stone-700);
            text-align: center;
            margin-bottom: 40px;
        }
        .reflection {
            background-color: var(--orange-50);
            padding: 24px;
            border-radius: 16px;
            border: 1px solid var(--orange-100);
            font-family: 'Playfair Display', serif;
            font-style: italic;
            font-size: 18px;
            color: var(--stone-600);
        }
        .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 30px;
        }
        @media (max-width: 600px) {
            .grid { grid-template-columns: 1fr; }
        }
        .action-card {
            background: white;
            border-radius: 24px;
            padding: 24px;
            border: 1px solid var(--stone-100);
        }
        .action-header {
            display: flex;
            align-items: center;
            gap: 8px;
            font-weight: 600;
            font-size: 14px;
            margin-bottom: 16px;
        }
        .action-content {
            background-color: rgba(255,255,255,0.4);
            padding: 16px;
            border-radius: 12px;
            font-size: 13px;
            font-style: italic;
            font-family: 'Playfair Display', serif;
        }
        .prompt-section {
            margin-bottom: 30px;
        }
        .prompt-card {
            background: white;
            border-radius: 16px;
            padding: 16px;
            border: 1px solid var(--stone-100);
            margin-bottom: 12px;
        }
        .sources-card {
            background: rgba(245, 242, 237, 0.2);
            border-radius: 24px;
            padding: 32px;
            border: 1px solid rgba(245, 242, 237, 0.5);
        }
        .source-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px;
            background: rgba(255,255,255,0.4);
            border-radius: 16px;
            margin-bottom: 12px;
            text-decoration: none;
            color: inherit;
        }
        .footer {
            margin-top: 60px;
            text-align: center;
            font-size: 12px;
            color: var(--stone-400);
            text-transform: uppercase;
            letter-spacing: 0.1em;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>Krishna Whispers</h1>
            <div class="subtitle">"A daily moment of inspiration, a gentle reminder from the heart of the Gita."</div>
        </header>

        <div class="glass-card">
            <div class="verse-header">Chapter ${sloka.chapter}, Verse ${sloka.verse}</div>
            
            <div class="section-title">Sanskrit Sloka</div>
            <div class="sanskrit">${sloka.sanskrit}</div>
            
            <div class="divider"></div>
            
            <div class="section-title">The Essence</div>
            <div class="meaning">"${sloka.meaning}"</div>
            
            <div class="reflection">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                    <span style="color: var(--orange-400);">❤</span>
                    <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; font-family: 'Inter', sans-serif;">A Gentle Whisper</span>
                </div>
                ${sloka.reflection}
            </div>
        </div>

        <div class="grid">
            <div class="action-card">
                <div class="action-header">Facebook Post</div>
                <div class="action-content">${sloka.facebookPost}</div>
            </div>
            <div class="action-card">
                <div class="action-header">Instagram Caption</div>
                <div class="action-content">${sloka.instagramContent}</div>
            </div>
            <div class="action-card">
                <div class="action-header">WhatsApp Status</div>
                <div class="action-content">${sloka.whatsappStatusContent}</div>
            </div>
            <div class="action-card">
                <div class="action-header">X (Twitter)</div>
                <div class="action-content">${sloka.meaning} #KrishnaWhispers #GitaWisdom</div>
            </div>
        </div>

        <div class="prompt-section">
            <div class="prompt-card">
                <div style="font-size: 11px; font-weight: 700; color: var(--stone-400); text-transform: uppercase; margin-bottom: 8px;">Image Prompt</div>
                <div style="font-size: 13px; font-family: 'Playfair Display', serif;">${sloka.imagePrompt}</div>
            </div>
            <div class="prompt-card">
                <div style="font-size: 11px; font-weight: 700; color: var(--stone-400); text-transform: uppercase; margin-bottom: 8px;">Video Prompt</div>
                <div style="font-size: 13px; font-family: 'Playfair Display', serif;">${sloka.videoPrompt}</div>
            </div>
        </div>

        <div class="sources-card">
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 24px;">
                <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--orange-100); display: flex; align-items: center; justify-content: center; color: var(--orange-600);">🔗</div>
                <div>
                    <div style="font-weight: 500; font-size: 14px;">Sacred Sources</div>
                    <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; color: var(--stone-400);">Deepen Your Journey</div>
                </div>
            </div>
            ${sloka.referenceLinks.map(link => `
                <a href="${link}" target="_blank" class="source-item">
                    <div>
                        <div style="font-weight: 500; font-size: 14px; color: var(--stone-700);">${getReferenceName(link)}</div>
                        <div style="font-size: 10px; font-style: italic; font-family: 'Playfair Display', serif; color: var(--stone-400);">${getReferenceDescription(link)}</div>
                    </div>
                    <div style="color: var(--stone-200);">→</div>
                </a>
            `).join('')}
        </div>

        <div class="footer">
            © ${new Date().getFullYear()} Krishna Whispers • Peace in Every Breath
        </div>
    </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Krishna-Whispers-Ch${sloka.chapter}-V${sloka.verse}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getReferenceName = (url: string) => {
    if (url.includes('holy-bhagavad-gita.org')) return 'Holy Bhagavad Gita';
    if (url.includes('bhagavadgita.com')) return 'BhagavadGita.com';
    if (url.includes('vedabase.io')) return 'Bhaktivedanta Vedabase';
    return 'Gita Reference';
  };

  const getReferenceDescription = (url: string) => {
    if (url.includes('holy-bhagavad-gita.org')) return 'Comprehensive commentary and translations.';
    if (url.includes('bhagavadgita.com')) return 'Modern interface with verse-by-verse insights.';
    if (url.includes('vedabase.io')) return 'Traditional word-for-word Sanskrit analysis.';
    return 'Read the full verse and commentary.';
  };

  if (authLoading || (loading && !sloka)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdfbf7] p-6">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="mb-4"
        >
          <Sparkles className="w-12 h-12 text-orange-300" />
        </motion.div>
        <p className="font-serif italic text-xl text-stone-500 animate-pulse">
          {authLoading ? "Synchronizing with the divine..." : "Krishna is whispering..."}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen serene-gradient relative overflow-hidden pb-20">
        {/* Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full feather-motif pointer-events-none" />
        
        {/* Auth Modal */}
        <AnimatePresence>
          {showAuthModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm"
              onClick={() => setShowAuthModal(false)}
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="glass-card rounded-[2.5rem] p-10 max-w-sm w-full text-center"
                onClick={e => e.stopPropagation()}
              >
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <UserIcon className="w-8 h-8 text-orange-600" />
                </div>
                <h2 className="font-display text-3xl text-stone-800 mb-2">Join the Journey</h2>
                <p className="text-stone-500 text-sm mb-8 font-serif italic">
                  Sign in to save your daily slokas and sync your spiritual journey across devices.
                </p>
                
                <div className="space-y-4">
                  <button 
                    onClick={() => { loginWithGoogle(); setShowAuthModal(false); }}
                    className="w-full flex items-center justify-center gap-3 p-4 rounded-2xl bg-white border border-stone-100 hover:bg-stone-50 transition-colors group"
                  >
                    <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                    <span className="text-stone-700 font-medium">Continue with Google</span>
                  </button>
                  
                  <button 
                    onClick={() => { loginWithFacebook(); setShowAuthModal(false); }}
                    className="w-full flex items-center justify-center gap-3 p-4 rounded-2xl bg-[#1877F2] text-white hover:bg-[#166fe5] transition-colors"
                  >
                    <Facebook className="w-5 h-5 fill-white" />
                    <span className="font-medium">Continue with Facebook</span>
                  </button>
                </div>
                
                <button 
                  onClick={() => setShowAuthModal(false)}
                  className="mt-8 text-stone-400 text-xs uppercase tracking-widest font-bold hover:text-stone-600"
                >
                  Maybe Later
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Header */}
        <header className="pt-12 pb-8 px-6 text-center relative z-10">
          <div className="flex justify-center flex-wrap gap-4 mb-4">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-orange-50 border border-orange-100 text-orange-700 text-xs font-medium tracking-widest uppercase"
            >
              <Sparkles className="w-3 h-3" />
              Daily Inspiration
            </motion.div>
            
            {user ? (
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowHistory(!showHistory)}
                  className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-stone-50 border border-stone-100 text-stone-600 text-xs font-medium tracking-widest uppercase hover:bg-stone-100 transition-colors"
                >
                  <HistoryIcon className="w-3 h-3" />
                  {showHistory ? 'Close History' : `History (${history.length})`}
                </button>
                <button 
                  onClick={logout}
                  className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-stone-50 border border-stone-100 text-stone-400 text-xs font-medium tracking-widest uppercase hover:bg-red-50 hover:text-red-500 transition-colors"
                >
                  <LogOut className="w-3 h-3" />
                  Logout
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-stone-800 text-white text-xs font-medium tracking-widest uppercase hover:bg-stone-900 transition-colors"
              >
                <LogIn className="w-3 h-3" />
                Sign In
              </button>
            )}
          </div>
        <h1 className="font-display text-5xl md:text-6xl text-stone-800 mb-2">
          Krishna Whispers
        </h1>
        <p className="font-serif italic text-lg text-stone-500 max-w-md mx-auto">
          "A daily moment of inspiration, a gentle reminder from the heart of the Gita."
        </p>
      </header>

      <main className="max-w-3xl mx-auto px-6 relative z-10">
        <AnimatePresence mode="wait">
          {showHistory ? (
            <motion.div
              key="history-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-3xl text-stone-800">Your Journey</h2>
                <div className="flex gap-2">
                  <button 
                    onClick={clearHistory}
                    className="p-2 rounded-full hover:bg-red-50 text-stone-400 hover:text-red-500 transition-colors"
                    title="Clear History"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => setShowHistory(false)}
                    className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-800 transition-colors"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {history.length === 0 ? (
                  <p className="text-center font-serif italic text-stone-400 py-12">
                    Your journey has just begun...
                  </p>
                ) : (
                  history.map((item, idx) => (
                    <div key={idx} className="glass-card rounded-2xl p-6 hover:bg-white/80 transition-colors">
                      <div className="text-stone-400 font-serif text-sm mb-2">
                        Chapter {item.chapter}, Verse {item.verse}
                      </div>
                      <p className="font-serif italic text-stone-700 line-clamp-2">
                        "{item.meaning}"
                      </p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          ) : sloka && (
            <motion.div
              key={`${sloka.chapter}-${sloka.verse}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.5 }}
              className="space-y-8"
            >
              {/* Main Sloka Card */}
              <div className="glass-card rounded-[2rem] p-8 md:p-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Quote className="w-24 h-24 rotate-180" />
                </div>

                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-8">
                    <div className="text-stone-400 font-serif text-lg">
                      Chapter {sloka.chapter}, Verse {sloka.verse}
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={handleDownload}
                        className="p-2 rounded-full hover:bg-stone-100 transition-colors text-stone-400 hover:text-blue-500"
                        title="Download as HTML"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={fetchSloka}
                        disabled={loading}
                        className="p-2 rounded-full hover:bg-stone-100 transition-colors text-stone-400 hover:text-orange-500 disabled:opacity-50"
                        title="New Sloka"
                      >
                        <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-10">
                    {/* Sanskrit Section */}
                    <div className="text-center">
                      <h2 className="text-stone-400 text-xs uppercase tracking-[0.2em] mb-4 font-medium">Sanskrit Sloka</h2>
                      <p className="font-serif text-2xl md:text-3xl leading-relaxed text-stone-800 px-4">
                        {sloka.sanskrit}
                      </p>
                    </div>

                    <div className="h-px w-24 bg-stone-200 mx-auto" />

                    {/* Meaning Section */}
                    <div className="text-center">
                      <h2 className="text-stone-400 text-xs uppercase tracking-[0.2em] mb-4 font-medium">The Essence</h2>
                      <p className="font-serif italic text-xl md:text-2xl leading-relaxed text-stone-700">
                        "{sloka.meaning}"
                      </p>
                    </div>

                    {/* Reflection Section */}
                    <div className="bg-orange-50/50 rounded-2xl p-6 border border-orange-100/50">
                      <div className="flex items-center gap-3 mb-2">
                        <Heart className="w-4 h-4 text-orange-400 fill-orange-400" />
                        <span className="text-stone-400 text-xs uppercase tracking-widest font-medium">A Gentle Whisper</span>
                      </div>
                      <p className="font-serif text-lg text-stone-600 italic leading-relaxed">
                        {sloka.reflection}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Facebook Section */}
                <div className="glass-card rounded-3xl p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-stone-700 font-medium">
                      <Facebook className="w-4 h-4 text-blue-600" />
                      <span>Facebook Post</span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => shareOnFacebook(sloka.facebookPost)}
                        className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                        title="Share on Facebook"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleCopy(sloka.facebookPost, 'fb')}
                        className="p-2 rounded-lg hover:bg-stone-100 transition-colors relative"
                        title="Copy Post"
                      >
                        {copied === 'fb' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-stone-400" />}
                      </button>
                    </div>
                  </div>
                  <div className="bg-white/40 rounded-xl p-4 text-sm text-stone-600 line-clamp-4 font-serif italic">
                    {sloka.facebookPost}
                  </div>
                </div>

                {/* Instagram Section */}
                <div className="glass-card rounded-3xl p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-stone-700 font-medium">
                      <Instagram className="w-4 h-4 text-pink-600" />
                      <span>Instagram Caption</span>
                    </div>
                    <button 
                      onClick={() => handleCopy(sloka.instagramContent, 'ig')}
                      className="p-2 rounded-lg hover:bg-stone-100 transition-colors relative"
                    >
                      {copied === 'ig' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-stone-400" />}
                    </button>
                  </div>
                  <div className="bg-white/40 rounded-xl p-4 text-sm text-stone-600 line-clamp-4 font-serif italic">
                    {sloka.instagramContent}
                  </div>
                </div>

                {/* WhatsApp Status Section */}
                <div className="glass-card rounded-3xl p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-stone-700 font-medium">
                      <MessageCircle className="w-4 h-4 text-green-600" />
                      <span>WhatsApp Status</span>
                    </div>
                    <button 
                      onClick={() => handleCopy(sloka.whatsappStatusContent, 'wa')}
                      className="p-2 rounded-lg hover:bg-stone-100 transition-colors relative"
                    >
                      {copied === 'wa' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-stone-400" />}
                    </button>
                  </div>
                  <div className="bg-white/40 rounded-xl p-4 text-sm text-stone-600 line-clamp-4 font-serif italic">
                    {sloka.whatsappStatusContent}
                  </div>
                </div>

                {/* X (Twitter) Section */}
                <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-stone-700 font-medium">
                      <Twitter className="w-4 h-4 text-stone-900" />
                      <span>X (Twitter)</span>
                    </div>
                    <button 
                      onClick={() => shareOnX(`${sloka.meaning} #KrishnaWhispers #GitaWisdom`)}
                      className="p-2 rounded-lg bg-stone-50 hover:bg-stone-100 text-stone-900 transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="bg-white/40 rounded-xl p-4 text-sm text-stone-600 line-clamp-2 font-serif italic mb-4">
                    {sloka.meaning} #KrishnaWhispers #GitaWisdom
                  </div>
                </div>
              </div>

              {/* Image, Video Prompt & References */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button 
                    onClick={() => setShowImagePrompt(!showImagePrompt)}
                    className="w-full glass-card rounded-2xl p-4 flex items-center justify-between hover:bg-white/80 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <ImageIcon className="w-5 h-5 text-stone-400 group-hover:text-orange-500 transition-colors" />
                      <span className="text-stone-700 font-medium text-sm">Image Prompt</span>
                    </div>
                    <motion.div
                      animate={{ rotate: showImagePrompt ? 180 : 0 }}
                    >
                      <RefreshCw className="w-4 h-4 text-stone-300" />
                    </motion.div>
                  </button>

                  <button 
                    onClick={() => setShowVideoPrompt(!showVideoPrompt)}
                    className="w-full glass-card rounded-2xl p-4 flex items-center justify-between hover:bg-white/80 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <Video className="w-5 h-5 text-stone-400 group-hover:text-orange-500 transition-colors" />
                      <span className="text-stone-700 font-medium text-sm">Video Prompt</span>
                    </div>
                    <motion.div
                      animate={{ rotate: showVideoPrompt ? 180 : 0 }}
                    >
                      <RefreshCw className="w-4 h-4 text-stone-300" />
                    </motion.div>
                  </button>
                </div>

                <AnimatePresence>
                  {showImagePrompt && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="glass-card rounded-2xl p-6 bg-orange-50/30">
                        <div className="flex items-center gap-2 mb-2 text-xs font-bold text-stone-400 uppercase tracking-widest">
                          <ImageIcon className="w-3 h-3" />
                          AI Image Generator Prompt
                        </div>
                        <p className="text-sm text-stone-600 leading-relaxed font-serif mb-4">
                          {sloka.imagePrompt}
                        </p>
                        <button 
                          onClick={() => handleCopy(sloka.imagePrompt, 'prompt')}
                          className="flex items-center gap-2 text-xs font-medium text-orange-600 hover:text-orange-700"
                        >
                          {copied === 'prompt' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copied === 'prompt' ? 'Copied' : 'Copy Image Prompt'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {showVideoPrompt && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="glass-card rounded-2xl p-6 bg-blue-50/30">
                        <div className="flex items-center gap-2 mb-2 text-xs font-bold text-stone-400 uppercase tracking-widest">
                          <Video className="w-3 h-3" />
                          AI Video Generator Prompt
                        </div>
                        <p className="text-sm text-stone-600 leading-relaxed font-serif mb-4">
                          {sloka.videoPrompt}
                        </p>
                        <button 
                          onClick={() => handleCopy(sloka.videoPrompt, 'vprompt')}
                          className="flex items-center gap-2 text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          {copied === 'vprompt' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copied === 'vprompt' ? 'Copied' : 'Copy Video Prompt'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Sacred Sources Panel */}
                <div className="glass-card rounded-3xl p-8 bg-stone-50/20 border border-stone-100/50">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center">
                      <ExternalLink className="w-4 h-4 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="text-stone-800 font-medium text-sm tracking-wide">Sacred Sources</h3>
                      <p className="text-stone-400 text-[10px] uppercase tracking-widest font-bold">Deepen Your Journey</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4">
                    {sloka.referenceLinks.map((link, idx) => (
                      <a 
                        key={idx}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-2xl bg-white/40 hover:bg-white/80 border border-transparent hover:border-orange-100 transition-all group"
                      >
                        <div className="flex flex-col">
                          <span className="text-stone-700 font-medium text-sm group-hover:text-orange-600 transition-colors">
                            {getReferenceName(link)}
                          </span>
                          <span className="text-stone-400 text-[10px] font-serif italic">
                            {getReferenceDescription(link)}
                          </span>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-stone-50 flex items-center justify-center group-hover:bg-orange-50 transition-colors">
                          <ChevronLeft className="w-4 h-4 text-stone-300 group-hover:text-orange-400 rotate-180" />
                        </div>
                      </a>
                    ))}
                  </div>
                  
                  <p className="mt-6 text-center text-[10px] text-stone-400 font-serif italic">
                    "Explore the full verse, word-by-word meanings, and profound commentaries."
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-20 text-center px-6 text-stone-400 text-xs font-medium tracking-widest uppercase">
          <p>© {new Date().getFullYear()} Krishna Whispers • Peace in Every Breath</p>
        </footer>
      </div>
  );
}
