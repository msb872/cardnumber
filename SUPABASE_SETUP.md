# راه‌اندازی همگام‌سازی آنلاین کارت‌بانک

برنامه بدون Supabase هم کار می‌کند و اطلاعات را در مرورگر همان دستگاه نگه می‌دارد. برای همگام‌سازی امن بین دستگاه‌ها:

1. در Supabase یک پروژه بسازید.
2. در Project Settings → API، مقدار Project URL و کلید `anon` یا `publishable` را بردارید.
3. در برنامه وارد تنظیمات شوید و این دو مقدار را وارد کنید.
4. در SQL Editor اسکریپت زیر را اجرا کنید.
5. از تنظیمات برنامه «ورود / ارسال لینک ورود» را بزنید و ایمیل خود را تأیید کنید.
6. پس از ورود، «همگام‌سازی اکنون» را اجرا کنید.

## SQL

```sql
create table if not exists public.bank_cards (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  card_data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.bank_cards enable row level security;

create policy "Users can read their own cards"
on public.bank_cards for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert their own cards"
on public.bank_cards for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own cards"
on public.bank_cards for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own cards"
on public.bank_cards for delete
to authenticated
using (auth.uid() = user_id);
```

## نکات مهم

- هر کاربر فقط ردیف‌های متعلق به حساب خودش را می‌بیند.
- هرگز `service_role key` را در برنامه سمت کاربر قرار ندهید.
- در صورت استفاده از کارت‌های واقعی، دستگاه را قفل کنید و از ذخیره CVV2، رمز پویا، رمز دوم و تاریخ انقضا خودداری کنید.
- داده‌های محلی مرورگر رمزنگاری نشده‌اند؛ دسترسی فیزیکی به دستگاه یا پروفایل مرورگر ممکن است به آن‌ها دسترسی بدهد. برای اطلاعات حساس، از دستگاه شخصی و قفل صفحه استفاده کنید.
- همگام‌سازی فعلی، کارت‌های جدیدتر را بر اساس زمان آخرین ویرایش ادغام می‌کند؛ حذف کارت از یک دستگاه به‌صورت tombstone در دستگاه دیگر اعمال نمی‌شود. برای کاربرد چندکاربره یا داده‌های بسیار حساس، نسخه سروری کامل با مدیریت حذف و ثبت رویداد توصیه می‌شود.
