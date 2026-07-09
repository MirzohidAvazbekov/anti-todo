import { api } from "./axios";

export async function apiRequest<TResponse>(
  path: string,
  init: RequestInit & { body?: BodyInit | null } = {},
): Promise<TResponse> {
  const response = await api.request<TResponse>({
    url: path,
    method: init.method ?? "GET",
    data: init.body ? JSON.parse(String(init.body)) : undefined,
  });

  return response.data;
}
