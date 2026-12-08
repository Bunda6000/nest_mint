-- Amounts are stored in hundredths of the user's currency (12.50 is 1250), so cents are allowed (ADR-039).
-- Every existing amount is multiplied by 100 and the columns become BIGINT, because the largest
-- allowed amounts no longer fit in 32 bits. The "_mkd" columns are renamed "_minor": they hold
-- whatever currency the user chose, not denars. Range checks are recreated with the bounds x 100.

ALTER TABLE "obligations" DROP CONSTRAINT "obligations_kind_fields_check";
ALTER TABLE "obligations" DROP CONSTRAINT "obligations_expected_amount_check";
ALTER TABLE "bills" DROP CONSTRAINT "bills_expected_amount_check";
ALTER TABLE "bills" DROP CONSTRAINT "bills_actual_amount_check";
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_amount_mkd_check";
ALTER TABLE "incomes" DROP CONSTRAINT "incomes_amount_mkd_check";
ALTER TABLE "loan_rate_changes" DROP CONSTRAINT "loan_rate_changes_payment_check";
ALTER TABLE "loan_extra_payments" DROP CONSTRAINT "loan_extra_payments_amount_check";
ALTER TABLE "balance_check_ins" DROP CONSTRAINT "balance_check_ins_closing_check";
ALTER TABLE "balance_check_ins" DROP CONSTRAINT "balance_check_ins_opening_check";
ALTER TABLE "savings_goals" DROP CONSTRAINT "savings_goals_target_check";
ALTER TABLE "savings_goals" DROP CONSTRAINT "savings_goals_monthly_check";
ALTER TABLE "goal_contributions" DROP CONSTRAINT "goal_contributions_amount_check";

ALTER TABLE "transactions" ALTER COLUMN "amount_mkd" TYPE BIGINT USING "amount_mkd"::bigint * 100;
ALTER TABLE "incomes" ALTER COLUMN "amount_mkd" TYPE BIGINT USING "amount_mkd"::bigint * 100;
ALTER TABLE "obligations"
  ALTER COLUMN "expected_amount_mkd" TYPE BIGINT USING "expected_amount_mkd"::bigint * 100,
  ALTER COLUMN "principal_mkd" TYPE BIGINT USING "principal_mkd"::bigint * 100,
  ALTER COLUMN "contract_total_mkd" TYPE BIGINT USING "contract_total_mkd"::bigint * 100,
  ALTER COLUMN "first_installment_mkd" TYPE BIGINT USING "first_installment_mkd"::bigint * 100;
ALTER TABLE "loan_rate_changes" ALTER COLUMN "monthly_payment_mkd" TYPE BIGINT USING "monthly_payment_mkd"::bigint * 100;
ALTER TABLE "loan_extra_payments" ALTER COLUMN "amount_mkd" TYPE BIGINT USING "amount_mkd"::bigint * 100;
ALTER TABLE "bills"
  ALTER COLUMN "expected_amount_mkd" TYPE BIGINT USING "expected_amount_mkd"::bigint * 100,
  ALTER COLUMN "actual_amount_mkd" TYPE BIGINT USING "actual_amount_mkd"::bigint * 100;
ALTER TABLE "balance_check_ins"
  ALTER COLUMN "closing_balance_mkd" TYPE BIGINT USING "closing_balance_mkd"::bigint * 100,
  ALTER COLUMN "opening_balance_mkd" TYPE BIGINT USING "opening_balance_mkd"::bigint * 100;
ALTER TABLE "savings_goals"
  ALTER COLUMN "target_mkd" TYPE BIGINT USING "target_mkd"::bigint * 100,
  ALTER COLUMN "monthly_mkd" TYPE BIGINT USING "monthly_mkd"::bigint * 100;
ALTER TABLE "goal_contributions" ALTER COLUMN "amount_mkd" TYPE BIGINT USING "amount_mkd"::bigint * 100;

