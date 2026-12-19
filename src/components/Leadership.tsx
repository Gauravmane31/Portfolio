'use client';

import { leadershipRoles } from '@/data/portfolio';
import Section from './Section';
import LeadershipCard from './leadership/LeadershipCard';

export default function Leadership() {
  return (
    <Section
      id="leadership"
      eyebrow="07 · Leadership"
      title="Leadership & Community"
      intro="Current and previous student leadership roles across technical education and competitive programming communities."
    >
      <div className="space-y-8">
        {leadershipRoles.map((role) => (
          <LeadershipCard key={role.id} role={role} />
        ))}
      </div>
    </Section>
  );
}
