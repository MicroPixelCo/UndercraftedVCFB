import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { soundManager } from '../lib/sounds';
import { Button } from './Button';
import { World, Item, Recipe, InventoryItem, PlayerInventory, Block } from '../types/database';
import { Inventory } from './Inventory';
import { CraftingMenu } from './CraftingMenu';

interface SurvivalGameProps {
  world: World;
  onClose: () => void;
}

export function SurvivalGame({ world, onClose }: SurvivalGameProps) {
  const { user, settings } = useAuth();
  const [inventory, setInventory] = useState<PlayerInventory | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInventory, setShowInventory] = useState(false);
  const [showCrafting, setShowCrafting] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [breakingBlock, setBreakingBlock] = useState<{
    block: Block;
    progress: number;
    startTime: number;
  } | null>(null);

  useEffect(() => {
    soundManager.setVolumes(
      1.0,
      settings?.sound_volume ?? 1.0,
      settings?.music_volume ?? 0.7
    );
  }, [settings]);

  useEffect(() => {
    if (user && world) {
      loadGameData();
    }
  }, [user, world]);

  const loadGameData = async () => {
    setLoading(true);

    const [itemsRes, recipesRes, blocksRes, inventoryRes] = await Promise.all([
      supabase.from('items').select('*'),
      supabase.from('recipes').select('*'),
      supabase.from('blocks').select('*'),
      supabase
        .from('player_inventory')
        .select('*')
        .eq('user_id', user!.id)
        .eq('world_id', world.id)
        .maybeSingle(),
    ]);

    if (itemsRes.data) setItems(itemsRes.data);
    if (recipesRes.data) setRecipes(recipesRes.data);
    if (blocksRes.data) setBlocks(blocksRes.data);

    if (inventoryRes.data) {
      setInventory(inventoryRes.data);
    } else {
      const { data: newInventory } = await supabase
        .from('player_inventory')
        .insert({
          user_id: user!.id,
          world_id: world.id,
          items: [],
          hotbar_selected: 0,
        })
        .select()
        .single();
      setInventory(newInventory);
    }

    setLoading(false);
  };

  const getItemById = useCallback((id: string) => items.find(i => i.id === id), [items]);

  const addToInventory = async (itemId: string, quantity: number = 1) => {
    if (!inventory) return;

    const existingItem = inventory.items.find(i => i.item_id === itemId);
    const item = getItemById(itemId);
    if (!item) return;

    let newItems: InventoryItem[];

    if (existingItem) {
      const newQuantity = Math.min(existingItem.quantity + quantity, item.max_stack);
      newItems = inventory.items.map(i =>
        i.item_id === itemId ? { ...i, quantity: newQuantity } : i
      );
    } else {
      const emptySlot = findEmptySlot(inventory.items);
      if (emptySlot === -1) {
        soundManager.playError();
        return;
      }
      newItems = [...inventory.items, { item_id: itemId, quantity, slot: emptySlot }];
    }

    const { data } = await supabase
      .from('player_inventory')
      .update({ items: newItems })
      .eq('id', inventory.id)
      .select()
      .single();

    if (data) {
      setInventory(data);
      soundManager.playPickup();
    }
  };

  const removeFromInventory = async (itemId: string, quantity: number = 1) => {
    if (!inventory) return;

    const existingItem = inventory.items.find(i => i.item_id === itemId);
    if (!existingItem) return;

    let newItems: InventoryItem[];

    if (existingItem.quantity <= quantity) {
      newItems = inventory.items.filter(i => i.item_id !== itemId);
    } else {
      newItems = inventory.items.map(i =>
        i.item_id === itemId ? { ...i, quantity: i.quantity - quantity } : i
      );
    }

    const { data } = await supabase
      .from('player_inventory')
      .update({ items: newItems })
      .eq('id', inventory.id)
      .select()
      .single();

    if (data) {
      setInventory(data);
    }
  };

  const findEmptySlot = (items: InventoryItem[]): number => {
    const usedSlots = new Set(items.map(i => i.slot));
    for (let i = 0; i < 36; i++) {
      if (!usedSlots.has(i)) return i;
    }
    return -1;
  };

  const startBreaking = (block: Block) => {
    const toolItem = selectedItem ? getItemById(selectedItem.item_id) : null;
    const isCorrectTool = !block.requires_tool ||
      (toolItem?.icon === block.requires_tool);

    const hardness = isCorrectTool ? block.hardness : block.hardness * 2;

    setBreakingBlock({
      block,
      progress: 0,
      startTime: Date.now(),
    });

    let startTime = Date.now();
    const breakTime = hardness * 1000;

    const breakInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / breakTime, 1);

      if (progress < 1) {
        setBreakingBlock(prev => prev ? { ...prev, progress } : null);
        if (progress > 0.2 && progress < 0.99) {
          soundManager.playBlockHit(progress);
        }
      } else {
        clearInterval(breakInterval);
        completeBreaking(block);
      }
    }, 50);

    const handleMouseUp = () => {
      clearInterval(breakInterval);
      setBreakingBlock(null);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mouseup', handleMouseUp);
  };

  const completeBreaking = async (block: Block) => {
    soundManager.playBlockBreak();
    setBreakingBlock(null);

    if (block.drop_item_id) {
      await addToInventory(block.drop_item_id, 1);
    }
  };

  const craft = async (recipe: Recipe) => {
    if (!inventory) return;

    for (const ingredient of recipe.ingredients) {
      const itemId = ingredient.item_id ||
        items.find(i => i.name === ingredient.item_name)?.id;
      if (!itemId) continue;

      const invItem = inventory.items.find(i => i.item_id === itemId);
      if (!invItem || invItem.quantity < ingredient.quantity) {
        soundManager.playError();
        return;
      }
    }

    for (const ingredient of recipe.ingredients) {
      const itemId = ingredient.item_id ||
        items.find(i => i.name === ingredient.item_name)?.id;
      if (itemId) {
        await removeFromInventory(itemId, ingredient.quantity);
      }
    }

    await addToInventory(recipe.result_item_id, recipe.result_quantity);
    soundManager.playCraft();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-stone-900 flex items-center justify-center z-50">
        <div className="text-stone-300" style={{ fontFamily: "'Press Start 2P', monospace" }}>
          Loading world...
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-sky-400 to-sky-600 z-40">
      <div className="absolute inset-0 bg-gradient-to-t from-stone-800 via-stone-600 to-stone-500 opacity-90"
        style={{ clipPath: 'inset(70% 0 0 0)' }}
      />

      <div className="absolute top-4 left-4 flex gap-2">
        <Button size="sm" variant="danger" onClick={onClose}>
          Exit World
        </Button>
      </div>

      <div className="absolute top-4 right-4 flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => setShowInventory(true)}>
          Inventory (E)
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setShowCrafting(true)}>
          Crafting (C)
        </Button>
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
        <div className="bg-stone-900/80 border-4 border-stone-700 p-2 flex gap-2">
          {inventory?.items.filter(i => i.slot < 9).map((invItem) => {
            const item = getItemById(invItem.item_id);
            return (
              <div
                key={invItem.slot}
                className={`w-12 h-12 bg-stone-800 border-2 flex items-center justify-center relative cursor-pointer
                  ${invItem.slot === inventory.hotbar_selected ? 'border-amber-500' : 'border-stone-600'}
                  hover:border-stone-400 transition-colors`}
                onClick={() => setSelectedItem(invItem)}
              >
                {item && (
                  <>
                    <span className="text-2xl">{getItemEmoji(item.icon)}</span>
                    {invItem.quantity > 1 && (
                      <span
                        className="absolute bottom-0 right-1 text-stone-200 text-xs"
                        style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
                      >
                        {invItem.quantity}
                      </span>
                    )}
                  </>
                )}
              </div>
            );
          })}
          {[...Array(9 - inventory?.items.filter(i => i.slot < 9).length || 0)].map((_, i) => (
            <div
              key={`empty-${i}`}
              className="w-12 h-12 bg-stone-800 border-2 border-stone-600"
            />
          ))}
        </div>
      </div>

      {selectedItem && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 text-center">
          <p className="text-white" style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}>
            Selected: {getItemById(selectedItem.item_id)?.name}
          </p>
        </div>
      )}

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="grid grid-cols-4 gap-4">
          {blocks.slice(0, 8).map((block) => (
            <button
              key={block.id}
              className={`w-20 h-20 bg-stone-700/80 border-4 flex items-center justify-center relative
                ${breakingBlock?.block.id === block.id ? 'border-amber-500' : 'border-stone-600'}
                hover:border-stone-400 active:border-b-2 active:translate-y-0.5 transition-all`}
              onMouseDown={() => startBreaking(block)}
            >
              <span className="text-3xl">{getBlockEmoji(block.name)}</span>
              {breakingBlock?.block.id === block.id && (
                <div
                  className="absolute bottom-0 left-0 h-1 bg-amber-500 transition-all"
                  style={{ width: `${breakingBlock.progress * 100}%` }}
                />
              )}
              <span
                className="absolute -bottom-6 text-stone-300 text-center w-full"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
              >
                {block.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {breakingBlock && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-16">
          <div className="bg-stone-900/80 border-2 border-stone-600 px-4 py-2">
            <div
              className="text-stone-200"
              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
            >
              Breaking: {breakingBlock.block.name} ({Math.round(breakingBlock.progress * 100)}%)
            </div>
          </div>
        </div>
      )}

      {showInventory && inventory && (
        <Inventory
          inventory={inventory}
          items={items}
          onClose={() => setShowInventory(false)}
          onSelectItem={setSelectedItem}
        />
      )}

      {showCrafting && (
        <CraftingMenu
          recipes={recipes}
          items={items}
          inventory={inventory}
          onCraft={craft}
          onClose={() => setShowCrafting(false)}
        />
      )}
    </div>
  );
}

function getItemEmoji(icon: string): string {
  const emojis: Record<string, string> = {
    cube: '📦',
    ingot: '🔩',
    diamond: '💎',
    stick: '🥢',
    pickaxe: '⛏️',
    sword: '⚔️',
    table: '🪵',
    furnace: '🔥',
  };
  return emojis[icon] || '📦';
}

function getBlockEmoji(name: string): string {
  const emojis: Record<string, string> = {
    'Dirt': '🟫',
    'Stone': '⬜',
    'Wood': '🪵',
    'Iron Ore': '🔩',
    'Diamond': '💎',
  };
  return emojis[name] || '🟫';
}
