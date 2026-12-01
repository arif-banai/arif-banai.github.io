import type { APIRoute, GetStaticPaths } from 'astro';
import { loadSite } from '../../lib/load';
import { API_ENDPOINTS, apiPayloads } from '../../lib/api';

export const getStaticPaths: GetStaticPaths = () => API_ENDPOINTS.map((endpoint) => ({ params: { endpoint } }));

export const GET: APIRoute = ({ params }) => {
  const body = apiPayloads(loadSite())[params.endpoint as string];
  return new Response(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json' } });
};
