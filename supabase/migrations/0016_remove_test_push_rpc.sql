-- JUET Connect — Migration 0016: Remove test-only RPC for production release
drop function if exists public.send_test_push_self();
