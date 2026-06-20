'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  FileText,
  LogOut,
  Menu,
  X,
  User,
  ShoppingBag,
  Package,
  Shield,
  Layers,
  Settings
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface Profile {
  email: string;
  role: 'admin' | 'staf' | 'manajer';
  nama: string;
}

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Authentication Fields (for Login UI)
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [roleInput, setRoleInput] = useState<'staf' | 'manajer' | 'admin'>('staf');
  const [nameInput, setNameInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  useEffect(() => {
    checkUser();
  }, []);

  // Simple route guard based on active path and user roles
  useEffect(() => {
    if (loading || !user) return;

    const isAdminRoute = pathname.startsWith('/barang') || pathname.startsWith('/pengguna') || pathname.startsWith('/master') || pathname.includes('/suppliers') && user.role !== 'admin';
    const isManajerRoute = pathname.startsWith('/laporan') && user.role === 'staf';

    if (isAdminRoute && user.role !== 'admin') {
      alert('Akses Ditolak: Halaman ini hanya untuk Admin.');
      router.push('/');
    } else if (isManajerRoute) {
      alert('Akses Ditolak: Halaman ini hanya untuk Manajer dan Admin.');
      router.push('/');
    }
  }, [pathname, user, loading, router]);

  const checkUser = async () => {
    setLoading(true);
    if (isSupabaseConfigured()) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('nama, role')
          .eq('id', session.user.id)
          .single();

        setUser({
          email: session.user.email || '',
          role: (profile?.role as any) || 'staf',
          nama: profile?.nama || session.user.email || 'User'
        });
      } else {
        setUser(null);
      }
    } else {
      // Mock session from localStorage
      const mockSession = localStorage.getItem('pialenong_active_session');
      if (mockSession) {
        setUser(JSON.parse(mockSession));
      } else {
        setUser(null);
      }
    }
    setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailInput,
        password: passwordInput
      });
      if (error) {
        setAuthError(error.message);
        setLoading(false);
      } else {
        await checkUser();
      }
    } else {
      // Mock Login logic
      const profiles = JSON.parse(localStorage.getItem('pialenong_profiles') || '[]');
      const match = profiles.find((p: any) => p.email === emailInput);
      if (match) {
        localStorage.setItem('pialenong_active_session', JSON.stringify(match));
        setUser(match);
        setLoading(false);
        router.push('/');
      } else {
        // Create mock default if not in list
        const role = emailInput.includes('admin') ? 'admin' : emailInput.includes('manajer') ? 'manajer' : 'staf';
        const name = emailInput.split('@')[0];
        const newProfile = {
          email: emailInput,
          role,
          nama: name.charAt(0).toUpperCase() + name.slice(1)
        };
        localStorage.setItem('pialenong_active_session', JSON.stringify(newProfile));
        setUser(newProfile as any);
        setLoading(false);
        router.push('/');
      }
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    if (isSupabaseConfigured()) {
      const { error } = await supabase.auth.signUp({
        email: emailInput,
        password: passwordInput,
        options: {
          data: {
            nama: nameInput,
            role: roleInput
          }
        }
      });
      if (error) {
        setAuthError(error.message);
        setLoading(false);
      } else {
        alert('Registrasi sukses. Silakan cek email Anda untuk konfirmasi.');
        setIsSignUp(false);
        setLoading(false);
      }
    } else {
      // Mock signup logic
      const newProfile = { email: emailInput, role: roleInput, nama: nameInput || 'User Baru' };
      const profiles = JSON.parse(localStorage.getItem('pialenong_profiles') || '[]');
      profiles.push(newProfile);
      localStorage.setItem('pialenong_profiles', JSON.stringify(profiles));
      localStorage.setItem('pialenong_active_session', JSON.stringify(newProfile));
      setUser(newProfile as any);
      setLoading(false);
      router.push('/');
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem('pialenong_active_session');
    }
    setUser(null);
    router.push('/');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-stone-50 text-stone-800">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-600 border-t-transparent mx-auto"></div>
          <p className="mt-4 font-medium text-stone-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  // Render Auth UI if not logged in
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100 px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-xl border border-amber-100">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-600 text-white shadow-lg">
              <ShoppingBag className="h-9 w-9" />
            </div>
            <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-stone-900">
              Pia Lenong Jakarta
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Sistem Informasi Pembelian & Bukti Transaksi
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={isSignUp ? handleSignUp : handleLogin}>
            {authError && (
              <div className="rounded-md bg-red-50 p-4 border border-red-200">
                <p className="text-sm font-medium text-red-800">{authError}</p>
              </div>
            )}

            <div className="-space-y-px rounded-md shadow-sm">
              {isSignUp && (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-stone-700 mb-1">Nama Lengkap</label>
                    <input
                      type="text"
                      required
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-full rounded-md border border-stone-300 px-3 py-2 text-stone-900 focus:border-amber-650 focus:outline-none focus:ring-1 focus:ring-amber-600"
                      placeholder="Masukkan nama lengkap"
                    />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-stone-700 mb-1">Peran / Role</label>
                    <select
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value as any)}
                      className="w-full rounded-md border border-stone-300 px-3 py-2 text-stone-900 focus:border-amber-650 focus:outline-none"
                    >
                      <option value="staf">Staf Pembelian</option>
                      <option value="manajer">Manajer Finance</option>
                      <option value="admin">Administrator IT</option>
                    </select>
                  </div>
                </>
              )}

              <div className="mb-4">
                <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-stone-900 focus:border-amber-650 focus:outline-none focus:ring-1 focus:ring-amber-600"
                  placeholder="user@pialenong.com"
                />
                {!isSignUp && (
                  <p className="text-[10px] text-stone-500 mt-1.5 leading-relaxed bg-stone-50 p-2 border border-stone-200 rounded">
                    <strong>Pilihan Akun Demo:</strong><br/>
                    • Staf: <code>staf@mail.com</code> (Lengkap)<br/>
                    • Manajer: <code>manajer@mail.com</code> (Laporan & Verifikasi)<br/>
                    • Admin: <code>admin@mail.com</code> (Master Data CRUD)
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full rounded-md border border-stone-300 px-3 py-2 text-stone-900 focus:border-amber-650 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="group relative flex w-full justify-center rounded-md bg-amber-600 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 transition-all shadow-md"
              >
                {isSignUp ? 'Daftar Akun Baru' : 'Masuk ke Sistem'}
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-sm font-medium text-amber-700 hover:text-amber-800"
              >
                {isSignUp ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Navigation filtering based on User Roles
  const allNavItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['admin', 'staf', 'manajer'] },
    { name: 'Transaksi Pembelian', path: '/pembelian', icon: ShoppingCart, roles: ['admin', 'staf', 'manajer'] },
    { name: 'Stok Barang', path: '/stok', icon: Package, roles: ['admin', 'staf', 'manajer'] },
    { name: 'Laporan Keuangan', path: '/laporan', icon: FileText, roles: ['admin', 'manajer'] },
    { name: 'Master Barang', path: '/barang', icon: Layers, roles: ['admin'] },
    { name: 'Master Supplier', path: '/suppliers', icon: Users, roles: ['admin'] },
    { name: 'Kelola Pengguna', path: '/pengguna', icon: Shield, roles: ['admin'] }
  ];

  const visibleNavItems = allNavItems.filter(item => item.roles.includes(user.role));

  return (
    <div className="flex h-screen overflow-hidden bg-stone-100">
      {/* Sidebar for desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-stone-900 border-r border-stone-800">
        <div className="flex flex-col flex-grow pt-5 pb-4 overflow-y-auto">
          <div className="flex items-center flex-shrink-0 px-4 mb-8">
            <ShoppingBag className="h-8 w-8 text-amber-500 mr-2" />
            <span className="text-lg font-bold text-white tracking-wider">PIA LENONG</span>
          </div>

          <div className="px-4 mb-6">
            <div className="flex items-center p-3 rounded-lg bg-stone-800 border border-stone-700/50">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-stone-950 font-bold">
                {user.nama.charAt(0)}
              </div>
              <div className="ml-3 overflow-hidden">
                <p className="text-sm font-semibold text-white truncate">{user.nama}</p>
                <span className="inline-flex items-center rounded-full bg-amber-400/10 px-2 py-0.5 text-xs font-medium text-amber-400 capitalize">
                  {user.role}
                </span>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-2 space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                    active
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                  }`}
                >
                  <Icon className={`mr-3 h-5 w-5 ${active ? 'text-white' : 'text-stone-400 group-hover:text-white'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex-shrink-0 flex p-4 border-t border-stone-800">
          <button
            onClick={handleLogout}
            className="flex w-full items-center px-3 py-2 text-sm font-medium text-red-400 hover:bg-stone-800 rounded-lg hover:text-red-300 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile menu wrapper */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden md:pl-64">
        {/* Top Navbar */}
        <header className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow-sm border-b border-stone-200">
          <button
            type="button"
            className="px-4 border-r border-stone-200 text-stone-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-amber-500 md:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="flex-1 px-4 flex justify-between">
            <div className="flex-1 flex items-center">
              <h1 className="text-xl font-bold text-stone-850 md:text-2xl">
                {allNavItems.find(item => item.path === pathname)?.name || 'Sistem Pembelian'}
              </h1>
            </div>

            {/* Profile info */}
            <div className="ml-4 flex items-center md:ml-6">
              <div className="flex items-center text-sm font-medium text-stone-700 bg-stone-100 py-1.5 px-3 rounded-full">
                <User className="h-4 w-4 mr-1 text-stone-500" />
                <span className="hidden sm:inline-block max-w-[100px] truncate">{user.nama}</span>
                <span className="ml-1 text-xs text-amber-700 font-bold">({user.role})</span>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Sidebar Modal */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div className="fixed inset-0 bg-stone-600 bg-opacity-75" onClick={() => setSidebarOpen(false)}></div>
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-stone-900">
              <div className="absolute top-0 right-0 -mr-12 pt-2">
                <button
                  type="button"
                  className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none"
                  onClick={() => setSidebarOpen(false)}
                >
                  <X className="h-6 w-6 text-white" />
                </button>
              </div>

              <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
                <div className="flex-shrink-0 flex items-center px-4">
                  <ShoppingBag className="h-8 w-8 text-amber-500 mr-2" />
                  <span className="text-lg font-bold text-white tracking-wider">PIA LENONG</span>
                </div>
                <div className="px-4 mt-6">
                  <div className="flex items-center p-3 rounded-lg bg-stone-800 border border-stone-700">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-stone-950 font-bold">
                      {user.nama.charAt(0)}
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-semibold text-white truncate">{user.nama}</p>
                      <span className="inline-flex items-center rounded-full bg-amber-400/10 px-2 py-0.5 text-xs font-medium text-amber-400 capitalize">
                        {user.role}
                      </span>
                    </div>
                  </div>
                </div>
                <nav className="mt-5 px-2 space-y-1">
                  {visibleNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.path;
                    return (
                      <Link
                        key={item.name}
                        href={item.path}
                        onClick={() => setSidebarOpen(false)}
                        className={`group flex items-center px-3 py-2.5 text-base font-medium rounded-lg transition-colors ${
                          active
                            ? 'bg-amber-600 text-white'
                            : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                        }`}
                      >
                        <Icon className="mr-4 h-6 w-6 text-stone-400 group-hover:text-white" />
                        {item.name}
                      </Link>
                    );
                  })}
                </nav>
              </div>
              <div className="flex-shrink-0 flex border-t border-stone-800 p-4">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center px-3 py-2 text-base font-medium text-red-400 hover:bg-stone-800 rounded-lg hover:text-red-300"
                >
                  <LogOut className="mr-4 h-6 w-6" />
                  Keluar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 relative overflow-y-auto focus:outline-none bg-stone-50">
          <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
