import { describe, expect, it } from 'vitest';
import { COMMUNITY } from '../src/tv/community';
import { episodeCount, getEpisode, getSeries, lookupEpisode, TV_SERIES } from '../src/tv/catalog';
import { nextEpisode, orderedEpisodes, previousEpisode } from '../src/tv/progress';

describe('Community catalogue', () => {
  it('lists seasons 1 to 6 with 110 episodes in the right counts', () => {
    expect(COMMUNITY.seasons.map((season) => season.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(COMMUNITY.seasons.map((season) => season.episodes.length)).toEqual([25, 24, 22, 13, 13, 13]);
    expect(episodeCount(COMMUNITY)).toBe(110);
    expect(orderedEpisodes(COMMUNITY)).toHaveLength(110);
  });

  it('numbers every episode in broadcast order and gives each a title and description', () => {
    for (const season of COMMUNITY.seasons) {
      expect(season.episodes.map((episode) => episode.episode)).toEqual(
        season.episodes.map((_, index) => index + 1),
      );
      for (const episode of season.episodes) {
        expect(episode.id).toBe(`s${season.number}e${episode.episode}`);
        expect(episode.season).toBe(season.number);
        expect(episode.title.length).toBeGreaterThan(0);
        expect(episode.description.length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the known season premieres and finales in place', () => {
    expect(getEpisode(COMMUNITY, 's1e1')?.title).toBe('Pilot');
    expect(getEpisode(COMMUNITY, 's1e25')?.title).toBe("Pascal's Triangle Revisited");
    expect(getEpisode(COMMUNITY, 's2e1')?.title).toBe('Anthropology 101');
    expect(getEpisode(COMMUNITY, 's3e3')?.title).toBe('Remedial Chaos Theory');
    expect(getEpisode(COMMUNITY, 's5e4')?.title).toBe('Cooperative Polygraphy');
    expect(getEpisode(COMMUNITY, 's6e1')?.title).toBe('Ladders');
    expect(getEpisode(COMMUNITY, 's6e13')?.title).toBe('Emotional Consequences of Broadcast Television');
  });

  it('does not invent durations or thumbnails', () => {
    for (const episode of orderedEpisodes(COMMUNITY)) {
      expect(episode.durationMs).toBeNull();
      expect(episode.thumbnail).toBeNull();
    }
  });

  it('is registered for the expandable TV library', () => {
    expect(TV_SERIES).toContain(COMMUNITY);
    expect(getSeries('community')).toBe(COMMUNITY);
    expect(getSeries('missing-series')).toBeNull();
  });
});

describe('episode navigation', () => {
  it('moves to the next episode inside a season', () => {
    expect(nextEpisode(COMMUNITY, 's1e1')?.id).toBe('s1e2');
    expect(nextEpisode(COMMUNITY, 's6e12')?.id).toBe('s6e13');
  });

  it('crosses from a season finale to the next season premiere', () => {
    expect(nextEpisode(COMMUNITY, 's1e25')?.id).toBe('s2e1');
    expect(nextEpisode(COMMUNITY, 's2e24')?.id).toBe('s3e1');
    expect(nextEpisode(COMMUNITY, 's3e22')?.id).toBe('s4e1');
    expect(nextEpisode(COMMUNITY, 's4e13')?.id).toBe('s5e1');
    expect(nextEpisode(COMMUNITY, 's5e13')?.id).toBe('s6e1');
  });

  it('returns null after the series finale', () => {
    expect(nextEpisode(COMMUNITY, 's6e13')).toBeNull();
    expect(nextEpisode(COMMUNITY, 'not-an-episode')).toBeNull();
  });

  it('moves back inside a season and across a season boundary', () => {
    expect(previousEpisode(COMMUNITY, 's1e2')?.id).toBe('s1e1');
    expect(previousEpisode(COMMUNITY, 's2e1')?.id).toBe('s1e25');
    expect(previousEpisode(COMMUNITY, 's4e1')?.id).toBe('s3e22');
  });

  it('returns null before the pilot', () => {
    expect(previousEpisode(COMMUNITY, 's1e1')).toBeNull();
    expect(previousEpisode(COMMUNITY, 'not-an-episode')).toBeNull();
  });

  it('resolves an episode from its library key', () => {
    const found = lookupEpisode('community:s2e24');
    expect(found?.series.id).toBe('community');
    expect(found?.episode.title).toBe('For a Few Paintballs More');
    expect(lookupEpisode('community:s7e1')).toBeNull();
  });
});
