export const SITE = {
  title: 'Russell Patterson',
  tagline: 'Software Engineer / Tech Enthusiast / Ally',
  description: "Russell Patterson's personal website",
  url: 'https://russellpatterson.com',
  github: 'https://github.com/russellwpatterson/',
  business: { label: 'Patterson Software', url: 'https://pattersonsoftware.com/' },
  footer: 'Not a strong bowler.',
  since: 2008,
  pageSize: 10,
} as const;

export const NAV: { label: string; href: string }[] = [
  { label: 'Blog', href: '/' },
  { label: 'Things I Work On', href: '/things-i-work-on/' },
  { label: 'About Me', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
];
