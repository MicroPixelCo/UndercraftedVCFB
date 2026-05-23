import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { soundManager } from '../lib/sounds';
import { Button } from './Button';
import { Item, PlayerInventory, InventoryItem } from '../types/database';

interface InventoryProps {
  inventory: PlayerInventory;
  items: Item[];
  onClose: () => void;
  onSelectItem: (item: InventoryItem | null) => void;
}

export function Inventory({ inventory, items, onClose, onSelectItem }: InventoryProps) {
  const [localInventory, setLocalInventory] = useState(inventory);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [hoveredItem, setHoveredItem] = useState<Item | null>(null);

  useEffect(() => {
    soundManager.playInventoryOpen();
    return () => soundManager.playInventoryClose();
  }, []);

  useEffect(() => {
    setLocalInventory(inventory);
  }, [inventory]);

  const getItemById = (id: string) => items.find(i => i.id === id);

  const getItemAtSlot = (slot: number): InventoryItem | undefined => {
    return localInventory.items.find(i => i.slot === slot);
  };

  const moveItem = async (fromSlot: number, toSlot: number) => {
    const fromItem = getItemAtSlot(fromSlot);
    const toItem = getItemAtSlot(toSlot);

    if (!fromItem) return;

    let newItems = [...localInventory.items];

    if (toItem && toItem.item_id === fromItem.item_id) {
      const item = getItemById(fromItem.item_id);
      if (item && fromItem.quantity + toItem.quantity <= item.max_stack) {
        newItems = newItems.map(i => {
          if (i.slot === toSlot) {
            return { ...i, quantity: i.quantity + fromItem.quantity };
          }
          if (i.slot === fromSlot) {
            return { ...i, quantity: 0 };
          }
          return i;
        });
        newItems = newItems.filter(i => i.quantity > 0);
      } else {
        newItems = newItems.map(i => {
          if (i.slot === toSlot) {
            return { ...i, slot: fromSlot };
          }
          if (i.slot === fromSlot) {
            return { ...i, slot: toSlot };
          }
          return i;
        });
      }
    } else {
      newItems = newItems.map(i => {
        if (i.slot === toSlot) {
          return { ...i, slot: fromSlot };
        }
        if (i.slot === fromSlot) {
          return { ...i, slot: toSlot };
        }
        return i;
      });
    }

    const { data } = await supabase
      .from('player_inventory')
      .update({ items: newItems })
      .eq('id', localInventory.id)
      .select()
      .single();

    if (data) {
      setLocalInventory(data);
      soundManager.playButtonClick();
    }
  };

  const dropItem = async (slot: number) => {
    const item = getItemAtSlot(slot);
    if (!item) return;

    const newItems = localInventory.items.filter(i => i.slot !== slot);

    const { data } = await supabase
      .from('player_inventory')
      .update({ items: newItems })
      .eq('id', localInventory.id)
      .select()
      .single();

    if (data) {
      setLocalInventory(data);
      soundManager.playDrop();
      onSelectItem(null);
    }
  };

  const handleSlotClick = (slot: number) => {
    if (selectedSlot !== null) {
      moveItem(selectedSlot, slot);
      setSelectedSlot(null);
    } else if (getItemAtSlot(slot)) {
      setSelectedSlot(slot);
    }
  };

  const handleSlotRightClick = (e: React.MouseEvent, slot: number) => {
    e.preventDefault();
    dropItem(slot);
  };

  const selectForHotbar = (slot: number) => {
    const item = getItemAtSlot(slot);
    if (item) {
      onSelectItem(item);
      onClose();
    }
  };

  const slots: number[] = Array.from({ length: 36 }, (_, i) => i);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-stone-800 border-4 border-b-8 border-stone-600 rounded-none p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2
            className="text-2xl font-bold text-stone-100"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            Inventory
          </h2>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="relative">
          <div className="grid grid-cols-9 gap-1 mb-4">
            {slots.slice(0, 27).map((slot) => {
              const invItem = getItemAtSlot(slot);
              const item = invItem ? getItemById(invItem.item_id) : null;
              const isSelected = selectedSlot === slot;

              return (
                <button
                  key={slot}
                  className={`w-12 h-12 bg-stone-900 border-2 flex items-center justify-center relative
                    ${isSelected ? 'border-amber-500 bg-amber-900/30' : 'border-stone-600'}
                    hover:border-stone-400 transition-colors`}
                  onMouseEnter={() => item && setHoveredItem(item)}
                  onMouseLeave={() => setHoveredItem(null)}
                  onClick={() => handleSlotClick(slot)}
                  onContextMenu={(e) => handleSlotRightClick(e, slot)}
                  onDoubleClick={() => selectForHotbar(slot)}
                >
                  {item && (
                    <>
                      <span className="text-2xl">{getItemEmoji(item.icon)}</span>
                      {invItem && invItem.quantity > 1 && (
                        <span
                          className="absolute bottom-0.5 right-1 text-stone-200"
                          style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
                        >
                          {invItem.quantity}
                        </span>
                      )}
                      <div
                        className={`absolute inset-0 border-2 transition-colors
                          ${item.rarity === 'rare' ? 'border-cyan-400' : ''}
                          ${item.rarity === 'epic' ? 'border-purple-400' : ''}
                          ${item.rarity === 'uncommon' ? 'border-emerald-400' : 'transparent'}`}
                      />
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t-2 border-stone-600 mb-4" />

          <div className="grid grid-cols-9 gap-1">
            {slots.slice(27, 36).map((slot) => {
              const invItem = getItemAtSlot(slot);
              const item = invItem ? getItemById(invItem.item_id) : null;
              const isSelected = selectedSlot === slot;
              const isHotbarSelected = slot === localInventory.hotbar_selected;

              return (
                <button
                  key={slot}
                  className={`w-12 h-12 bg-stone-900 border-2 flex items-center justify-center relative
                    ${isSelected ? 'border-amber-500 bg-amber-900/30' : 'border-stone-600'}
                    ${isHotbarSelected ? 'border-b-4 border-emerald-500' : ''}
                    hover:border-stone-400 transition-colors`}
                  onMouseEnter={() => item && setHoveredItem(item)}
                  onMouseLeave={() => setHoveredItem(null)}
                  onClick={() => handleSlotClick(slot)}
                  onContextMenu={(e) => handleSlotRightClick(e, slot)}
                  onDoubleClick={() => selectForHotbar(slot)}
                >
                  {item && (
                    <>
                      <span className="text-2xl">{getItemEmoji(item.icon)}</span>
                      {invItem && invItem.quantity > 1 && (
                        <span
                          className="absolute bottom-0.5 right-1 text-stone-200"
                          style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
                        >
                          {invItem.quantity}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {hoveredItem && (
            <div className="absolute -right-48 top-0 w-44 bg-stone-900 border-2 border-stone-500 p-3">
              <p
                className={`text-sm mb-2
                  ${hoveredItem.rarity === 'rare' ? 'text-cyan-400' : ''}
                  ${hoveredItem.rarity === 'epic' ? 'text-purple-400' : ''}
                  ${hoveredItem.rarity === 'uncommon' ? 'text-emerald-400' : 'text-stone-200'}`}
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '10px' }}
              >
                {hoveredItem.name}
              </p>
              <p
                className="text-stone-400 mb-2"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '8px' }}
              >
                {hoveredItem.description}
              </p>
              <p
                className="text-stone-500"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}
              >
                Max Stack: {hoveredItem.max_stack}
              </p>
              <div className="border-t border-stone-600 my-2" />
              <p
                className="text-amber-400"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}
              >
                Left-click: Select/Move
              </p>
              <p
                className="text-amber-400"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}
              >
                Right-click: Drop
              </p>
              <p
                className="text-amber-400"
                style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '7px' }}
              >
                Double-click: Equip
              </p>
            </div>
          )}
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
