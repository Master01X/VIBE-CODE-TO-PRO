/**
 * Talks to a utility process that holds one local model. Starts it on the first request and
 * stops it after a quiet period, so the model does not hold memory while nobody uses it.
 */
export interface ModelWorkerProcess {
  postMessage(message: unknown): void;
  on(event: 'message', listener: (message: unknown) => void): void;
  on(event: 'exit', listener: (code: number) => void): void;
  kill(): boolean;
}

export interface ModelWorkerTimeouts {
  readonly idleTimeoutMs?: number;
  readonly requestTimeoutMs?: number;
}

export interface ModelWorkerOptions<Result> extends ModelWorkerTimeouts {
  readonly startWorker: () => ModelWorkerProcess;
  /** Used in error messages, such as "The lesson voice". */
  readonly name: string;
  /** The result inside a successful reply, or null when the reply is not usable. */
  readonly parse: (reply: Readonly<Record<string, unknown>>) => Result | null;
}

const isReply = (value: unknown): value is { id: number; ok: boolean } =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { id?: unknown }).id === 'number' &&
  typeof (value as { ok?: unknown }).ok === 'boolean';

export class ModelWorker<Result> {
  private worker: ModelWorkerProcess | null = null;
  private nextId = 1;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly pending = new Map<
    number,
    {
      resolve: (result: Result) => void;
      reject: (error: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();

  constructor(private readonly options: ModelWorkerOptions<Result>) {}

  private ensureWorker(): ModelWorkerProcess {
    if (this.worker) return this.worker;
    const worker = this.options.startWorker();
    worker.on('message', (message) => {
      if (!isReply(message)) return;
      const request = this.pending.get(message.id);
      if (!request) return;
      this.pending.delete(message.id);
      clearTimeout(request.timer);
      const result = message.ok ? this.options.parse({ ...message }) : null;
      if (result === null) request.reject(new Error(`${this.options.name} could not read this.`));
      else request.resolve(result);
      this.scheduleIdleStop();
    });
    worker.on('exit', () => {
      if (this.worker !== worker) return;
      this.worker = null;
      this.failPending(`${this.options.name} stopped unexpectedly.`);
    });
    this.worker = worker;
    return worker;
  }

  private scheduleIdleStop(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.pending.size > 0) return;
    this.idleTimer = setTimeout(() => this.stop(), this.options.idleTimeoutMs ?? 5 * 60_000);
  }

  private failPending(message: string): void {
    for (const [id, request] of this.pending) {
      clearTimeout(request.timer);
      request.reject(new Error(message));
      this.pending.delete(id);
    }
  }

  request(message: object): Promise<Result> {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    const worker = this.ensureWorker();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${this.options.name} took too long to respond.`));
        this.scheduleIdleStop();
      }, this.options.requestTimeoutMs ?? 120_000);
      this.pending.set(id, { resolve, reject, timer });
      worker.postMessage({ ...message, id });
    });
  }

  stop(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    const worker = this.worker;
    this.worker = null;
    this.failPending(`${this.options.name} was stopped.`);
    worker?.kill();
  }
}
