import { beforeEach } from 'vitest';
import { setCurrency } from '../money';

// Most fixtures are in denars; tests of other currencies set their own.
beforeEach(() => setCurrency('MKD'));
