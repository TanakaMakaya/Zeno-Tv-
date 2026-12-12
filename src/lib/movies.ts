// Films generally considered public domain in the US. Rules differ by country.
export type Movie = { slug: string; title: string; year: number; genre: string; blurb: string };

const m = (title: string, year: number, genre: string, blurb: string): Movie => ({
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  title,
  year,
  genre,
  blurb,
});

export const MOVIES: Movie[] = [
  m("Night of the Living Dead", 1968, "Horror", "Strangers barricade a farmhouse as the dead begin to walk."),
  m("His Girl Friday", 1940, "Comedy", "An editor schemes to win back his star reporter and ex-wife."),
  m("The General", 1926, "Comedy", "Buster Keaton chases a stolen locomotive."),
  m("Nosferatu", 1922, "Horror", "A silent-era vampire brings plague to a German town."),
  m("House on Haunted Hill", 1959, "Horror", "Guests are offered money to survive a night in a mansion."),
  m("D.O.A.", 1949, "Thriller", "A poisoned man races to find his own killer."),
  m("My Man Godfrey", 1936, "Comedy", "A socialite hires a homeless man as the family butler."),
  m("The Stranger", 1946, "Thriller", "An investigator tracks a fugitive to a quiet American town."),
  m("Gulliver's Travels", 1939, "Animation", "A shipwrecked sailor lands among the tiny people of Lilliput."),
  m("McLintock!", 1963, "Western", "A cattle baron's estranged wife comes back to town."),
  m("Carnival of Souls", 1962, "Horror", "After a car crash, an organist is drawn to an empty pavilion."),
  m("Detour", 1945, "Thriller", "A hitchhiker's bad luck spirals on the road to Los Angeles."),
  m("Safety Last!", 1923, "Comedy", "Harold Lloyd climbs a skyscraper for a publicity stunt."),
  m("The Phantom of the Opera", 1925, "Horror", "A masked figure haunts the Paris opera house."),
  m("The Little Shop of Horrors", 1960, "Comedy", "A florist's assistant raises a hungry plant."),
];
