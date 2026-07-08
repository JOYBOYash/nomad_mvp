import { Event, Organization, User } from '@/src/types';
import { EventService } from '../../events/services/eventService';
import { OrganizationService } from '../../organizations/services/organizationService';
import { UserService } from '../../users/services/userService';

export interface SearchResults {
  events: Event[];
  organizations: Organization[];
  sponsors: Organization[];
  users: User[];
  tags: string[];
}

export const SearchService = {
  async searchAll(queryStr: string): Promise<SearchResults> {
    const cleanQuery = queryStr.toLowerCase().trim();
    
    // Fetch datasets
    const events = await EventService.getEvents();
    const orgs = await OrganizationService.getOrganizations();
    const users = await UserService.getDevUsers();

    if (!cleanQuery) {
      // Return default/recent datasets
      const uniqueTags = Array.from(new Set(events.flatMap(e => e.tags || []))).slice(0, 10);
      return {
        events: events.slice(0, 10),
        organizations: orgs.filter(o => o.type !== 'Sponsor').slice(0, 10),
        sponsors: orgs.filter(o => o.type === 'Sponsor').slice(0, 10),
        users: users.slice(0, 10),
        tags: uniqueTags
      };
    }

    const matchedEvents = events.filter(e => 
      e.name.toLowerCase().includes(cleanQuery) ||
      e.description.toLowerCase().includes(cleanQuery) ||
      e.locationAddress?.toLowerCase().includes(cleanQuery) ||
      e.category?.toLowerCase().includes(cleanQuery) ||
      e.tags?.some(t => t.toLowerCase().includes(cleanQuery))
    );

    const matchedOrgs = orgs.filter(o => 
      o.type !== 'Sponsor' && (
        o.name.toLowerCase().includes(cleanQuery) ||
        o.description.toLowerCase().includes(cleanQuery)
      )
    );

    const matchedSponsors = orgs.filter(o => 
      o.type === 'Sponsor' && (
        o.name.toLowerCase().includes(cleanQuery) ||
        o.description.toLowerCase().includes(cleanQuery)
      )
    );

    const matchedUsers = users.filter(u => 
      u.name.toLowerCase().includes(cleanQuery) ||
      u.email.toLowerCase().includes(cleanQuery) ||
      u.username?.toLowerCase().includes(cleanQuery) ||
      u.bio?.toLowerCase().includes(cleanQuery)
    );

    const matchedTags = Array.from(new Set(events.flatMap(e => e.tags || [])))
      .filter(t => t.toLowerCase().includes(cleanQuery));

    return {
      events: matchedEvents,
      organizations: matchedOrgs,
      sponsors: matchedSponsors,
      users: matchedUsers,
      tags: matchedTags
    };
  }
};
