import { beforeEach } from 'vitest';
import { setCurrency } from '../money';

// Most fixtures are in denars; tests of other currencies set their own.
beforeEach(() => setCurrency('MKD'));

// Most screens are tested as someone who already uses the app: the get-started card is put away
// and the big green button goes straight to the camera. Their own tests remove these.
beforeEach(() => {
  localStorage.setItem('pennypeak.start', 'hidden');
  localStorage.setItem('pennypeak.addChosen', '1');
});
