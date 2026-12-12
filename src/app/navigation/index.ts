import { accountingMaster } from "./segments/accountingMaster";
import { dashboards } from "./segments/dashboards";

import { logout } from "./segments/logout";
import { master } from "./segments/master";
import { purchaseMaster } from "./segments/purchaseMaster";
// import { stockReport } from "./segments/stockReport";
import { userMaster } from "./segments/userMaster";
import { website } from "./segments/website";
// import { followups } from "./segments/followups";

export const navigation = [
  dashboards,
  website,
  master,
  purchaseMaster,
  accountingMaster,
  userMaster,
  logout,
];
