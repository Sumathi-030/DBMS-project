// Seed rows for the demo backend. Column names match the ER diagram.

export const yarn_types = [
  { id: 1, name: 'Cotton Cloud', weight: 'DK', yards_per_skein: 125, price: 240 },
  { id: 2, name: 'Everyday Acrylic', weight: 'Worsted', yards_per_skein: 190, price: 160 },
  { id: 3, name: 'Merino Soft', weight: 'Fingering', yards_per_skein: 400, price: 780 },
  { id: 4, name: 'Chunky Wool Blend', weight: 'Bulky', yards_per_skein: 108, price: 420 },
  { id: 5, name: 'Sport Cotton', weight: 'Sport', yards_per_skein: 150, price: 260 },
  { id: 6, name: 'Lace Mercerised', weight: 'Lace', yards_per_skein: 480, price: 520 },
  { id: 7, name: 'Worsted Wool', weight: 'Worsted', yards_per_skein: 220, price: 360 },
];

export const tutorials = [
  {
    id: 1,
    title: 'Single crochet (sc)',
    level: 'beginner',
    content: `The single crochet is the stitch most amigurumi and flat pieces are built from. Once it feels natural, most patterns open up.

## Make one single crochet
1. Insert the hook into the next stitch, from front to back.
2. Yarn over and pull up a loop. You now have 2 loops on the hook.
3. Yarn over again and pull through both loops.

That is one sc. One loop stays on the hook, ready for the next stitch.

## Tips
- Keep your tension even. Tight stitches make the hook hard to insert on the next round.
- Look for the V shape on top of each stitch. That is where the hook goes.
- If a round feels crowded, you may be working into the wrong loop. Count again.`,
  },
  {
    id: 2,
    title: 'Magic ring',
    level: 'beginner',
    content: `A magic ring starts a piece worked in the round and pulls closed with no hole in the middle. Use it for balls, hats and flat circles.

## Make the ring
1. Make a loop with the yarn, with the tail lying over the working yarn.
2. Insert the hook into the loop, catch the working yarn and pull it through the ring.
3. Chain 1 to lock the loop. This chain does not count as a stitch.
4. Work the number of stitches your pattern asks for into the ring, over both strands.
5. Pull the tail firmly to close the ring, then tighten it once more after the next round.

## Tips
- Leave a tail of at least 10 cm so you can weave it in.
- If the ring loosens later, tug the tail again before you weave it in.`,
  },
  {
    id: 3,
    title: 'Reading a crochet pattern',
    level: 'beginner',
    content: `Patterns are written in short-hand. Once you know a few symbols, a long pattern becomes a list of small, repeatable steps.

## What the symbols mean
- Parentheses with a multiplier, such as (2 sc, inc) x 6, mean work everything inside the brackets, then repeat it that many times.
- A number before a stitch, such as 3 sc, means work that stitch three times in a row.
- The number at the end of a round is the stitch count you should have when the round is finished.

## Common abbreviations
- ch: chain
- st: stitch
- sc: single crochet
- inc: increase, two sc in the same stitch
- dec: decrease, two stitches worked together as one

## Check as you go
Count your stitches at the end of every round. If the count does not match the pattern, fix it now. A mistake in round 3 is much easier to undo than one in round 12.`,
  },
  {
    id: 3 + 1,
    title: 'Increases and decreases',
    level: 'beginner',
    content: `Increases make a piece wider. Decreases make it narrower. Together they shape a sphere, a hat or a toy.

## Increase (inc)
Work two single crochets into the same stitch. The round gains one stitch for every increase.

## Decrease (dec)
1. Insert the hook into the next stitch and pull up a loop.
2. Insert the hook into the following stitch and pull up another loop. You now have 3 loops on the hook.
3. Yarn over and pull through all 3 loops.

The round loses one stitch for every decrease.

## Why the numbers work
In a round written as (sc, inc) x 6, each repeat uses 2 stitches from the round below and makes 3. Six repeats use 12 stitches and make 18. That is how a pattern knows its next stitch count.`,
  },
  {
    id: 5,
    title: 'Working in a spiral',
    level: 'beginner',
    content: `Most amigurumi is worked in a continuous spiral instead of joined rounds. There is no seam, and the piece stays smooth.

## How to do it
1. Place a stitch marker in the first stitch of the round.
2. Work around until you reach the marker.
3. Move the marker into the first stitch of the new round and keep going.

## Tips
- Move the marker as soon as you work the first stitch of a round. If you wait, you will lose your place.
- Use a scrap of contrasting yarn if you do not have a marker.
- A spiral drifts slightly to one side. That is normal and disappears once the piece is stuffed.`,
  },
  {
    id: 6,
    title: 'Counting your stitches',
    level: 'beginner',
    content: `Stitch counts are how you know a piece is on track. A quick count at the end of each round saves a lot of unpicking.

## How to count
1. Find the V on top of each stitch.
2. Count each V once, starting at the marker.
3. Do not count the loop on your hook.

## If the number is off
- One stitch short: you probably skipped a stitch. Look for a gap in the round.
- One stitch over: you probably worked twice into one stitch. Look for a bump.
- Not sure where: pull the hook out and unravel back to the last round that was right.`,
  },
  {
    id: 7,
    title: 'Invisible decrease',
    level: 'intermediate',
    content: `An invisible decrease closes a piece without the small gaps an ordinary decrease can leave. It is the neater choice for the top of a toy.

## How to do it
1. Insert the hook into the front loop only of the next stitch.
2. Insert the hook into the front loop only of the following stitch. Do not pull up a loop between them.
3. Yarn over and pull through both front loops. You have 2 loops on the hook.
4. Yarn over and pull through both loops.

## Tips
- It counts as one decrease in your stitch count, exactly like a regular decrease.
- Pull the working yarn a little firmer on the last step so the stitch sits flat.`,
  },
  {
    id: 8,
    title: 'Stuffing and closing',
    level: 'intermediate',
    content: `Stuffing is done in the last rounds, while the opening is still large enough to work through. Closing it well hides the last stitches.

## Stuff
- Add stuffing in small pieces rather than one lump.
- Push it into the corners first, then fill the middle.
- Stop when the piece feels firm but still springs back a little.

## Close the opening
1. Cut the yarn, leaving a tail of about 15 cm.
2. Thread the tail onto a yarn needle.
3. Sew through the front loop of each remaining stitch, going around the opening.
4. Pull the tail tight so the opening closes.
5. Push the needle through the body, pull it out somewhere hidden and cut the yarn close to the surface.`,
  },
  {
    id: 9,
    title: 'Changing colours',
    level: 'intermediate',
    content: `Changing colour in the round gives you stripes and details with no visible join if you do it at the right moment.

## How to do it
1. Work the last stitch of the old colour until two loops remain on the hook.
2. Drop the old colour and pull the new colour through both loops.
3. Carry on with the new colour. Leave tails of about 10 cm on both.

## Tips
- Change colour at the marker so the stripe lines up from round to round.
- In a spiral, the step where the colour changes shows as a small jog. Hide it by working the first stitch of the new colour into the stitch above the old one.
- Weave in tails right away. They are much harder to find later.`,
  },
];
