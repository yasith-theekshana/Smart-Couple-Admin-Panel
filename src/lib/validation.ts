import { z } from 'zod';

// Match the production Content Security Policy, which blocks runtime code generation.
z.config({ jitless: true });

export { z };
