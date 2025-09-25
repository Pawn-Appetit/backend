import type { Hono } from "hono";
import { createApp } from "../app";
import type { Domain } from "../domain/types";
import { createMockDomain } from "./mocks";

export function createTestApp(domain?: Domain): Hono {
  const mockDomain = domain || createMockDomain();

  return createApp(mockDomain);
}

export function createMockRequest(url: string, options: RequestInit = {}): Request {
  return new Request(url, {
    method: "GET",
    ...options,
  });
}
