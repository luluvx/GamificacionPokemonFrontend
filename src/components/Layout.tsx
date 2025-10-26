import { Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiDollarSign } from 'react-icons/fi';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { entrenador, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path ? 'bg-blue-700' : 'hover:bg-blue-600';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-400 to-blue-600">
      <header className="bg-red-600 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <img
								src="/logo.png"
								alt="Logo Pokemon"
								className="w-40 h-15"
							/>
            </div>

            <div className="flex items-center gap-4">
              {entrenador && (
                <div className="flex items-center space-x-3 text-sm">
                  <div className="flex items-center gap-2 bg-opacity-10 px-3 py-1 rounded-lg">
                    <FiUser className="w-5 h-5" />
                    <span className="font-semibold">{entrenador.nombre}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-opacity-10 px-3 py-1 rounded-lg">
                    <FiDollarSign className="w-5 h-5" />
                    <span className="font-semibold">{entrenador.pokedolares}</span>
                  </div>
                </div>
              )}

              <button
                onClick={logout}
                className="bg-red-800 hover:bg-red-900 px-4 py-2 rounded-lg transition"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-blue-500 shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex space-x-1 py-2 justify-center">
            <Link
              to="/dashboard"
              className={`px-4 py-2 rounded-lg text-white font-semibold transition ${isActive('/dashboard')}`}
            >
              Inicio
            </Link>
            <Link
              to="/explore"
              className={`px-4 py-2 rounded-lg text-white font-semibold transition ${isActive('/explore')}`}
            >
              Explorar
            </Link>
            <Link
              to="/my-pokemon"
              className={`px-4 py-2 rounded-lg text-white font-semibold transition ${isActive('/my-pokemon')}`}
            >
              Mis Pokemon
            </Link>
            <Link
              to="/shop"
              className={`px-4 py-2 rounded-lg text-white font-semibold transition ${isActive('/shop')}`}
            >
              Tienda
            </Link>
            <Link
              to="/inventory"
              className={`px-4 py-2 rounded-lg text-white font-semibold transition ${isActive('/inventory')}`}
            >
              Mochila
            </Link>
          </div>
        </div>
      </nav>

      {/* main */}
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="bg-blue-800 text-white text-center py-4 mt-8">
      </footer>
    </div>
  );
}
