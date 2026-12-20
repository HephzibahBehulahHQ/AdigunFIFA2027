// Product-owned account service proposal; not attached to the live game's routes.
import account from './account.mjs';
export default {fetch(request,env){return account.fetch(request,env)}};
