/** 실패한 응답을 데이터로 쓰지 않도록, 성공이 아니면 오류를 던진다. */
export async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url.split('?')[0]} ${res.status}`);
  return res.json();
}
