import { baseNavigationObj } from "../baseNavigation";
import { NavigationTree } from "@/@types/navigation";

export const website: NavigationTree = {
  ...baseNavigationObj["website"],
  childs: [
    {
      id: "website.contactenquiry",
      type: "item",
      path: "/website/contact-enquiry",
      title: "Contact Us",
      icon: "website.contactenquiry",
    },
    {
      id: "website.jobapplication",
      type: "item",
      path: "/website/job-application",
      title: "Job Application",
      icon: "website.jobapplication",
    },
  ],
};
