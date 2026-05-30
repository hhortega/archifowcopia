import React, { useState, useRef, useEffect } from 'react';
import Icon from '../AppIcon';
import { useAuth } from '../../contexts/AuthContext';
import { createPortal } from "react-dom";

const UserSessionIndicator = ({
  sessionTimeout = null
}) => {
  const { user, userProfile, signOut } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const portalRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsDropdownOpen(false);
    };

    if (isDropdownOpen) {
      window.addEventListener("scroll", handleScroll);
    }

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isDropdownOpen]);

  // Derive display name: prefer userProfile fields, fallback to auth user metadata, then email

  
  const userName =
    userProfile?.nombre_completo ||
    userProfile?.nombre ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')?.[0] ||
    'Usuario';

  const userRole =
    userProfile?.rol ||
    userProfile?.role ||
    userProfile?.cat_roles?.nombre ||
    user?.user_metadata?.role ||
    'Usuario';

  const userEmail = user?.email || '';

  const getRoleBadgeColor = (role) => {
    const roleMap = {
      'Administrador': 'bg-primary text-primary-foreground',
      'Gerente de Proyecto': 'bg-accent text-accent-foreground',
      'Supervisor': 'bg-warning text-warning-foreground',
      'Arquitecto': 'bg-secondary text-secondary-foreground',
      'Usuario': 'bg-muted text-muted-foreground'
    };
    return roleMap?.[role] || 'bg-muted text-muted-foreground';
  };

  const getInitials = (name) => {
    return name?.split(' ')?.map(word => word?.[0])?.join('')?.toUpperCase()?.slice(0, 2);
  };

  const formatTimeRemaining = (timeout) => {
    if (!timeout) return null;
    const minutes = Math.floor(timeout / 60);
    const seconds = timeout % 60;
    return `${minutes}:${seconds?.toString()?.padStart(2, '0')}`;
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        (!portalRef.current || !portalRef.current.contains(event.target))
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  const handleToggleDropdown = () => {
    setIsDropdownOpen(prev => !prev);
  };

  const handleLogoutClick = async () => {
    setIsDropdownOpen(false);
    await signOut();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className="user-session-indicator"
        onClick={handleToggleDropdown}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 bg-primary text-primary-foreground rounded-full font-medium text-sm">
            {getInitials(userName)}
          </div>
          
          <div className="hidden md:block text-left">
            <p className="text-sm font-medium text-foreground leading-tight">
              {userName}
            </p>
            <p className="text-xs text-muted-foreground leading-tight">
              {userRole}
            </p>
          </div>
          
          <Icon 
            name={isDropdownOpen ? 'ChevronUp' : 'ChevronDown'} 
            size={16} 
            className="text-muted-foreground"
          />
        </div>
      </div>

      {isDropdownOpen && createPortal(
        <div ref={portalRef} className="fixed top-16 right-6 w-68 bg-popover border border-border rounded-lg shadow-xl z-[9999]">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-12 h-12 bg-primary text-primary-foreground rounded-full font-medium shrink-0">
                {getInitials(userName)}
              </div>
              
              <div className="flex-1 ">
                <p className="text-sm font-medium text-popover-foreground break-words">
                  {userName}
                </p>
                {userEmail && (
                  <p className="text-xs text-muted-foreground break-words">
                    {userEmail}
                  </p>
                )}
                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${getRoleBadgeColor(userRole)}`}>
                  {userRole}
                </span>
              </div>
            </div>

            {sessionTimeout && (
              <div className="flex items-center gap-2 px-3 py-2 bg-warning bg-opacity-10 rounded-md">
                <Icon name="Clock" size={14} className="text-warning" />
                <span className="text-xs text-warning font-medium">
                  Sesión expira en: {formatTimeRemaining(sessionTimeout)}
                </span>
              </div>
            )}
          </div>

          <div className="p-2 border-t border-border">
            <button
              onClick={handleLogoutClick}
              className="w-full flex items-center gap-3 px-3 py-2 text-sm text-error hover:bg-error hover:bg-opacity-10 hover:text-white rounded-md transition-all duration-250"
            >
              <Icon name="LogOut" size={16} />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default UserSessionIndicator;