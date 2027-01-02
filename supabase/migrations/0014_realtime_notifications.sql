-- JUET Connect — Migration 0014: Enable Realtime on notifications table
-- Allows the Android app to display instant Capacitor LocalNotifications banners
-- whenever a new notice, reply, reminder, or approval lands for the signed-in user.

do $$
begin
  alter publication supabase_realtime add table notifications;
exception when duplicate_object or undefined_object then null;
end $$;
