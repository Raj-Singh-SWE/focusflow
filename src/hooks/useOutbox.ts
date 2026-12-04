import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { db } from '@/core/db';

export function useOutboxCount() {
    const [outboxCount, setOutboxCount] = useState<number>(0);

    useEffect(() => {
        const subscription = liveQuery(() => db.outbox.count()).subscribe({
            next: (count) => setOutboxCount(count),
            error: (err) => console.error('Outbox query error:', err),
        });

        return () => subscription.unsubscribe();
    }, []);

    return outboxCount;
}