ALTER TABLE "transactions" RENAME COLUMN "amount_mkd" TO "amount_minor";
ALTER TABLE "incomes" RENAME COLUMN "amount_mkd" TO "amount_minor";
ALTER TABLE "obligations" RENAME COLUMN "expected_amount_mkd" TO "expected_amount_minor";
ALTER TABLE "obligations" RENAME COLUMN "principal_mkd" TO "principal_minor";
ALTER TABLE "obligations" RENAME COLUMN "contract_total_mkd" TO "contract_total_minor";
ALTER TABLE "obligations" RENAME COLUMN "first_installment_mkd" TO "first_installment_minor";
ALTER TABLE "loan_rate_changes" RENAME COLUMN "monthly_payment_mkd" TO "monthly_payment_minor";
ALTER TABLE "loan_extra_payments" RENAME COLUMN "amount_mkd" TO "amount_minor";
ALTER TABLE "bills" RENAME COLUMN "expected_amount_mkd" TO "expected_amount_minor";
ALTER TABLE "bills" RENAME COLUMN "actual_amount_mkd" TO "actual_amount_minor";
ALTER TABLE "balance_check_ins" RENAME COLUMN "closing_balance_mkd" TO "closing_balance_minor";
ALTER TABLE "balance_check_ins" RENAME COLUMN "opening_balance_mkd" TO "opening_balance_minor";
ALTER TABLE "savings_goals" RENAME COLUMN "target_mkd" TO "target_minor";
ALTER TABLE "savings_goals" RENAME COLUMN "monthly_mkd" TO "monthly_minor";
ALTER TABLE "goal_contributions" RENAME COLUMN "amount_mkd" TO "amount_minor";

ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amount_check" CHECK ("amount_minor" >= 1 AND "amount_minor" <= 10000000000);
ALTER TABLE "incomes" ADD CONSTRAINT "incomes_amount_check" CHECK ("amount_minor" >= 1 AND "amount_minor" <= 10000000000);
ALTER TABLE "obligations" ADD CONSTRAINT "obligations_expected_amount_check" CHECK ("expected_amount_minor" >= 1 AND "expected_amount_minor" <= 10000000000);
ALTER TABLE "bills" ADD CONSTRAINT "bills_expected_amount_check" CHECK ("expected_amount_minor" >= 1 AND "expected_amount_minor" <= 10000000000);
ALTER TABLE "bills" ADD CONSTRAINT "bills_actual_amount_check" CHECK ("actual_amount_minor" IS NULL OR ("actual_amount_minor" >= 1 AND "actual_amount_minor" <= 10000000000));
ALTER TABLE "loan_rate_changes" ADD CONSTRAINT "loan_rate_changes_payment_check" CHECK ("monthly_payment_minor" BETWEEN 1 AND 10000000000);
ALTER TABLE "loan_extra_payments" ADD CONSTRAINT "loan_extra_payments_amount_check" CHECK ("amount_minor" BETWEEN 1 AND 100000000000);
ALTER TABLE "balance_check_ins" ADD CONSTRAINT "balance_check_ins_closing_check" CHECK ("closing_balance_minor" BETWEEN -100000000000 AND 100000000000);
ALTER TABLE "balance_check_ins" ADD CONSTRAINT "balance_check_ins_opening_check" CHECK ("opening_balance_minor" IS NULL OR "opening_balance_minor" BETWEEN -100000000000 AND 100000000000);
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_target_check" CHECK ("target_minor" IS NULL OR "target_minor" BETWEEN 1 AND 100000000000);
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_monthly_check" CHECK ("monthly_minor" IS NULL OR "monthly_minor" BETWEEN 1 AND 100000000000);
ALTER TABLE "goal_contributions" ADD CONSTRAINT "goal_contributions_amount_check" CHECK ("amount_minor" <> 0 AND "amount_minor" BETWEEN -100000000000 AND 100000000000);

ALTER TABLE "obligations" ADD CONSTRAINT "obligations_kind_fields_check" CHECK (
  ("kind" = 'bill'
      AND "loan_type" IS NULL AND "principal_minor" IS NULL AND "annual_rate_bp" IS NULL
      AND "contract_total_minor" IS NULL AND "first_installment_minor" IS NULL)
  OR ("kind" = 'loan'
      AND "loan_type" IS NOT NULL
      AND "principal_minor" BETWEEN 1 AND 100000000000
      AND "annual_rate_bp" BETWEEN 0 AND 10000
      AND "payee" IS NOT NULL
      AND "end_month" IS NOT NULL
      AND "recurrence" = 'monthly'
      AND "contract_total_minor" IS NULL AND "first_installment_minor" IS NULL)
  OR ("kind" = 'installment'
      AND "loan_type" IS NULL AND "principal_minor" IS NULL AND "annual_rate_bp" IS NULL
      AND "contract_total_minor" BETWEEN 1 AND 100000000000
      AND "first_installment_minor" BETWEEN 1 AND "contract_total_minor"
      AND "end_month" IS NOT NULL
      AND "recurrence" = 'monthly')
);
