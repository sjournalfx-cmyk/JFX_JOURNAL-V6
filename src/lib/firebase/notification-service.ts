// MIGRATED TO LOCALSTORAGE - This file now re-exports localStorage services
export {
  createNotification,
  updateNotificationAsRead,
  markAllNotificationsAsRead,
  getUserNotificationsQuery,
  deleteNotification,
} from '@/lib/storage/notification-storage-service';
