import { siteUrl } from '../data/site';
import type { PageData, PageSection } from './page-schema';
import { pageMarkdownPath } from './markdown';
import { NODDING_ALONG_EPISODES, formatPremiere, scheduleAt } from './nodding-along';

function headlineText(h: { lead: string; em: string; tail: string }): string {
  return [h.lead, h.em, h.tail].filter((p) => p.trim()).join(' ');
}

function heading(section: {
  eyebrow?: string;
  title?: string;
  lede?: string;
}): string[] {
  const lines: string[] = [];
  if (section.eyebrow) lines.push(`*${section.eyebrow}*`);
  if (section.title) lines.push(`## ${section.title}`);
  if (section.lede) lines.push(section.lede);
  return lines;
}

function ctaLine(ctas: Array<{ label: string; href: string }> | undefined): string[] {
  if (!ctas?.length) return [];
  return ctas.map((c) => `- [${c.label}](${c.href})`);
}

function sectionToMarkdown(section: PageSection): string {
  switch (section.kind) {
    case 'hero': {
      const lines = [
        section.announcement ? `New: [${section.announcement.label}](${section.announcement.href})` : '',
        `# ${headlineText(section.headline)}`,
        section.subline,
        ...ctaLine(section.ctas),
      ];
      if (section.image) {
        lines.push(`![${section.image.alt}](${section.image.src})`);
      }
      if (section.gallery?.length) {
        for (const img of section.gallery) {
          const caption = img.label ? ` ${img.label}` : '';
          lines.push(`![${img.alt}](${img.src})${caption}`);
        }
      }
      return lines.filter(Boolean).join('\n\n');
    }
    case 'quote-callout': {
      const quote = `> ${headlineText(section.headline)}`;
      return [quote, section.attribution ? section.attribution : '']
        .filter(Boolean)
        .join('\n\n');
    }
    case 'spotlight': {
      const lines = [
        ...heading({ eyebrow: section.eyebrow, title: section.title }),
        section.tagline ? `*${section.tagline}*` : '',
        section.lede ?? '',
      ];
      if (section.schedule === 'nodding-along') {
        const { latest, next, upcoming } = scheduleAt(new Date(), NODDING_ALONG_EPISODES);
        if (latest) lines.push(`Out now: [${latest.title}](${latest.url})`);
        const soon = [next, ...upcoming].filter((e) => e?.premiere);
        if (soon.length) {
          lines.push(
            soon.map((e) => `- [${e!.title}](${e!.url}) (premieres ${formatPremiere(e!.premiere!)})`).join('\n'),
          );
        }
      }
      lines.push(...ctaLine(section.ctas));
      return lines.filter(Boolean).join('\n\n');
    }
    case 'feature-split':
    case 'card-grid':
    case 'card-rows': {
      const sourcePath = `/${section.source}`;
      return [
        ...heading(section),
        `Live ${section.source} cards. See [${section.source}](${siteUrl(sourcePath)}) or \`${sourcePath}.md\`.`,
        ...ctaLine('cta' in section && section.cta ? [section.cta] : undefined),
      ]
        .filter(Boolean)
        .join('\n\n');
    }
    case 'stats':
      return `Site stats derived from the ${section.source} collection. See ${siteUrl(`/${section.source}`)}.`;
    case 'browse':
      return `Browse the ${section.source} collection at ${siteUrl(`/${section.source}`)} or search at ${siteUrl('/search')}.`;
    case 'inventory': {
      const groups = section.groups.map((g) => {
        const items = g.items
          .map((i) => {
            const name = i.href ? `[${i.name}](${i.href})` : i.name;
            return `- **${name}**${i.note ? `: ${i.note}` : ''}`;
          })
          .join('\n');
        return `### ${g.heading}\n\n${items}`;
      });
      return [...heading(section), ...groups].filter(Boolean).join('\n\n');
    }
    case 'copy-blocks': {
      const blocks = section.items.map((i) => `### ${i.label}\n\n${i.body}`);
      return [...heading(section), ...blocks].filter(Boolean).join('\n\n');
    }
    case 'photo-grid': {
      const photos = section.items.map((i) => {
        const caption = i.label ? ` ${i.label}` : '';
        return `![${i.alt}](${i.src})${caption}`;
      });
      return [...heading(section), ...photos].filter(Boolean).join('\n\n');
    }
    case 'topic-grid': {
      const topics = section.items.map((i) => `### ${i.title}\n\n${i.body}`);
      const pills =
        section.pills.length > 0
          ? `${section.pillsLabel ?? 'Related'}: ${section.pills.join(' · ')}`
          : '';
      const note = [
        section.noteBefore,
        section.noteHref && section.noteLinkLabel
          ? `[${section.noteLinkLabel}](${section.noteHref})`
          : '',
        section.noteAfter,
      ]
        .filter(Boolean)
        .join('');
      return [...heading(section), ...topics, pills, note].filter(Boolean).join('\n\n');
    }
    case 'factsheet': {
      const rows = section.items.map((i) =>
        i.href ? `- **${i.term}:** [${i.value}](${i.href})` : `- **${i.term}:** ${i.value}`,
      );
      return [...heading(section), rows.join('\n')].filter(Boolean).join('\n\n');
    }
    case 'image-text': {
      const img = `![${section.image.alt}](${section.image.src})`;
      return [
        ...heading(section),
        img,
        section.body,
        ...ctaLine(section.cta ? [section.cta] : undefined),
      ]
        .filter(Boolean)
        .join('\n\n');
    }
    case 'faq': {
      const faqs = section.items.map((i) => `### ${i.question}\n\n${i.answer}`);
      return [...heading(section), ...faqs].filter(Boolean).join('\n\n');
    }
    case 'timeline': {
      const items = section.items.map((i) => {
        const loc = i.location ? ` · ${i.location}` : '';
        const company = i.url ? `[${i.company}](${i.url})` : i.company;
        return `### ${i.title}, ${company}\n\n${i.daterange}${loc}\n\n${i.text}`;
      });
      return [
        ...heading(section),
        ...items,
        ...ctaLine(section.cta ? [section.cta] : undefined),
      ]
        .filter(Boolean)
        .join('\n\n');
    }
    case 'cta-strip': {
      const text = `${section.text}${section.em ?? ''}`;
      return [text, ...ctaLine(section.ctas)].filter(Boolean).join('\n\n');
    }
    case 'principles': {
      const items = section.items.map((i, n) => {
        const kicker = i.kicker || String(n + 1).padStart(2, '0');
        return `### ${kicker} · ${i.title}\n\n${i.body}`;
      });
      return [...heading(section), ...items].filter(Boolean).join('\n\n');
    }
    case 'logo-row': {
      const items = section.items.map((i) =>
        i.href ? `- [${i.label}](${i.href})${i.note ? `: ${i.note}` : ''}` : `- ${i.label}${i.note ? `: ${i.note}` : ''}`,
      );
      return [...heading(section), items.join('\n')].filter(Boolean).join('\n\n');
    }
    case 'downloads': {
      const items = section.items.map((i) => {
        const meta = i.meta ? ` (${i.meta})` : '';
        const note = i.note ? `: ${i.note}` : '';
        return `- [${i.label}](${i.href})${meta}${note}`;
      });
      return [...heading(section), items.join('\n')].filter(Boolean).join('\n\n');
    }
    case 'swatches': {
      const items = section.items.map((i) =>
        `- **${i.name}** \`${i.hex}\`${i.usage ? `: ${i.usage}` : ''}`,
      );
      return [...heading(section), items.join('\n')].filter(Boolean).join('\n\n');
    }
    case 'jump-nav': {
      const items = section.items.map((i) => `- [${i.label}](${i.href})`);
      return [section.label, items.join('\n')].filter(Boolean).join('\n\n');
    }
    default: {
      const _never: never = section;
      return _never;
    }
  }
}

export function pageToMarkdown(data: PageData): string {
  const url = siteUrl(data.path);
  const md = siteUrl(pageMarkdownPath(data.path));
  const header = [
    `---`,
    `title: ${JSON.stringify(data.metadata.title)}`,
    `description: ${JSON.stringify(data.metadata.description)}`,
    `url: ${JSON.stringify(url)}`,
    `markdown_url: ${JSON.stringify(md)}`,
    `---`,
    '',
  ].join('\n');
  const body = data.sections.map(sectionToMarkdown).filter(Boolean).join('\n\n---\n\n');
  return `${header}\n${body}\n`;
}
