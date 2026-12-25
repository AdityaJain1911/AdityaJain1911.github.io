import { CasePart } from '@/components/ui/CasePart';
import { ProjectObject } from '@/components/ui/ProjectObject';
import { RichText } from '@/components/ui/RichText';
import { SiteLink } from '@/components/ui/SiteLink';
import { PROJECTS } from '@/data/portfolioData';
import { Section } from './Section';

export function Projects() {
  return (
    <Section id="dive" title="Six projects, one thread">
      <ul className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <ProjectObject id={p.id} className="mb-2 -ml-2 size-36" />
            <h3 className="text-lg font-semibold">{p.name}</h3>
            <p className="text-sm text-muted">{p.sub}</p>
            <p className="mt-2 text-pretty">
              <RichText html={p.d} />
            </p>
            <CasePart id={p.id} className="mt-3" />
            <SiteLink href={p.href} className="mt-2 inline-block text-link">
              Open the case →<span className="sr-only"> {p.name}</span>
            </SiteLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
