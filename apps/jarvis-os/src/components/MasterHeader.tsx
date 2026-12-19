import React from 'react';
import { 
  ShieldCheck, 
  Radio, 
  Volume2, 
  VolumeX, 
  LogOut,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { JarvisHoloLogo } from './JarvisHoloLogo';

export type NavTab = 'hud' | 'agents' | 'maps' | 'ecosystem' | 'satellite' | 'health' | 'neural' | 'knowledge' | 'plugins' | 'code' | 'vfs' | 'drive';

interface MasterHeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  pendingActionsCount: number;
  onOpenActionsModal: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  satelliteActive: boolean;
  nextUpdateSeconds: number;
}

export const MasterHeader: React.FC<MasterHeaderProps> = ({
  activeTab,
  onTabChange,
  pendingActionsCount,
  onOpenActionsModal,
  isMuted,
  onToggleMute,
  satelliteActive,
  nextUpdateSeconds,
}) => {
  return (
    <header className="w-full border-b border-[#DFD3C3] bg-[#FFFFFF]/95 backdrop-blur-md sticky top-0 z-40 transition-colors shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        {/* Top Bar: Brand, Identity, and Quick Controls */}
        <div className="py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Left: User Identity & Assistant Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <JarvisHoloLogo size={32} />

            <div className="flex items-center gap-1.5 sm:gap-2 truncate">
              <span className="text-sm font-bold tracking-tight text-[#2C221E]">
                JARVIS
              </span>
              <span className="text-[#8A7968] text-xs">/</span>
              <div className="flex items-center gap-1 text-xs truncate">
                <span className="text-[#2C221E] font-semibold">Leo</span>
                <span className="text-[#5C4D42] text-[11px] hidden xs:inline">(Adwaith Das)</span>
              </div>
            </div>

            {/* Quiet status metadata */}
            <div className="hidden xl:flex items-center gap-2 ml-3 pl-3 border-l border-[#DFD3C3] text-xs text-[#5C4D42]">
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-md font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Root Authority: adwaithdashuae@gmail.com
              </span>
              <span className="text-[#C19A6B]">·</span>
              <span className="flex items-center gap-1 text-[11px] font-medium text-[#2C221E]">
                <Radio className="w-3.5 h-3.5 text-[#8B5E34]" />
                {satelliteActive ? 'Satellite Linked' : 'Mesh Standby'}
              </span>
              <span className="text-[#C19A6B]">·</span>
              <span className="text-[11px] font-mono text-[#5C4D42]">Sync in {nextUpdateSeconds}s</span>
            </div>
          </div>

          {/* Right: Actions & Volume Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenActionsModal}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                pendingActionsCount > 0
                  ? 'bg-amber-50 border-amber-400 text-amber-900 hover:bg-amber-100'
                  : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] border-[#DFD3C3] text-[#2C221E]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#8B5E34] shrink-0" />
              <span className="hidden sm:inline">Authorization Queue</span>
              <span className="sm:hidden">Auth Queue</span>
              {pendingActionsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#8B5E34] text-white text-[10px] font-bold">
                  {pendingActionsCount}
                </span>
              )}
            </button>

            {/* Auth Google Sign In Button */}
            <AuthUserButton />

            <button
              onClick={onToggleMute}
              className="p-2 rounded-lg bg-[#FAF6F0] hover:bg-[#F5EFE6] border border-[#DFD3C3] text-[#5C4D42] hover:text-[#2C221E] transition-colors"
              title={isMuted ? 'Unmute voice' : 'Mute voice'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-[#8A7968]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#8B5E34]" />
              )}
            </button>
          </div>
        </div>

        {/* Clean Segmented Navigation Bar (Camel & Cream Key Alignment) */}
        <nav className="py-2 flex items-center gap-1.5 overflow-x-auto border-t border-[#E6DEC8]">
          <NavItem
            active={activeTab === 'hud'}
            onClick={() => onTabChange('hud')}
            label="Assistant HUD"
          />
          <NavItem
            active={activeTab === 'agents'}
            onClick={() => onTabChange('agents')}
            label="JARVAS Agents"
          />
          <NavItem
            active={activeTab === 'maps'}
            onClick={() => onTabChange('maps')}
            label="Maps, Places & Weather"
          />
          <NavItem
            active={activeTab === 'ecosystem'}
            onClick={() => onTabChange('ecosystem')}
            label="Connected Devices (7)"
          />
          <NavItem
            active={activeTab === 'satellite'}
            onClick={() => onTabChange('satellite')}
            label="Satellite Mesh & Globe"
          />
          <NavItem
            active={activeTab === 'health'}
            onClick={() => onTabChange('health')}
            label="Samsung Health Sync"
          />
          <NavItem
            active={activeTab === 'neural'}
            onClick={() => onTabChange('neural')}
            label="Neural BCI"
          />
          <NavItem
            active={activeTab === 'knowledge'}
            onClick={() => onTabChange('knowledge')}
            label="Knowledge Updates"
          />
          <NavItem
            active={activeTab === 'plugins'}
            onClick={() => onTabChange('plugins')}
            label="Connectors & Plugins"
          />
          <NavItem
            active={activeTab === 'code'}
            onClick={() => onTabChange('code')}
            label="Code Studio"
          />
          <NavItem
            active={activeTab === 'vfs'}
            onClick={() => onTabChange('vfs')}
            label="UAE VFS & Visa Hub"
          />
          <NavItem
            active={activeTab === 'drive'}
            onClick={() => onTabChange('drive')}
            label="Google Drive Vault"
          />
        </nav>
      </div>
    </header>
  );
};

