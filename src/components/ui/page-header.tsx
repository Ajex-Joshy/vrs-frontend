import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="row between" style={{ marginBottom: "1rem" }}>
      <div>
        <h2 style={{ margin: 0 }}>{title}</h2>
        <p style={{ margin: "0.25rem 0 0", color: "#4b6776" }}>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
