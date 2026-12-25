// The five pieces of clothing on the rail of "What to wear", the coldest first,
// each as the mock draws it: 60 wide, hung at its top.

export interface Clothing { name: string; color: string; shape: string; more: string }

export const CLOTHES: readonly Clothing[] = [
  {
    name: "Coat", color: "#b98b5b",
    shape: 'M23 3L11 9Q8 11 7.5 14L2.5 45Q2.5 47 4.5 47.5L9.5 48.5Q11.5 48.5 12 46.5L14.5 33L12.5 69Q12.5 71 14.5 71H45.5Q47.5 71 47.5 69L45.5 33L48 46.5Q48.5 48.5 50.5 48.5L55.5 47.5Q57.5 47 57.5 45L52.5 14Q52 11 49 9L37 3L30 8z',
    more: '<path d="M23 3L20 14L25 17L22 20L30 34L38 20L35 17L40 14L37 3L30 10z" fill="#fff" fill-opacity=".2" stroke="#0004"/><path d="M30 34V71" stroke="#0005" stroke-width="1.3"/><path d="M14.3 40H45.7V45H14.3z" fill="#0003"/><path d="M27 39h7v7h-7z" fill="none" stroke="#f0d9a8" stroke-width="1.6"/><g fill="#3a2410"><circle cx="25" cy="35" r="1.5"/><circle cx="35" cy="35" r="1.5"/><circle cx="25" cy="52" r="1.5"/><circle cx="35" cy="52" r="1.5"/></g>',
  },
  {
    name: "Sweater", color: "#a8423c",
    shape: 'M22 6Q30 11 38 6L49 10Q52 11.5 52.5 14L58 45Q58 47 56 47.5L51 48.5Q49 48.5 48.5 47L46 33V56Q46 59 43 59H17Q14 59 14 56V33L11.5 47Q11 48.5 9 48.5L4 47.5Q2 47 2 45L7.5 14Q8 11.5 11 10z',
    more: '<path d="M22 6Q30 11 38 6L39 9Q30 15 21 9z" fill="#0003"/><path d="M14 54H46M2.7 43.5L12 45.5M57.3 43.5L48 45.5" stroke="#0004" stroke-width="1.2"/><path d="M15.5 54.5v4M18.4 54.5v4M21.3 54.5v4M24.2 54.5v4M27.1 54.5v4M30.0 54.5v4M32.9 54.5v4M35.8 54.5v4M38.7 54.5v4M41.6 54.5v4M44.5 54.5v4" stroke="#0004"/><path d="M11 21l3 4 3-4 3 4 3-4 3 4 3-4 3 4 3-4 3 4 3-4 3 4 3-4" stroke="#f6e7cf" stroke-width="1.7" fill="none"/><path d="M12 29h36" stroke="#f6e7cf" stroke-width="1.4" stroke-dasharray="1.8 2.2"/><path d="M12.5 16h35" stroke="#f6e7cf" stroke-width="1.4" stroke-dasharray="1.8 2.2"/>',
  },
  {
    name: "Shirt", color: "#8fb0d0",
    shape: 'M22 4L11 9Q8 10.5 7.5 13L3 43Q3 45 5 45.5L10 46.5Q12 46.5 12.5 44.5L14.5 31V58Q14.5 60 17 60.5Q30 63 43 60.5Q45.5 60 45.5 58V31L47.5 44.5Q48 46.5 50 46.5L55 45.5Q57 45 57 43L52.5 13Q52 10.5 49 9L38 4z',
    more: '<path d="M22 4L30 12L38 4L41 9L34 17L30 12L26 17L19 9z" fill="#fff" fill-opacity=".5" stroke="#0003"/><path d="M28 14V61.5M32.5 14V61.5" stroke="#0002"/><g fill="#fff"><circle cx="30.2" cy="22" r="1.2"/><circle cx="30.2" cy="31" r="1.2"/><circle cx="30.2" cy="40" r="1.2"/><circle cx="30.2" cy="49" r="1.2"/></g><path d="M36 23h7v8q-3.5 2.5-7 0z" fill="#fff" fill-opacity=".16" stroke="#0002"/><path d="M3.6 39.5L13 41M56.4 39.5L47 41" stroke="#0003"/>',
  },
  {
    name: "T-shirt", color: "#ece7dc",
    shape: 'M22 5Q30 13 38 5L49 9Q51 10 52 12L58 24Q58.5 25.5 57 26.5L50 30Q48.5 30.5 47.5 29L46 26.5V57Q46 59.5 43.5 59.5H16.5Q14 59.5 14 57V26.5L12.5 29Q11.5 30.5 10 30L3 26.5Q1.5 25.5 2 24L8 12Q9 10 11 9z',
    more: '<path d="M22 5Q30 13 38 5L39.5 6.5Q30 16.5 20.5 6.5z" fill="#0002"/><path d="M4 24.5L11.5 28M56 24.5L48.5 28M14 56.5H46" stroke="#0002" fill="none"/>',
  },
  {
    name: "Tank top", color: "#e8794a",
    shape: 'M19 4Q20 3 21 3H23Q24.5 3 24.5 5Q24.5 17 30 17Q35.5 17 35.5 5Q35.5 3 37 3H39Q40 3 41 4Q40.5 17 47 21V57Q47 59.5 44.5 59.5H15.5Q13 59.5 13 57V21Q19.5 17 19 4z',
    more: '<path d="M24.5 5Q24.5 17 30 17Q35.5 17 35.5 5" fill="none" stroke="#0003" stroke-width="2"/><path d="M13 56H47" stroke="#0002"/><path d="M13 32H47V38H13z" fill="#fff" fill-opacity=".75"/>',
  },
];
