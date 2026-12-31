import type { Analysis } from '@lmfpd/shared/types'

/**
 * 桌面版不接入任何统计服务：保留与网页版相同的导出签名，调用处无需改动，
 * 应用不会向外部发送使用数据、主机名哈希或任何事件。
 */
export function trackEvent(_name: string, _properties: Record<string, string | number>) {}

export async function trackDetection(
  _requested: string,
  _analysis: Analysis,
  _origin: { source: string; effort?: string } | { apiHost: string; effort: string },
) {}
