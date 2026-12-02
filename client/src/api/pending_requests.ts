/** Settles each request once, whether it receives a reply, times out, or is cancelled. */
export const createPendingRequests = (timeoutMs: number) => {
    const pending = new Set<() => void>();

    return {
        run<R>(
            send: (acknowledge: (response: R) => void) => void,
            failure: R,
            onResponse?: (response: R) => void,
        ): Promise<R> {
            return new Promise(resolve => {
                let settled = false;
                const finish = (response: R) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    pending.delete(cancel);
                    onResponse?.(response);
                    resolve(response);
                };
                const cancel = () => finish(failure);
                const timer = setTimeout(cancel, timeoutMs);
                pending.add(cancel);
                send(finish);
            });
        },
        cancelAll() {
            [...pending].forEach(cancel => cancel());
        },
    };
};
