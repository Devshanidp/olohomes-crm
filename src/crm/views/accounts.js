// Accounts & Finance: the module itself lives in public/accounts/ and is shown by lib/accounts.js
// in a frame that stays open while you move around, so nothing is lost when other screens refresh.
import { VIEWS } from '../lib/views.js';

VIEWS.accounts=()=>'<div class="acc-space" aria-hidden="true"></div>';
