import type { ReactNode } from 'react'

export const PageHead = ({ title, lead, tone, children }: { title: string; lead?: string; tone: 'sage' | 'rose' | 'lavender'; children?: ReactNode }) => (
  <section className={`page-head ${tone}`}>
    <div className="wrap"><div><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}</div>{children}</div>
  </section>
)
