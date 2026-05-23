export interface Profile {
  id: string;
  nickname: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface World {
  id: string;
  user_id: string;
  name: string;
  seed: string;
  world_data: Record<string, unknown>;
  created_at: string;
  last_played: string;
}

export interface Settings {
  id: string;
  user_id: string;
  render_distance: number;
  mouse_sensitivity: number;
  sound_volume: number;
  music_volume: number;
  vsync: boolean;
  fullscreen: boolean;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  icon: string;
  max_stack: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic';
}

export interface Block {
  id: string;
  name: string;
  hardness: number;
  drop_item_id: string | null;
  requires_tool: string | null;
}

export interface RecipeIngredient {
  item_id?: string;
  item_name?: string;
  quantity: number;
}

export interface Recipe {
  id: string;
  result_item_id: string;
  result_quantity: number;
  ingredients: RecipeIngredient[];
  crafting_time: number;
}

export interface InventoryItem {
  item_id: string;
  quantity: number;
  slot: number;
}

export interface PlayerInventory {
  id: string;
  user_id: string;
  world_id: string;
  items: InventoryItem[];
  hotbar_selected: number;
}
