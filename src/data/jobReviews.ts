/**
 * Google reviews about one finished job, shown beside that job.
 *
 * Copied word for word from the public Google profile on 2026-12-23. Each `quote`
 * is one unbroken passage of the review, with the customer's own spelling. How we
 * know which job each one is about:
 *   - the customer's own photos in the review show the same room (closet, desk
 *     wall, office, under-stair shelves, lit niche wall, both slat walls, curved
 *     staircase), or
 *   - the review names the work and the week matches the job record (fireplace).
 * `rating` is the number of stars that customer gave.
 */
export type JobReview = {
  /** The name on Google. Projects point at a review by this name (`reviewAuthor`). */
  author: string;
  /** What the page prints when the Google name is a placeholder. */
  shownAs?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  quote: string;
};

export const jobReviews: readonly JobReview[] = [
  {
    author: 'Andrea Georgi',
    rating: 5,
    quote:
      'The quality of the woodworking is exceptional (my engineer brother agreed) and the painted finish is flawless. They worked quickly and efficiently and left the space tidy.',
  },
  {
    author: 'Jasmine Nelson',
    rating: 5,
    quote:
      'He was able to bring my vision to life while staying within my budget by creatively using IKEA pieces and prefabricated wall paneling to achieve a beautiful custom built-in look without the custom price tag!',
  },
  {
    author: 'john doe',
    shownAs: 'A customer',
    rating: 5,
    quote:
      'Essa and his team at Elevate Your Space did an outstanding job with our limewash wall and mantle project! The two-day process was smooth from start to finish, and their setup and breakdown were completely seamless.',
  },
  {
    author: 'Patrice Plustache',
    rating: 5,
    quote:
      'The project involved a massive 20-foot wall, and because of its size, Essa and his crew opted to use commercial-grade materials to ensure durability. The results? Simply outstanding!',
  },
  {
    author: 'Gabriel',
    rating: 5,
    quote:
      'He was honest and transparent and was able to customize my media wall the exact way I wanted it. It looks great will be working with him again in the future!',
  },
  {
    author: 'Sylvia Ndianefo',
    rating: 5,
    quote:
      'They were very creative in creating an entry door with glass instead of customized doors so I could keep the area bright like I wanted. They were also very professional and were able to work around my availability.',
  },
  {
    author: 'Aaron Puiszis',
    rating: 5,
    quote:
      'They custom built wrap around shelving for our storage closet under the stairs. Turned out beautifully. Super friendly service and trustworthy. Will have back for more projects!',
  },
  {
    author: 'Skybabe Dreams',
    rating: 5,
    quote:
      'He was so quick to start our project and informative! We had acoustic panels installed by Mr. Essa, we will definitely use him for more projects',
  },
  {
    author: 'dougezx14r',
    rating: 5,
    quote: 'They took the time to measure the wall and ask my opinion before applying the design. Very professional.',
  },
];
