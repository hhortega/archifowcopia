import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, clearStaleSession } from '../lib/supabase';
import { getUserRole } from '../services/roleService';
import { getUserArea } from '../services/areaService';

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [userRoleName, setUserRoleName] = useState(null)
  const [userAreaName, setUserAreaName] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)

  // Isolated async operations - never called from auth callbacks
  const profileOperations = {
    async load(userId) {
      if (!userId) return
      setProfileLoading(true)
      try {
        //const { data, error } = await supabase?.from('user_profiles')?.select('*')?.eq('id', userId)?.single()
        const { data, error } = await supabase?.from('usuarios')?.select('*,cat_roles (*)')?.eq('id', userId)?.single()
        console.log(data);
        if (!error) setUserProfile(data)
      } catch (error) {
        console.error('Profile load error:', error)
      } finally {
        setProfileLoading(false)
      }
    },

    async loadRole(userId) {
      if (!userId) return
      try {
        const roleName = await getUserRole(userId)
        setUserRoleName(roleName)
      } catch (error) {
        console.error('Role load error:', error)
      }
    },

    async loadArea(userId) {
      if (!userId) return
      try {
        const areaName = await getUserArea(userId)
        setUserAreaName(areaName)
      } catch (error) {
        console.error('Area load error:', error)
      }
    },

    clear() {
      setUserProfile(null)
      setUserRoleName(null)
      setUserAreaName(null)
      setProfileLoading(false)
    }
  }

  // Auth state handlers - PROTECTED from async modification
  const authStateHandlers = {
    // This handler MUST remain synchronous - Supabase requirement
    onChange: (event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
      
      if (session?.user) {
        profileOperations?.load(session?.user?.id) // Fire-and-forget
        profileOperations?.loadRole(session?.user?.id) // Fire-and-forget
        profileOperations?.loadArea(session?.user?.id) // Fire-and-forget
      } else {
        profileOperations?.clear()
      }
    }
  }

  useEffect(() => {
    // Initial session check - detect and clear stale JWT tokens (PGRST301 / "no suitable key")
    supabase?.auth?.getSession()?.then(({ data: { session }, error }) => {
      const errMsg = error?.message?.toLowerCase() || '';
      const isJwtError = error && (
        error?.message?.includes('JWT') ||
        error?.code === 'PGRST301'|| errMsg?.includes('no suitable key') ||
        errMsg?.includes('wrong key type')
      );
      if (isJwtError) {
        clearStaleSession();
        supabase?.auth?.signOut();
        setUser(null);
        setLoading(false);
        return;
      }
      // Also check if the session token itself is a bad key type
      if (session) {
        const token = session?.access_token || '';
        // Validate token is a proper JWT (3 base64 segments)
        const parts = token?.split('.');
        if (parts?.length !== 3) {
          clearStaleSession();
          supabase?.auth?.signOut();
          setUser(null);
          setLoading(false);
          return;
        }
      }
      authStateHandlers?.onChange(null, session);
    });

    // CRITICAL: This must remain synchronous
    const { data: { subscription } } = supabase?.auth?.onAuthStateChange(
      authStateHandlers?.onChange
    )

    return () => subscription?.unsubscribe()
  }, [])

  // Auth methods
  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase?.auth?.signInWithPassword({ email, password })
      return { data, error }
    } catch (error) {
      return { error: { message: 'Network error. Please try again.' } }
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase?.auth?.signOut()
      if (!error) {
        setUser(null)
        profileOperations?.clear()
      }
      return { error }
    } catch (error) {
      return { error: { message: 'Network error. Please try again.' } }
    }
  }

  const updateProfile = async (updates) => {
    if (!user) return { error: { message: 'No user logged in' } }
    
    try {
      const { data, error } = await supabase?.from('usuarios')?.update(updates)?.eq('id', user?.id)?.select()?.single()
      if (!error) setUserProfile(data)
      return { data, error }
    } catch (error) {
      return { error: { message: 'Network error. Please try again.' } }
    }
  }

  const value = {
    user,
    userProfile,
    userRoleName,
    userAreaName,
    loading,
    profileLoading,
    signIn,
    signOut,
    updateProfile,
    isAuthenticated: !!user
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export { AuthContext };