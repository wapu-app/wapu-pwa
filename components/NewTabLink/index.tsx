import type { ReactNode } from "react";

type NewTabLinkProps = {
    href: string;
    children: ReactNode;
    className?: string;
};

const NewTabLink = ({ href, children, className }: NewTabLinkProps) => (
    <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
    >
        {children}
    </a>
);

export default NewTabLink;
