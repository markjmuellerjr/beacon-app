import type { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { db } from "../db.js";

export interface PressAuthContext {
  organizationId: string;
  organizationName: string;
  apiKeyId: string;
  tier: "trial" | "basic" | "professional" | "enterprise";
  billingStatus: "active" | "past_due" | "suspended" | "cancelled";
  permissions: string[];
  quotas: {
    monthlyDownloads: number;
    monthlyApiCalls: number;
    currentDownloads: number;
    currentApiCalls: number;
  };
}

declare global {
  namespace Express {
    interface Request {
      pressAuth?: PressAuthContext;
    }
  }
}

function hashApiKey(apiKey: string): string {
  return crypto.createHash("sha256").update(apiKey).digest("hex");
}

/**
 * Middleware to validate Press API keys and check payment/quota status.
 * API keys should be passed in the X-API-Key header.
 *
 * Expected key format: pk_live_<random> or pk_test_<random>
 */
export function requirePressApiKey(
  options: { requireDownloadPermission?: boolean } = {}
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const apiKey = req.header("X-API-Key");

    if (!apiKey) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Missing X-API-Key header",
        docs: "https://beacon.app/docs/press-api/authentication",
      });
      return;
    }

    // Validate key format
    if (!apiKey.startsWith("pk_live_") && !apiKey.startsWith("pk_test_")) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Invalid API key format",
      });
      return;
    }

    const keyHash = hashApiKey(apiKey);

    try {
      // Look up the API key and join with organization data
      const { data: keyData, error: keyError } = await db
        .from("press_api_keys")
        .select(
          `
          id,
          organization_id,
          permissions,
          is_active,
          expires_at,
          press_organizations (
            id,
            name,
            tier,
            billing_status,
            monthly_download_quota,
            monthly_api_calls_quota,
            current_month_downloads,
            current_month_api_calls,
            usage_reset_at
          )
        `
        )
        .eq("key_hash", keyHash)
        .single();

      if (keyError || !keyData) {
        res.status(401).json({
          error: "Unauthorized",
          message: "Invalid API key",
        });
        return;
      }

      // Check if key is active
      if (!keyData.is_active) {
        res.status(401).json({
          error: "Unauthorized",
          message: "API key has been deactivated",
        });
        return;
      }

      // Check if key has expired
      if (keyData.expires_at && new Date(keyData.expires_at) < new Date()) {
        res.status(401).json({
          error: "Unauthorized",
          message: "API key has expired",
        });
        return;
      }

      const org = keyData.press_organizations as unknown as {
        id: string;
        name: string;
        tier: string;
        billing_status: string;
        monthly_download_quota: number;
        monthly_api_calls_quota: number;
        current_month_downloads: number;
        current_month_api_calls: number;
        usage_reset_at: string;
      };

      if (!org) {
        res.status(401).json({
          error: "Unauthorized",
          message: "Organization not found",
        });
        return;
      }

      // Check billing status
      if (org.billing_status === "suspended") {
        res.status(402).json({
          error: "Payment Required",
          message: "Account suspended due to payment issues. Please update your billing information.",
          billing_url: "https://beacon.app/press/billing",
        });
        return;
      }

      if (org.billing_status === "cancelled") {
        res.status(403).json({
          error: "Forbidden",
          message: "Subscription has been cancelled",
        });
        return;
      }

      // Check and reset monthly usage if needed
      let currentDownloads = org.current_month_downloads;
      let currentApiCalls = org.current_month_api_calls;

      if (new Date(org.usage_reset_at) < new Date()) {
        // Reset usage counters
        await db
          .from("press_organizations")
          .update({
            current_month_downloads: 0,
            current_month_api_calls: 0,
            usage_reset_at: getNextMonthStart(),
          })
          .eq("id", org.id);

        currentDownloads = 0;
        currentApiCalls = 0;
      }

      // Check API call quota
      if (currentApiCalls >= org.monthly_api_calls_quota) {
        res.status(429).json({
          error: "Quota Exceeded",
          message: "Monthly API call quota exceeded",
          quota: org.monthly_api_calls_quota,
          used: currentApiCalls,
          resets_at: org.usage_reset_at,
          upgrade_url: "https://beacon.app/press/upgrade",
        });
        return;
      }

      // Check download permission if required
      if (options.requireDownloadPermission) {
        const permissions = keyData.permissions as string[];
        if (!permissions.includes("download_media") && !permissions.includes("full")) {
          res.status(403).json({
            error: "Forbidden",
            message: "API key does not have download permission",
          });
          return;
        }

        // Trial accounts cannot download
        if (org.tier === "trial") {
          res.status(402).json({
            error: "Payment Required",
            message: "Media downloads require a paid subscription",
            upgrade_url: "https://beacon.app/press/upgrade",
          });
          return;
        }

        // Check download quota
        if (currentDownloads >= org.monthly_download_quota) {
          res.status(429).json({
            error: "Quota Exceeded",
            message: "Monthly download quota exceeded",
            quota: org.monthly_download_quota,
            used: currentDownloads,
            resets_at: org.usage_reset_at,
            upgrade_url: "https://beacon.app/press/upgrade",
          });
          return;
        }
      }

      // Update last used timestamp
      await db
        .from("press_api_keys")
        .update({ last_used_at: new Date().toISOString() })
        .eq("id", keyData.id);

      // Attach auth context to request
      req.pressAuth = {
        organizationId: org.id,
        organizationName: org.name,
        apiKeyId: keyData.id,
        tier: org.tier as PressAuthContext["tier"],
        billingStatus: org.billing_status as PressAuthContext["billingStatus"],
        permissions: keyData.permissions as string[],
        quotas: {
          monthlyDownloads: org.monthly_download_quota,
          monthlyApiCalls: org.monthly_api_calls_quota,
          currentDownloads,
          currentApiCalls,
        },
      };

      next();
    } catch (err) {
      console.error("Press API key validation error:", err);
      res.status(500).json({ error: "Server error" });
    }
  };
}

/**
 * Utility to generate a new Press API key
 */
export function generatePressApiKey(isTest = false): {
  key: string;
  hash: string;
  suffix: string;
} {
  const prefix = isTest ? "pk_test_" : "pk_live_";
  const randomPart = crypto.randomBytes(24).toString("base64url");
  const key = `${prefix}${randomPart}`;
  const hash = hashApiKey(key);
  const suffix = key.slice(-4);

  return { key, hash, suffix };
}

function getNextMonthStart(): string {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return nextMonth.toISOString();
}
