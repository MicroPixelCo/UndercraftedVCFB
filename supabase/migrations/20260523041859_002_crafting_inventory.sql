/*
  # Crafting and Inventory System

  Adds tables for items, recipes, and player inventory.

  1. New Tables
    - `items`
      - `id` (uuid, primary key)
      - `name` (text) - Item name
      - `description` (text) - Item description
      - `icon` (text) - Icon identifier
      - `max_stack` (integer) - Maximum stack size
      - `rarity` (text) - Item rarity (common, uncommon, rare, epic)
    
    - `recipes`
      - `id` (uuid, primary key)
      - `result_item_id` (uuid, references items)
      - `result_quantity` (integer)
      - `ingredients` (jsonb) - Array of {item_id, quantity}
      - `crafting_time` (integer) - Time in seconds
    
    - `player_inventory`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `world_id` (uuid, references worlds)
      - `items` (jsonb) - Array of {item_id, quantity, slot}
      - `hotbar_selected` (integer) - Selected hotbar slot
    
    - `blocks`
      - `id` (uuid, primary key)
      - `name` (text)
      - `hardness` (real) - Time to break in seconds
      - `drop_item_id` (uuid, references items)
      - `requires_tool` (text) - Required tool type (null = any)

  2. Security
    - Enable RLS on all tables
    - Policies ensure users can only access their own inventory
*/

-- Items table
CREATE TABLE IF NOT EXISTS items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  icon text NOT NULL DEFAULT 'cube',
  max_stack integer DEFAULT 64,
  rarity text DEFAULT 'common' CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic'))
);

-- Blocks table
CREATE TABLE IF NOT EXISTS blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  hardness real DEFAULT 1.0,
  drop_item_id uuid REFERENCES items(id),
  requires_tool text
);

-- Recipes table
CREATE TABLE IF NOT EXISTS recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  result_item_id uuid NOT NULL REFERENCES items(id),
  result_quantity integer DEFAULT 1,
  ingredients jsonb NOT NULL DEFAULT '[]'::jsonb,
  crafting_time integer DEFAULT 0
);

-- Player inventory table
CREATE TABLE IF NOT EXISTS player_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  world_id uuid NOT NULL REFERENCES worlds(id) ON DELETE CASCADE,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  hotbar_selected integer DEFAULT 0,
  UNIQUE(user_id, world_id)
);

-- Enable RLS
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_inventory ENABLE ROW LEVEL SECURITY;

-- Items are readable by all authenticated users
CREATE POLICY "Items are viewable by authenticated users"
  ON items FOR SELECT
  TO authenticated
  USING (true);

-- Blocks are readable by all authenticated users
CREATE POLICY "Blocks are viewable by authenticated users"
  ON blocks FOR SELECT
  TO authenticated
  USING (true);

-- Recipes are readable by all authenticated users
CREATE POLICY "Recipes are viewable by authenticated users"
  ON recipes FOR SELECT
  TO authenticated
  USING (true);

-- Player inventory policies
CREATE POLICY "Users can view own inventory"
  ON player_inventory FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own inventory"
  ON player_inventory FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own inventory"
  ON player_inventory FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Insert default items
INSERT INTO items (name, description, icon, max_stack, rarity) VALUES
  ('Dirt', 'A basic building block', 'cube', 64, 'common'),
  ('Stone', 'Hard rock material', 'cube', 64, 'common'),
  ('Wood', 'Raw wood log', 'cube', 64, 'common'),
  ('Planks', 'Processed wood planks', 'cube', 64, 'common'),
  ('Iron Ore', 'Raw iron ore', 'cube', 64, 'uncommon'),
  ('Iron Ingot', 'Smelted iron', 'ingot', 64, 'uncommon'),
  ('Diamond', 'Precious gem', 'diamond', 64, 'rare'),
  ('Stick', 'Wooden stick for crafting', 'stick', 64, 'common'),
  ('Wooden Pickaxe', 'Basic mining tool', 'pickaxe', 1, 'common'),
  ('Stone Pickaxe', 'Better mining tool', 'pickaxe', 1, 'common'),
  ('Iron Pickaxe', 'Advanced mining tool', 'pickaxe', 1, 'uncommon'),
  ('Wooden Sword', 'Basic weapon', 'sword', 1, 'common'),
  ('Stone Sword', 'Better weapon', 'sword', 1, 'common'),
  ('Iron Sword', 'Advanced weapon', 'sword', 1, 'uncommon'),
  ('Crafting Table', 'For advanced crafting', 'table', 64, 'common'),
  ('Furnace', 'For smelting ores', 'furnace', 64, 'common')
