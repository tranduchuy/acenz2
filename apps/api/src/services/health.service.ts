import { healthRepository } from "../repositories/health.repository";

async function isDbUp(): Promise<boolean> {
  return healthRepository.ping();
}

export const healthService = { isDbUp };
