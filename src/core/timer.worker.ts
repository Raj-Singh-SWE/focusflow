// Web Worker for unthrottled, millisecond-precise background timer countdowns

export type TimerWorkerCommand =
    | { type: 'START'; durationSeconds?: number }
    | { type: 'PAUSE' }
    | { type: 'RESET'; durationSeconds: number }
    | { type: 'SET_TIME'; durationSeconds: number };

export type TimerWorkerResponse =
    | { type: 'TICK'; remainingSeconds: number }
    | { type: 'COMPLETED' }
    | { type: 'STATUS'; isRunning: boolean; remainingSeconds: number };

let remainingSeconds = 1500; // Default 25 min
let isRunning = false;
let timerId: number | null = null;
let expectedTime = 0;

function clearScheduledTick() {
    if (timerId !== null) {
        self.clearTimeout(timerId);
        timerId = null;
    }
}

self.onmessage = (e: MessageEvent<TimerWorkerCommand>) => {
    const command = e.data;

    switch (command.type) {
        case 'START':
            if (command.durationSeconds !== undefined) {
                remainingSeconds = Math.max(0, command.durationSeconds);
            }
            if (!isRunning && remainingSeconds > 0) {
                isRunning = true;
                expectedTime = performance.now() + 1000;
                clearScheduledTick();
                timerId = self.setTimeout(tick, 1000);
            }
            postStatus();
            break;

        case 'PAUSE':
            isRunning = false;
            clearScheduledTick();
            postStatus();
            break;

        case 'RESET':
            isRunning = false;
            clearScheduledTick();
            remainingSeconds = Math.max(0, command.durationSeconds);
            postStatus();
            break;

        case 'SET_TIME':
            remainingSeconds = Math.max(0, command.durationSeconds);
            postStatus();
            break;
    }
};

function tick() {
    if (!isRunning) return;

    if (remainingSeconds <= 0) {
        isRunning = false;
        clearScheduledTick();
        postMessage({ type: 'COMPLETED' } as TimerWorkerResponse);
        postStatus();
        return;
    }

    remainingSeconds -= 1;
    postMessage({ type: 'TICK', remainingSeconds } as TimerWorkerResponse);

    if (remainingSeconds <= 0) {
        isRunning = false;
        clearScheduledTick();
        postMessage({ type: 'COMPLETED' } as TimerWorkerResponse);
        postStatus();
        return;
    }

    // Drift compensation calculation
    const now = performance.now();
    const dt = now - expectedTime;
    expectedTime += 1000;

    const nextInterval = Math.max(0, 1000 - dt);
    timerId = self.setTimeout(tick, nextInterval);
}

function postStatus() {
    postMessage({
        type: 'STATUS',
        isRunning,
        remainingSeconds,
    } as TimerWorkerResponse);
}
