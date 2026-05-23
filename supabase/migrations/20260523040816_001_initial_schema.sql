/*
  # Undercrafted Initial Database Schema

  Creates the core tables for user management and world storage.

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `nickname` (text, unique) - Unique display name for players
      - `email` (text) - Email address from auth
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `worlds`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `name` (text) - World name
      - `seed` (text) - World generation seed
      - `world_data` (jsonb) - Stored world state
      - `created_at` (timestamp)
      - `last_played` (timestamp)
    
    - `settings`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `render_distance` (integer, default 8)
      - `mouse_sensitivity` (real, default 0.5)
      - `sound_volume` (real, default 1.0)
      - `music_volume` (real, default 0.7)
      - `vsync` (boolean, default true)
      - `fullscreen` (boolean, default false)
  
  2. Security
    - Enable RLS on all tables
    - Policies ensure users can only access their own data
*/

-- Profiles table for user data
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname text UNIQUE NOT NULL,
  email text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Worlds table for singleplayer worlds
CREATE TABLE IF NOT EXISTS worlds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'New World',
  seed text NOT NULL DEFAULT '',
  world_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  last_played timestamptz DEFAULT now()
);

-- Settings table for user preferences
CREATE TABLE IF NOT EXISTS settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  render_distance integer DEFAULT 8,
  mouse_sensitivity real DEFAULT 0.5,
  sound_volume real DEFAULT 1.0,
  music_volume real DEFAULT 0.7,
  vsync boolean DEFAULT true,
  fullscreen boolean DEFAULT false
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE worlds ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" 
  ON profiles FOR SELECT 
  TO authenticated 
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE 
  TO authenticated 
  USING (auth.uid() = id) 
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
  ON profiles FOR INSERT 
  TO authenticated 
  WITH CHECK (auth.uid() = id);

-- Worlds policies
CREATE POLICY "Users can view own worlds" 
  ON worlds FOR SELECT 
  TO authenticated 
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own worlds" 
  ON worlds FOR INSERT 
  TO authenticated 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own worlds" 
  ON worlds FOR UPDATE 
  TO authenticated 
  USING (user_id = auth.uid()) 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own worlds" 
  ON worlds FOR DELETE 
  TO authenticated 
  USING (user_id = auth.uid());

-- Settings policies
CREATE POLICY "Users can view own settings" 
  ON settings FOR SELECT 
  TO authenticated 
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own settings" 
  ON settings FOR INSERT 
  TO authenticated 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own settings" 
  ON settings FOR UPDATE 
  TO authenticated 
  USING (user_id = auth.uid()) 
  WITH CHECK (user_id = auth.uid());

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_worlds_user_id ON worlds(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, nickname)
  VALUES (
    NEW.id, 
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nickname', 'Player_' || LEFT(NEW.id::text, 8))
  );
  
  INSERT INTO public.settings (user_id)
  VALUES (NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function when a user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
