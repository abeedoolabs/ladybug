import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ClientKeyService, DeliveryService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, params }) => {
  const auth = requireUser(locals);
  const deliveries = new DeliveryService(auth);

  // A record outside the caller's org comes back as null (or a 403), never as data.
  const delivery: any = await deliveries.get(params.id).catch((e: any) => {
    if (e?.status === 403) throw error(403, 'You cannot see this delivery.');
    return null;
  });
  if (!delivery) throw error(404, 'Delivery not found');

  const [clientKey, duplicateOf, duplicates] = await Promise.all([
    new ClientKeyService(auth).get(String(delivery.clientKeyId)).catch(() => null),
    delivery.duplicateOfId ? deliveries.get(String(delivery.duplicateOfId)).catch(() => null) : null,
    // Later reports that were folded into this one.
    deliveries
      .list({ projectId: String(delivery.projectId), status: 'duplicate', limit: 50, sort: '-receivedAt' })
      .then((r) => r.items.filter((d: any) => String(d.duplicateOfId) === String(delivery.id)))
      .catch(() => [])
  ]);

  return {
    delivery,
    clientKey: clientKey ? { id: (clientKey as any).id, name: (clientKey as any).name, kind: (clientKey as any).kind, keyLastChars: (clientKey as any).keyLastChars } : null,
    duplicateOf,
    duplicates
  };
};
