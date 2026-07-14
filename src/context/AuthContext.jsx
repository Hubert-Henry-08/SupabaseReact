import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Helper to fetch user profile from profiles table
  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) {
        throw error;
      }
      setProfile(data);
    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  useEffect(() => {
    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchProfile(session.user.id).then(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    // 2. Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Login handler
  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  };

  // Upload avatar helper function
  const uploadAvatar = async (userId, file) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/avatar_${Date.now()}.${fileExt}`;
    
    // User is signed up, so RLS policy for avatars allows upload to their UID folder
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, file, { cacheControl: '3600', upsert: true });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(fileName);

    return publicUrl;
  };

  // Register handler
  const register = async (email, password, username, avatarFile) => {
    // 1. Sign up the user
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username: username,
        }
      }
    });

    if (error) throw error;

    const user = data.user;
    const activeSession = data.session;
    
    if (user && activeSession) {
      let avatarUrl = null;
      
      if (avatarFile) {
        try {
          avatarUrl = await uploadAvatar(user.id, avatarFile);
          
          // 3. Update profiles table with the uploaded avatar URL
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: avatarUrl })
            .eq('id', user.id);
            
          if (updateError) console.error('Error setting avatar in profile:', updateError);
        } catch (uploadErr) {
          console.error('Avatar upload failed during registration:', uploadErr);
        }
      }
      
      await fetchProfile(user.id);
    }
    return data;
  };

  // Logout handler
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    setProfile(null);
  };

  // Update profile handler (change username or avatar later)
  const updateProfile = async (username, avatarFile) => {
    if (!session?.user) throw new Error('No active user session');
    const userId = session.user.id;
    
    let avatarUrl = profile?.avatar_url;
    
    if (avatarFile) {
      avatarUrl = await uploadAvatar(userId, avatarFile);
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        username,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) throw error;
    
    await fetchProfile(userId);
  };

  const value = {
    session,
    profile,
    loading,
    login,
    register,
    logout,
    updateProfile,
    refreshProfile: () => session?.user && fetchProfile(session.user.id)
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};
