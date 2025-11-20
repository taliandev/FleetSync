import { create } from 'zustand';
import { api } from '@/lib/api';

interface NotificationStore {
	// State
	unreadCount: number;
	lastFetchTime: number;
	
	// Actions
	setUnreadCount: (count: number) => void;
	decrementUnread: () => void;
	markAllAsRead: () => void;
	fetchUnreadCount: () => Promise<void>;
	startPolling: () => void;
	stopPolling: () => void;
	
	// Internal
	pollInterval: ReturnType<typeof setInterval> | null;
	setPollInterval: (interval: ReturnType<typeof setInterval> | null) => void;
}

export const useNotifications = create<NotificationStore>((set, get) => ({
	// Initial state
	unreadCount: 0,
	lastFetchTime: 0,
	pollInterval: null,
	
	// Actions
	setUnreadCount: (count: number) => set({ unreadCount: count, lastFetchTime: Date.now() }),
	
	decrementUnread: () => set((state) => ({ 
		unreadCount: Math.max(0, state.unreadCount - 1) 
	})),
	
	markAllAsRead: () => set({ unreadCount: 0 }),
	
	fetchUnreadCount: async () => {
		try {
			const notifications = await api.getNotifications();
			const count = notifications.filter((n: any) => !n.read).length;
			get().setUnreadCount(count);
		} catch (error) {
			console.error('Failed to fetch unread count:', error);
		}
	},
	
	startPolling: () => {
		const { pollInterval, fetchUnreadCount } = get();
		
		// Don't start if already polling
		if (pollInterval) return;
		
		// Initial fetch
		fetchUnreadCount();
		
		// Start polling every 30 seconds
		const interval = setInterval(() => {
			fetchUnreadCount();
		}, 30000);
		
		set({ pollInterval: interval });
	},
	
	stopPolling: () => {
		const { pollInterval } = get();
		if (pollInterval) {
			clearInterval(pollInterval);
			set({ pollInterval: null });
		}
	},
	
	// Internal setter
	setPollInterval: (interval: ReturnType<typeof setInterval> | null) => set({ pollInterval: interval }),
}));
