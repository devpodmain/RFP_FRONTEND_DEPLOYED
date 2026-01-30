
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FileCheck, FileText, User, Upload, BarChart3, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import ContactForm from '@/components/ContactForm';

interface LayoutProps {
  children: React.ReactNode;
  showNavbar?: boolean;
}

const Layout = ({ children, showNavbar = true }: LayoutProps) => {
  const location = useLocation();
  const { isAuthenticated, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: BarChart3 },
    { path: '/upload', label: 'Upload', icon: Upload },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const handleLogout = () => {
    signOut();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {showNavbar && (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-xl border-b border-gray-200/50 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              {/* Logo */}
              <Link to="/" className="flex items-center space-x-3 group">
                <img 
                  src="https://storage.googleapis.com/gpt-engineer-file-uploads/0XdmvcsWipTOhZH64rufnggxIW53/uploads/1757486279593-ChatGPT Image Sep 3, 2025, 03_52_50 PM.png" 
                  alt="PropEase Logo" 
                  className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                />
                <span className="text-2xl font-bold text-gradient">PropEase</span>
              </Link>

              {/* Desktop Navigation */}
              <div className="hidden lg:flex items-center space-x-8">
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center space-x-6">
                      {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-all duration-300 ${
                              isActive 
                                ? 'bg-primary text-white shadow-lg' 
                                : 'text-gray-600 hover:text-primary hover:bg-primary/10'
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                            <span className="font-medium">{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                    <Button onClick={handleLogout} variant="outline" className="rounded-xl font-medium">
                      Logout
                    </Button>
                  </>
                ) : (
                  <div className="flex items-center space-x-4">
                    <Link to="/login">
                      <Button variant="ghost" className="rounded-xl font-medium">Login</Button>
                    </Link>
                    <Link to="/register">
                      <Button className="btn-premium rounded-xl font-medium px-6">Get Started</Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Mobile Menu Button */}
              <button
                className="lg:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden bg-white/95 backdrop-blur-xl border-t border-gray-200/50">
              <div className="px-4 py-6 space-y-4">
                {isAuthenticated ? (
                  <>
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = location.pathname === item.path;
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                            isActive 
                              ? 'bg-primary text-white' 
                              : 'text-gray-600 hover:bg-primary/10'
                          }`}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Icon className="h-5 w-5" />
                          <span className="font-medium">{item.label}</span>
                        </Link>
                      );
                    })}
                    <Button onClick={handleLogout} variant="outline" className="w-full rounded-xl">
                      Logout
                    </Button>
                  </>
                ) : (
                  <div className="space-y-3">
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full rounded-xl">Login</Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full btn-premium rounded-xl">Get Started</Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </nav>
      )}
      
      <main className={`flex-1 ${showNavbar ? 'pt-16' : ''}`}>
        {children}
      </main>
    </div>
  );
};

export default Layout;
