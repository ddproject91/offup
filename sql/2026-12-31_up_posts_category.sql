-- UP content now groups into OFF-style category sections:
-- 온라인 브랜드 세일 / 온라인 타임 특가 / NEW 브랜드·NEW 상품 / 공동구매.
-- Run once in the Supabase SQL Editor.

alter table up_posts add column if not exists category text;
