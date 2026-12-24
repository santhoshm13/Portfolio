export interface Experience {
  role: string;
  organization: string;
  companyUrl?: string;
  location?: string;
  period: string;
  duration?: string;
  isCurrent?: boolean;
  domain: string;
  technologies: string[];
  description: string;
}

export const experiences: Experience[] = [
  {
    role: "FULL STACK DEVELOPMENT INTERN",
    organization: "Cloudstier Solutions Pvt. Ltd.",
    companyUrl: "https://www.cloudstier.com/",
    location: "Tirupattur, Tamil Nadu, India",
    period: "26 Oct – 26 Nov 2026",
    isCurrent: false,
    domain: "Full Stack Development",
    technologies: [
      "Frontend Development",
      "Backend Development",
      "Web Applications",
      "Software Workflows",
    ],
    description:
      "Completed full-stack training in React.js, Node.js and MySQL, building interfaces, working with server-side code and learning relational database design.",
  },
];
