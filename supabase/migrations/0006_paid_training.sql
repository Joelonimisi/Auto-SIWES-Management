-- 0006_paid_training.sql
-- Paid training category (approved by Joel 2027-01-01).
--
-- Trust rule: students never pay for a PLACEMENT. A verified training
-- organisation may instead list a paid TRAINING programme, but only with
-- the total fee stated upfront on the listing, clearly labelled as paid
-- training, with no charges beyond that stated total. SIWES Manager does
-- not collect the payment.
--
-- The check constraint below makes the two shapes mutually exclusive at
-- the database level, so a placement can never quietly carry a fee and a
-- training listing can never hide its price:
--   listing_type = 'placement'  =>  training_fee_amount IS NULL
--   listing_type = 'training'   =>  training_fee_amount > 0 (total, naira)
--
-- Safe to re-run: columns are added only if missing and the constraint is
-- dropped/recreated. Existing rows default to free placements.
--
-- IMPORTANT: run this in the Supabase SQL editor BEFORE deploying the app
-- code that selects listing_type / training_fee_amount — PostgREST errors
-- on unknown columns, which would break placement listing pages.

alter table public.placements
  add column if not exists listing_type text not null default 'placement',
  add column if not exists training_fee_amount integer;

alter table public.placements
  drop constraint if exists placements_listing_type_check;
alter table public.placements
  add constraint placements_listing_type_check
  check (listing_type in ('placement', 'training'));

alter table public.placements
  drop constraint if exists placements_training_fee_check;
alter table public.placements
  add constraint placements_training_fee_check
  check (
    (listing_type = 'placement' and training_fee_amount is null)
    or (listing_type = 'training'
        and training_fee_amount is not null
        and training_fee_amount > 0)
  );

comment on column public.placements.listing_type is
  'placement = free SIWES placement (students never pay); training = paid training programme with total fee stated upfront.';
comment on column public.placements.training_fee_amount is
  'Total fee in naira a student pays the organisation for a training listing. Null for placements. No charges beyond this total are allowed.';
