import { Controller, Get } from "@nestjs/common";
import { buildLiveStatus, buildReadyStatus } from "../health.js";
import type { HealthStatus } from "../index.js";

const VERSION = "0.0.0";
const STARTED_AT = Date.now();

@Controller("health")
export class HealthController {
  @Get("live")
  live(): HealthStatus {
    return buildLiveStatus(VERSION, STARTED_AT);
  }

  @Get("ready")
  ready(): HealthStatus {
    return buildReadyStatus(VERSION, STARTED_AT, []);
  }
}
