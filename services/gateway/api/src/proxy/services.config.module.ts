import { Module } from "@nestjs/common";
import { ServicesConfig } from "@/proxy/services.config";

@Module({
  providers: [ServicesConfig],
  exports: [ServicesConfig],
})
export class ServicesConfigModule {}
