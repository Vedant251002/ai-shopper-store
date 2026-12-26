"use client";
// Small browser-side stores kept in localStorage: the cart, the compare list
// and the AI-shopper conversation. Prices are never stored here.
import { useSyncExternalStore } from "react";

type Listener = () => void;

function createStore<T>(key: string, fallback: T) {
  const listeners = new Set<Listener>();
  let cache: T | null = null;
  let raw: string | null = null;

  function read(): T {
    if (typeof window === "undefined") return fallback;
    const now = window.localStorage.getItem(key);
    if (cache !== null && now === raw) return cache;
    raw = now;
    try {
      cache = now ? (JSON.parse(now) as T) : fallback;
    } catch {
      cache = fallback;
    }
    return cache;
  }
  function write(value: T) {
    window.localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((l) => l());
  }
  function subscribe(l: Listener) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => e.key === key && l();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  }
  function useValue() {
    return useSyncExternalStore(subscribe, read, () => fallback);
  }
  return { read, write, useValue };
}

// ---------------------------------------------------------------- cart
export interface CartItem {
  variantId: number;
  quantity: number;
}
const EMPTY_CART: CartItem[] = [];
const cartStore = createStore<CartItem[]>("tb_cart", EMPTY_CART);
export const useCart = cartStore.useValue;
export const readCart = cartStore.read;

export function addToCart(variantId: number, quantity = 1) {
  const items = [...cartStore.read()];
  const i = items.findIndex((x) => x.variantId === variantId);
  if (i >= 0) items[i] = { variantId, quantity: Math.min(20, items[i].quantity + quantity) };
  else items.push({ variantId, quantity: Math.min(20, quantity) });
  cartStore.write(items);
  window.dispatchEvent(new CustomEvent("tb:added"));
}
export function setCartQuantity(variantId: number, quantity: number) {
  const items = cartStore.read().map((x) => (x.variantId === variantId ? { ...x, quantity: Math.max(1, Math.min(20, quantity)) } : x));
  cartStore.write(items);
}
export function removeFromCart(variantId: number) {
  cartStore.write(cartStore.read().filter((x) => x.variantId !== variantId));
}
export function clearCart() {
  cartStore.write([]);
}

// ---------------------------------------------------------------- compare
const EMPTY_COMPARE: string[] = [];
const compareStore = createStore<string[]>("tb_compare", EMPTY_COMPARE);
export const useCompare = compareStore.useValue;
export function toggleCompare(slug: string) {
  const list = compareStore.read();
  if (list.includes(slug)) compareStore.write(list.filter((s) => s !== slug));
  else compareStore.write([...list, slug].slice(-3));
}
export function setCompare(slugs: string[]) {
  compareStore.write(slugs.slice(0, 3));
}

// ---------------------------------------------------------------- AI shopper
export interface ChatCard {
  productId: number;
  variantId: number;
  slug: string;
  name: string;
  variantLabel: string;
  image: string;
  priceCents: number;
  rating: number;
  reason: string;
}
export interface ChatCompare {
  products: { name: string; slug: string }[];
  rows: { key: string; label: string; values: string[]; best: number | null }[];
}
export interface ChatOrder {
  number: string;
  status: string;
  totalCents: number;
  items: string[];
}
export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  cards?: ChatCard[];
  chips?: string[];
  compare?: ChatCompare;
  order?: ChatOrder;
}
export interface ChatState {
  sessionId: string | null;
  context: unknown;
  messages: ChatMessage[];
}
const EMPTY_CHAT: ChatState = { sessionId: null, context: {}, messages: [] };
const chatStore = createStore<ChatState>("tb_chat", EMPTY_CHAT);
export const useChat = chatStore.useValue;
export const readChat = chatStore.read;
export const writeChat = chatStore.write;
export function resetChat() {
  chatStore.write(EMPTY_CHAT);
}
