import { useState } from 'react';
import { soundManager } from '../lib/sounds';
import { Button } from './Button';
import { Item, Recipe, PlayerInventory } from '../types/database';

interface CraftingMenuProps {
  recipes: Recipe[];
  items: Item[];
  inventory: PlayerInventory | null;
  onCraft: (recipe: Recipe) => void;
  onClose: () => void;
}

export function CraftingMenu({ recipes, items, inventory, onCraft, onClose }: CraftingMenuProps) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  const getItemById = (id: string) => items.find(i => i.id === id);

  const canCraft = (recipe: Recipe): boolean => {
    if (!inventory) return false;

    for (const ingredient of recipe.ingredients) {
      const itemId = ingredient.item_id ||
        items.find(i => i.name === ingredient.item_name)?.id;
      if (!itemId) continue;

      const invItem = inventory.items.find(i => i.item_id === itemId);
      if (!invItem || invItem.quantity < ingredient.quantity) {
        return false;
      }
    }
    return true;
  };

  const handleCraft = (recipe: Recipe) => {
    onCraft(recipe);
  };

  const getIngredientName = (ingredient: { item_id?: string; item_name?: string; quantity: number }): string => {
    if (ingredient.item_name) return ingredient.item_name;
    if (ingredient.item_id) {
      const item = getItemById(ingredient.item_id);
      return item?.name || 'Unknown';
    }
    return 'Unknown';
  };

  const getItemCount = (itemId: string): number => {
    if (!inventory) return 0;
    const invItem = inventory.items.find(i => i.item_id === itemId);
    return invItem?.quantity || 0;
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'rare': return 'text-cyan-400 border-cyan-400';
      case 'epic': return 'text-purple-400 border-purple-400';
      case 'uncommon': return 'text-emerald-400 border-emerald-400';
      default: return 'text-stone-200 border-stone-600';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-stone-800 border-4 border-b-8 border-stone-600 rounded-none p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2
            className="text-2xl font-bold text-stone-100"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Crafting
          </h2>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="flex gap-6">
          <div className="flex-1 overflow-y-auto max-h-[60vh] pr-2">
            <div className="space-y-2">
              {recipes.map((recipe) => {
                const resultItem = getItemById(recipe.result_item_id);
                if (!resultItem) return null;

                const hasResources = canCraft(recipe);
                const isSelected = selectedRecipe?.id === recipe.id;

                return (
                  <button
                    key={recipe.id}
                    className={`w-full p-3 border-2 text-left transition-colors flex items-center gap-3
                      ${isSelected ? 'border-amber-500 bg-amber-900/30' : 'border-stone-600'}
                      ${hasResources ? 'hover:border-stone-400' : 'opacity-50'}
                      bg-stone-900`}
                    onClick={() => setSelectedRecipe(recipe)}
                    disabled={!hasResources}
                  >
                    <span className="text-3xl">{getItemEmoji(resultItem.icon)}</span>
                    <div className="flex-1">
                      <p
                        className={`${getRarityColor(resultItem.rarity).split(' ')[0]} mb-1`}
                        style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
                      >
                        {resultItem.name}
                      </p>
                      <p
                        className="text-stone-400"
                        style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
                      >
                        x{recipe.result_quantity}
                      </p>
                    </div>
                    <div
                      className={`w-3 h-3 rounded-full border-2
                        ${hasResources ? 'bg-emerald-500 border-emerald-600' : 'bg-red-500 border-red-600'}`}
                    />
                  </button>
                );
              })}

              {recipes.length === 0 && (
                <div
                  className="text-center text-stone-400 py-8"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
                >
                  No recipes available
                </div>
              )}
            </div>
          </div>

          <div className="w-64 bg-stone-900 border-2 border-stone-600 p-4">
            {selectedRecipe ? (
              <>
                <div className="text-center mb-6">
                  <span className="text-5xl">{getItemEmoji(getItemById(selectedRecipe.result_item_id)?.icon || 'cube')}</span>
                  <p
                    className="text-stone-200 mt-2"
                    style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '12px' }}
                  >
                    {getItemById(selectedRecipe.result_item_id)?.name}
                  </p>
                  <p
                    className="text-stone-400"
                    style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                  >
                    Result: x{selectedRecipe.result_quantity}
                  </p>
                </div>

                <div className="border-t border-stone-600 mb-4 pt-4">
                  <p
                    className="text-stone-300 mb-3"
                    style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                  >
                    Ingredients:
                  </p>
                  <div className="space-y-2">
                    {selectedRecipe.ingredients.map((ingredient, idx) => {
                      const itemId = ingredient.item_id ||
                        items.find(i => i.name === ingredient.item_name)?.id;
                      const item = itemId ? getItemById(itemId) : null;
                      const haveCount = itemId ? getItemCount(itemId) : 0;
                      const hasEnough = haveCount >= ingredient.quantity;

                      return (
                        <div key={idx} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{getItemEmoji(item?.icon || 'cube')}</span>
                            <span
                              className="text-stone-400"
                              style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                            >
                              {getIngredientName(ingredient)}
                            </span>
                          </div>
                          <span
                            className={`${hasEnough ? 'text-emerald-400' : 'text-red-400'}`}
                            style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
                          >
                            {haveCount}/{ingredient.quantity}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {selectedRecipe.crafting_time > 0 && (
                  <p
                    className="text-amber-400 mb-4 text-center"
                    style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
                  >
                    Crafting time: {selectedRecipe.crafting_time}s
                  </p>
                )}

                <Button
                  fullWidth
                  onClick={() => handleCraft(selectedRecipe)}
                  disabled={!canCraft(selectedRecipe)}
                >
                  Craft
                </Button>
              </>
            ) : (
              <div
                className="h-full flex items-center justify-center text-stone-500 text-center"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
              >
                Select a recipe to view details
              </div>
            )}
          </div>
        </div>
      </div>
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