interface NavItemProps {
  active: boolean;
  onClick: () => void;
  label: string;
}

const NavItem: React.FC<NavItemProps> = ({ active, onClick, label }) => {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all border ${
        active
          ? 'bg-[#8B5E34] text-white border-[#8B5E34] font-semibold shadow-xs'
          : 'bg-[#FAF6F0] text-[#5C4D42] border-[#DFD3C3] hover:text-[#2C221E] hover:bg-[#F5EFE6] hover:border-[#C19A6B] font-medium'
      }`}
    >
      {label}
    </button>
  );
};

const AuthUserButton: React.FC = () => {
  const { user, isMaster, loading, signInWithGoogle, signOut } = useAuth();

  if (loading) {
    return (
      <div className="w-7 h-7 rounded-lg bg-[#F5EFE6] border border-[#DFD3C3] animate-pulse" />
    );
  }

  if (user) {
    return (
      <div className="flex items-center gap-1.5">
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono ${
          isMaster 
            ? 'bg-emerald-50 border-emerald-300 text-emerald-900' 
            : 'bg-amber-50 border-amber-300 text-amber-900'
        }`}>
          {user.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || 'Leo'} className="w-4 h-4 rounded-full" />
          ) : (
            <UserIcon className="w-3.5 h-3.5 text-[#5C4D42]" />
          )}
          <span className="font-semibold hidden sm:inline truncate max-w-[110px]">
            {isMaster ? 'Root: Leo' : (user.displayName || 'Observer')}
          </span>
          <span className="text-[10px] opacity-80 font-bold hidden md:inline">
            {isMaster ? '(Level 0)' : '(Observer)'}
          </span>
        </div>
        <button
          onClick={signOut}
          className="p-1.5 rounded-lg bg-[#FAF6F0] hover:bg-rose-50 border border-[#DFD3C3] hover:border-rose-300 text-[#5C4D42] hover:text-rose-700 transition-colors"
          title={`Sign out (${user.email})`}
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={signInWithGoogle}
      className="gsi-material-button inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF6F0] border border-[#DFD3C3] text-[#2C221E] text-xs font-semibold transition-all shadow-xs cursor-pointer"
      title="Sign in with Google Workspace & Drive"
    >
      <div className="gsi-material-button-state" />
      <div className="gsi-material-button-content-wrapper flex items-center gap-2">
        <div className="gsi-material-button-icon w-4 h-4 shrink-0">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            className="block w-4 h-4"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span className="gsi-material-button-contents hidden sm:inline">Sign in with Google</span>
        <span className="gsi-material-button-contents sm:hidden">Sign in</span>
      </div>
    </button>
  );
};