ON CONFLICT DO NOTHING;

-- Insert default blocks
INSERT INTO blocks (name, hardness, requires_tool)
SELECT 'Dirt', 0.5, NULL
WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE name = 'Dirt');

INSERT INTO blocks (name, hardness, requires_tool)
SELECT 'Stone', 1.5, 'pickaxe'
WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE name = 'Stone');

INSERT INTO blocks (name, hardness, requires_tool)
SELECT 'Wood', 1.0, NULL
WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE name = 'Wood');

INSERT INTO blocks (name, hardness, requires_tool)
SELECT 'Iron Ore', 3.0, 'pickaxe'
WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE name = 'Iron Ore');

-- Insert default recipes
INSERT INTO recipes (result_item_id, result_quantity, ingredients, crafting_time)
SELECT 
  (SELECT id FROM items WHERE name = 'Planks'),
  4,
  '[{"item_name": "Wood", "quantity": 1}]'::jsonb,
  0
WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE result_item_id = (SELECT id FROM items WHERE name = 'Planks'));

INSERT INTO recipes (result_item_id, result_quantity, ingredients, crafting_time)
SELECT 
  (SELECT id FROM items WHERE name = 'Stick'),
  4,
  '[{"item_name": "Planks", "quantity": 2}]'::jsonb,
  0
WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE result_item_id = (SELECT id FROM items WHERE name = 'Stick'));

INSERT INTO recipes (result_item_id, result_quantity, ingredients, crafting_time)
SELECT 
  (SELECT id FROM items WHERE name = 'Crafting Table'),
  1,
  '[{"item_name": "Planks", "quantity": 4}]'::jsonb,
  0
WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE result_item_id = (SELECT id FROM items WHERE name = 'Crafting Table'));

INSERT INTO recipes (result_item_id, result_quantity, ingredients, crafting_time)
SELECT 
  (SELECT id FROM items WHERE name = 'Wooden Pickaxe'),
  1,
  '[{"item_name": "Planks", "quantity": 3}, {"item_name": "Stick", "quantity": 2}]'::jsonb,
  0
WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE result_item_id = (SELECT id FROM items WHERE name = 'Wooden Pickaxe'));

INSERT INTO recipes (result_item_id, result_quantity, ingredients, crafting_time)
SELECT 
  (SELECT id FROM items WHERE name = 'Wooden Sword'),
  1,
  '[{"item_name": "Planks", "quantity": 2}, {"item_name": "Stick", "quantity": 1}]'::jsonb,
  0
WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE result_item_id = (SELECT id FROM items WHERE name = 'Wooden Sword'));

INSERT INTO recipes (result_item_id, result_quantity, ingredients, crafting_time)
SELECT 
  (SELECT id FROM items WHERE name = 'Iron Ingot'),
  1,
  '[{"item_name": "Iron Ore", "quantity": 1}]'::jsonb,
  3
WHERE NOT EXISTS (SELECT 1 FROM recipes WHERE result_item_id = (SELECT id FROM items WHERE name = 'Iron Ingot'));

-- Create index
CREATE INDEX IF NOT EXISTS idx_player_inventory_user_world ON player_inventory(user_id, world_id);
