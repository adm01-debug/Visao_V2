/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Hook para gerenciar estado da Sidebar
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSidebarStatus, type SidebarStatus } from '@/hooks/useSidebarStatus';
import { useUserRole } from '@/hooks/useUserRole';
import { createSidebarCategories } from '../config/categories';
import type { NavCategory } from '../types';

const STORAGE_KEY = 'sidebar-collapsed';

/**
 * Item ativo = rota exata ou subrota dela. A barra final evita que `/alerts`
 * capture `/alerts-timeline` por prefixo de string.
 */
export const isNavPathActive = (currentPath: string, itemPath: string): boolean =>
  currentPath === itemPath ||
  (itemPath !== '/dashboard' && currentPath.startsWith(`${itemPath}/`));

export function useSidebarState() {
  const location = useLocation();
  const navigate = useNavigate();
  const sidebarStatus = useSidebarStatus();
  const { hasMinRole } = useUserRole();

  // Collapsed state with localStorage persistence
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    }
    return false;
  });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Generate categories with real data, filtered by user role
  const categories = useMemo(() => {
    const allCategories = createSidebarCategories(sidebarStatus);
    return allCategories
      .filter((cat) => !cat.minRole || hasMinRole(cat.minRole))
      .map((cat): NavCategory => ({
        ...cat,
        items: cat.items.filter((item) => !item.minRole || hasMinRole(item.minRole)),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [sidebarStatus, hasMinRole]);

  // Track which categories are expanded
  const [expandedCategories, setExpandedCategories] = useState<string[]>(() => {
    const defaultStatus: SidebarStatus = {
      unreadAlerts: 0,
      onlineCameras: 0,
      totalCameras: 0,
      activeRules: 0,
      totalRules: 0,
      registeredPersons: 0,
      activeZones: 0,
      openMaintenanceAlerts: 0,
      openMaintenanceCritical: 0,
      maintenanceAtCeiling: 0,
      collabUnread: 0,
      collabActionable: 0,
      collabCritical: 0,
      collabOldestAgeHours: null,
      isLoading: true,
    };
    const cats = createSidebarCategories(defaultStatus);
    const activeCategory = cats.find((cat) =>
      cat.items.some((item) => isNavPathActive(location.pathname, item.path))
    );
    return activeCategory ? [activeCategory.id] : ['monitoring'];
  });

  // Persist collapsed state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(collapsed));
  }, [collapsed]);

  // Auto-expand category containing active route on navigation
  useEffect(() => {
    const activeCategory = categories.find((cat) =>
      cat.items.some(
        (item) =>
          location.pathname === item.path ||
          (item.path !== '/dashboard' && location.pathname.startsWith(item.path))
      )
    );
    if (activeCategory && !expandedCategories.includes(activeCategory.id)) {
      setExpandedCategories((prev) => [...prev, activeCategory.id]);
    }
  }, [location.pathname, categories]);

  // Global Cmd+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        setCollapsed((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  const toggleCategory = useCallback((categoryId: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId]
    );
  }, []);

  const isCategoryExpanded = useCallback(
    (categoryId: string) => expandedCategories.includes(categoryId),
    [expandedCategories]
  );

  const isItemActive = useCallback(
    (path: string) => isNavPathActive(location.pathname, path),
    [location.pathname]
  );

  const handleNavigate = useCallback(
    (path: string) => {
      navigate(path);
      setMobileOpen(false);
    },
    [navigate]
  );

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return {
    // State
    collapsed,
    mobileOpen,
    searchOpen,
    categories,
    expandedCategories,
    sidebarStatus,

    // Setters
    setCollapsed,
    setMobileOpen,
    setSearchOpen,

    // Actions
    toggleCollapsed,
    toggleCategory,
    isCategoryExpanded,
    isItemActive,
    handleNavigate,
    closeMobile,
  };
}

export type UseSidebarStateReturn = ReturnType<typeof useSidebarState>;
