-- CreateEnum
CREATE TYPE "LaunchMemberRole" AS ENUM ('gameMaster', 'player');

-- CreateTable
CREATE TABLE "session_launch_members" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "LaunchMemberRole" NOT NULL,
    "character_id" TEXT,
    "wheels_deposited" INTEGER NOT NULL DEFAULT 0,
    "joined_at" TIMESTAMP(3) NOT NULL,
    "session_id" TEXT NOT NULL,

    CONSTRAINT "session_launch_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "session_launch_members_session_id_user_id_key" ON "session_launch_members"("session_id", "user_id");

-- CreateIndex
CREATE INDEX "session_launch_members_user_id_idx" ON "session_launch_members"("user_id");

-- AddForeignKey
ALTER TABLE "session_launch_members" ADD CONSTRAINT "session_launch_members_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
