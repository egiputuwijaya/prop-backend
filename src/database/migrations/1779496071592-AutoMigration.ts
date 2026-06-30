import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1779496071592 implements MigrationInterface {
    name = 'AutoMigration1779496071592'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "testimonials" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "job" character varying(100), "company" character varying(100), "message" text NOT NULL, "avatar" character varying, "rating" integer NOT NULL DEFAULT '5', "isPublished" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_63b03c608bd258f115a0a4a1060" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."merchant_applications_status_enum" AS ENUM('pending', 'approved', 'rejected')`);
        await queryRunner.query(`CREATE TABLE "merchant_applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "nik" character varying NOT NULL, "birth_place" character varying NOT NULL, "birth_date" date NOT NULL, "address" text NOT NULL, "ktp_photo_url" character varying NOT NULL, "nib_number" character varying, "nib_photo_url" character varying, "status" "public"."merchant_applications_status_enum" NOT NULL DEFAULT 'pending', "rejection_reason" text, "approved_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_09b9df0877db73b8a232c8c7ed4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."merchant_profiles_verificationstatus_enum" AS ENUM('pending', 'approved', 'rejected')`);
        await queryRunner.query(`CREATE TABLE "merchant_profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "nik" character varying, "birthPlace" character varying, "birthDate" date, "address" character varying, "nibNumber" character varying, "ktpFile" character varying, "nibFile" character varying, "verificationStatus" "public"."merchant_profiles_verificationstatus_enum" NOT NULL DEFAULT 'pending', "submittedAt" TIMESTAMP, "approvedAt" TIMESTAMP, "rejectedAt" TIMESTAMP, "rejectionReason" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_f80d66f94012e74683510e8c654" UNIQUE ("user_id"), CONSTRAINT "REL_f80d66f94012e74683510e8c65" UNIQUE ("user_id"), CONSTRAINT "PK_ee17ef073cf4fe64ffb6292f88e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "locations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "description" character varying, "geom" geometry(Polygon,4326) NOT NULL, CONSTRAINT "PK_7cc1c9e3853b94816c094825e74" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "zone_categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, CONSTRAINT "UQ_41212f96ec8a0f5bf286d3796ab" UNIQUE ("name"), CONSTRAINT "PK_eca08271a18e86c9ee5b13bd4db" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "zone_category_rules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "isAllowed" boolean NOT NULL DEFAULT true, "zoneId" uuid, "categoryId" uuid, CONSTRAINT "UQ_da6a4aa8277837db8a73c500484" UNIQUE ("zoneId", "categoryId"), CONSTRAINT "PK_4ab749b5b22de68f8d347bc012d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "zones" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "code" character varying(3) NOT NULL, "description" character varying, "geom" geometry(Polygon,4326) NOT NULL, "locationId" uuid, CONSTRAINT "UQ_86b75386fa58bba36cce8754fe7" UNIQUE ("code"), CONSTRAINT "UQ_adacac3912642759a8d4761225a" UNIQUE ("locationId", "name"), CONSTRAINT "PK_880484a43ca311707b05895bd4a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."kiosks_status_enum" AS ENUM('available', 'booked')`);
        await queryRunner.query(`CREATE TABLE "kiosks" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "code" character varying NOT NULL, "sequence" integer NOT NULL, "displayName" character varying, "status" "public"."kiosks_status_enum" NOT NULL DEFAULT 'available', "geometry" geometry(Polygon,4326) NOT NULL, "zone_id" uuid, CONSTRAINT "UQ_a81466efa10471c7d780131adde" UNIQUE ("zone_id", "sequence"), CONSTRAINT "PK_711b8b6ad03c0807caed2d9a51e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "reviews" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "kiosk_id" uuid NOT NULL, "rating" numeric(2,1) NOT NULL, "comment" character varying(300), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_d7f1f558f440ee10ad004e2bbac" UNIQUE ("user_id", "kiosk_id"), CONSTRAINT "PK_231ae565c273ee700b283f15c1d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_728447781a30bc3fcfe5c2f1cd" ON "reviews" ("user_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_be5c8f3bfc41845919e4018540" ON "reviews" ("kiosk_id") `);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying NOT NULL, "phone" text, "roles" text array NOT NULL DEFAULT '{PUBLIC}', "isVerified" boolean NOT NULL DEFAULT false, "profilePhoto" character varying(255), "emailVerificationToken" text, "emailVerificationExpire" TIMESTAMP, "resetToken" text, "resetTokenExpire" TIMESTAMP, "isTwoFactorEnabled" boolean NOT NULL DEFAULT false, "twoFactorSecret" text, "twoFactorTempSecret" text, "twoFactorRecoveryCodes" text array, "pendingEmail" text, "emailChangeToken" text, "emailChangeTokenExpire" TIMESTAMP, "isBlocked" boolean NOT NULL DEFAULT false, "blockedAt" TIMESTAMP, "blockedReason" text, "deletedAt" TIMESTAMP, "deletedReason" text, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."kiosk_pannellums_uploadedby_enum" AS ENUM('merchant', 'admin')`);
        await queryRunner.query(`CREATE TABLE "kiosk_pannellums" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "filePath" character varying NOT NULL, "label" character varying(100) NOT NULL, "order" integer NOT NULL DEFAULT '0', "uploadedBy" "public"."kiosk_pannellums_uploadedby_enum" NOT NULL DEFAULT 'merchant', "haov" double precision NOT NULL DEFAULT '360', "vaov" double precision NOT NULL DEFAULT '180', "voffset" double precision NOT NULL DEFAULT '0', "kiosk_application_id" uuid, CONSTRAINT "PK_fda4dba574bd9139b5236a543ef" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1f5cf49e31816d0fc5e1f4da77" ON "kiosk_pannellums" ("kiosk_application_id") `);
        await queryRunner.query(`CREATE TYPE "public"."kiosk_applications_status_enum" AS ENUM('draft', 'pending', 'approved', 'rejected')`);
        await queryRunner.query(`CREATE TABLE "kiosk_applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "status" "public"."kiosk_applications_status_enum" NOT NULL DEFAULT 'draft', "categoryId" uuid, "businessName" character varying, "slug" character varying, "businessDescription" text, "products" text, "openHour" TIME, "closeHour" TIME, "facebook" character varying, "instagram" character varying, "tiktok" character varying, "priceMonthly" numeric(14,2), "areaSqm" numeric(8,2), "contractMinMonths" integer, "facilities" text, "logoUrl" character varying, "rejectionReason" text, "submittedAt" TIMESTAMP, "approvedAt" TIMESTAMP, "rejectedAt" TIMESTAMP, "user_id" uuid, "kiosk_id" uuid, CONSTRAINT "UQ_126d2f24eec5453c631d8473f07" UNIQUE ("slug"), CONSTRAINT "PK_5a9cc948fba85382d090c700035" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d71a916d93c583128a0bd98b1f" ON "kiosk_applications" ("user_id", "status") `);
        await queryRunner.query(`CREATE TABLE "product_photos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "filePath" character varying NOT NULL, "caption" character varying(100) NOT NULL, "order" integer NOT NULL, "kiosk_application_id" uuid, CONSTRAINT "UQ_697786615b480168ddc0c7c035e" UNIQUE ("kiosk_application_id", "order"), CONSTRAINT "PK_0586e8a3f1766827efaf0ee3943" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_985650cbd43e35eec8b113362d" ON "product_photos" ("kiosk_application_id") `);
        await queryRunner.query(`CREATE TYPE "public"."kiosk_deletion_requests_status_enum" AS ENUM('pending', 'approved', 'rejected')`);
        await queryRunner.query(`CREATE TABLE "kiosk_deletion_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "status" "public"."kiosk_deletion_requests_status_enum" NOT NULL DEFAULT 'pending', "reason" text, "confirmName" character varying NOT NULL, "processedAt" TIMESTAMP, "user_id" uuid, "kiosk_id" uuid, CONSTRAINT "PK_cab387f5e053bd726254e61afdb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_7e158472b05119f52edc4b05a5" ON "kiosk_deletion_requests" ("user_id", "status") `);
        await queryRunner.query(`CREATE TABLE "roles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."documents_type_enum" AS ENUM('merchant', 'kiosk')`);
        await queryRunner.query(`CREATE TABLE "documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "number" character varying NOT NULL, "user_id" uuid NOT NULL, "name" character varying NOT NULL, "issuedAt" TIMESTAMP NOT NULL, "pdfUrl" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "type" "public"."documents_type_enum" NOT NULL, CONSTRAINT "UQ_ffce3a025cba2d79bf4f108d8ee" UNIQUE ("number"), CONSTRAINT "PK_ac51aa5181ee2036f5ca482857c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "document_sequences" ("id" SERIAL NOT NULL, "year" integer NOT NULL, "last_number" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_41528c1010c70bfc2b1bc200be3" UNIQUE ("year"), CONSTRAINT "PK_be5517d83b0425544ef91e6c897" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "user_2fa" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "secret" character varying NOT NULL, "enabled" boolean NOT NULL DEFAULT false, "user_id" uuid, CONSTRAINT "REL_ed539980faac14226a05368c4d" UNIQUE ("user_id"), CONSTRAINT "PK_63a194aa64b4e2039a535a9aa9e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "merchant_applications" ADD CONSTRAINT "FK_93a69215fd08feba68b2a4db8b8" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "merchant_profiles" ADD CONSTRAINT "FK_f80d66f94012e74683510e8c654" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "zone_category_rules" ADD CONSTRAINT "FK_26eb688f39629dc0695937d7a6b" FOREIGN KEY ("zoneId") REFERENCES "zones"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "zone_category_rules" ADD CONSTRAINT "FK_c5849d3eb115f82ae8f36923973" FOREIGN KEY ("categoryId") REFERENCES "zone_categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "zones" ADD CONSTRAINT "FK_4537cf9ca4e2f9ef60a1a13ed09" FOREIGN KEY ("locationId") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosks" ADD CONSTRAINT "FK_93a94393bf6d6a1285ca76af81b" FOREIGN KEY ("zone_id") REFERENCES "zones"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "reviews" ADD CONSTRAINT "FK_728447781a30bc3fcfe5c2f1cdf" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "reviews" ADD CONSTRAINT "FK_be5c8f3bfc41845919e40185407" FOREIGN KEY ("kiosk_id") REFERENCES "kiosks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosk_pannellums" ADD CONSTRAINT "FK_1f5cf49e31816d0fc5e1f4da77a" FOREIGN KEY ("kiosk_application_id") REFERENCES "kiosk_applications"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosk_applications" ADD CONSTRAINT "FK_b2a558f7077093ab4f44fc6e460" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosk_applications" ADD CONSTRAINT "FK_643de7400181e86e2b9d12fc7d4" FOREIGN KEY ("kiosk_id") REFERENCES "kiosks"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosk_applications" ADD CONSTRAINT "FK_6761fc7697c2b56dc02fee90704" FOREIGN KEY ("categoryId") REFERENCES "zone_categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "product_photos" ADD CONSTRAINT "FK_985650cbd43e35eec8b113362d8" FOREIGN KEY ("kiosk_application_id") REFERENCES "kiosk_applications"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosk_deletion_requests" ADD CONSTRAINT "FK_b89d740a001c7fa61eadbf34398" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kiosk_deletion_requests" ADD CONSTRAINT "FK_f75ac39f965f50f0fe079504b86" FOREIGN KEY ("kiosk_id") REFERENCES "kiosks"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "documents" ADD CONSTRAINT "FK_c7481daf5059307842edef74d73" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_2fa" ADD CONSTRAINT "FK_ed539980faac14226a05368c4d1" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_2fa" DROP CONSTRAINT "FK_ed539980faac14226a05368c4d1"`);
        await queryRunner.query(`ALTER TABLE "documents" DROP CONSTRAINT "FK_c7481daf5059307842edef74d73"`);
        await queryRunner.query(`ALTER TABLE "kiosk_deletion_requests" DROP CONSTRAINT "FK_f75ac39f965f50f0fe079504b86"`);
        await queryRunner.query(`ALTER TABLE "kiosk_deletion_requests" DROP CONSTRAINT "FK_b89d740a001c7fa61eadbf34398"`);
        await queryRunner.query(`ALTER TABLE "product_photos" DROP CONSTRAINT "FK_985650cbd43e35eec8b113362d8"`);
        await queryRunner.query(`ALTER TABLE "kiosk_applications" DROP CONSTRAINT "FK_6761fc7697c2b56dc02fee90704"`);
        await queryRunner.query(`ALTER TABLE "kiosk_applications" DROP CONSTRAINT "FK_643de7400181e86e2b9d12fc7d4"`);
        await queryRunner.query(`ALTER TABLE "kiosk_applications" DROP CONSTRAINT "FK_b2a558f7077093ab4f44fc6e460"`);
        await queryRunner.query(`ALTER TABLE "kiosk_pannellums" DROP CONSTRAINT "FK_1f5cf49e31816d0fc5e1f4da77a"`);
        await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "FK_be5c8f3bfc41845919e40185407"`);
        await queryRunner.query(`ALTER TABLE "reviews" DROP CONSTRAINT "FK_728447781a30bc3fcfe5c2f1cdf"`);
        await queryRunner.query(`ALTER TABLE "kiosks" DROP CONSTRAINT "FK_93a94393bf6d6a1285ca76af81b"`);
        await queryRunner.query(`ALTER TABLE "zones" DROP CONSTRAINT "FK_4537cf9ca4e2f9ef60a1a13ed09"`);
        await queryRunner.query(`ALTER TABLE "zone_category_rules" DROP CONSTRAINT "FK_c5849d3eb115f82ae8f36923973"`);
        await queryRunner.query(`ALTER TABLE "zone_category_rules" DROP CONSTRAINT "FK_26eb688f39629dc0695937d7a6b"`);
        await queryRunner.query(`ALTER TABLE "merchant_profiles" DROP CONSTRAINT "FK_f80d66f94012e74683510e8c654"`);
        await queryRunner.query(`ALTER TABLE "merchant_applications" DROP CONSTRAINT "FK_93a69215fd08feba68b2a4db8b8"`);
        await queryRunner.query(`DROP TABLE "user_2fa"`);
        await queryRunner.query(`DROP TABLE "document_sequences"`);
        await queryRunner.query(`DROP TABLE "documents"`);
        await queryRunner.query(`DROP TYPE "public"."documents_type_enum"`);
        await queryRunner.query(`DROP TABLE "roles"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7e158472b05119f52edc4b05a5"`);
        await queryRunner.query(`DROP TABLE "kiosk_deletion_requests"`);
        await queryRunner.query(`DROP TYPE "public"."kiosk_deletion_requests_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_985650cbd43e35eec8b113362d"`);
        await queryRunner.query(`DROP TABLE "product_photos"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d71a916d93c583128a0bd98b1f"`);
        await queryRunner.query(`DROP TABLE "kiosk_applications"`);
        await queryRunner.query(`DROP TYPE "public"."kiosk_applications_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1f5cf49e31816d0fc5e1f4da77"`);
        await queryRunner.query(`DROP TABLE "kiosk_pannellums"`);
        await queryRunner.query(`DROP TYPE "public"."kiosk_pannellums_uploadedby_enum"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_be5c8f3bfc41845919e4018540"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_728447781a30bc3fcfe5c2f1cd"`);
        await queryRunner.query(`DROP TABLE "reviews"`);
        await queryRunner.query(`DROP TABLE "kiosks"`);
        await queryRunner.query(`DROP TYPE "public"."kiosks_status_enum"`);
        await queryRunner.query(`DROP TABLE "zones"`);
        await queryRunner.query(`DROP TABLE "zone_category_rules"`);
        await queryRunner.query(`DROP TABLE "zone_categories"`);
        await queryRunner.query(`DROP TABLE "locations"`);
        await queryRunner.query(`DROP TABLE "merchant_profiles"`);
        await queryRunner.query(`DROP TYPE "public"."merchant_profiles_verificationstatus_enum"`);
        await queryRunner.query(`DROP TABLE "merchant_applications"`);
        await queryRunner.query(`DROP TYPE "public"."merchant_applications_status_enum"`);
        await queryRunner.query(`DROP TABLE "testimonials"`);
    }

}
