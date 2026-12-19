# RollToPick

RollToPick uses physical dice rolls or coin flips to generate a random integer, pick an item from a list, or shuffle the list. It shows each step of the calculation so anyone can verify the result.

## Use

Choose a coin, d4, d6, two d6s, d8, d10, d12 or d20. Assign the two d6s to A and B before rolling and keep that order. On a d10 marked 0–9, enter 0 as 10.

- **Number** includes both endpoints. Each endpoint can be any integer from −9,007,199,254,740,991 to 9,007,199,254,740,991.
- **Pick** selects one row. Each occurrence of a repeated name gets its own chance.
- **Shuffle** reveals the whole ordering once enough rolls have been entered. The interface accepts up to 1,000 rows. Both list modes trim surrounding whitespace and ignore empty lines.

Click a previous face to correct it. The app replays the history and drops any rolls beyond the first completed result. **Roll again** clears the rolls and keeps your settings and list.

All calculations run in the browser. The app saves the dice, mode, bounds and list in local storage when available. Rolls stay in memory. Copy proof includes the original options and every roll used. Check the contents before sharing.

## Why the choices are uniform

Let B be the number of equally likely faces and N the number of outcomes. For an ordered pair, B = 36 and the digit is 6 × (A − 1) + (second face − 1).

Start at X = 0 with M = 1 possible state. For each independent, fair digit d from 0 to B − 1:

1. Set X to BX + d and M to BM. Every state from 0 through M − 1 is equally likely.
2. Set L to M − (M mod N). Below L, each rank occurs exactly L/N times. If X < L, return X mod N.
3. Otherwise subtract L from both X and M. The remaining states are still uniform. Continue with the next roll.

For example, to pick 1 through 10, rolling 6 and 4 gives X = 33 out of 36 states. Keep X = 3 out of 6 states. Another 4 gives X = 21, rank 1, and result 2.

For n rows, Shuffle draws one rank among n! permutations. Each possible first row occupies a block of (n − 1)! ranks. Integer division selects the row and the remainder selects the ordering of the rows left.

## Reading the forecast

The minimum is the first k with B^k ≥ N. Starting with M retained states, the chance of still needing rolls after k more is ((M × B^k) mod N) / (M × B^k). Summing those probabilities from k = 0 gives the expected rolls remaining. The app rounds the displayed estimates. All outcome calculations use exact BigInt arithmetic.

At depth k, any uniform procedure can have completed at most floor(B^k / N) paths per outcome, counting earlier finishes with all possible continuations. Recycling the remainder reaches this bound at every depth, minimizing expected rolls. Some ranges have no finite worst case. A pair counts as one roll and updates the forecast once both faces are entered.

## Development

Serve the static files locally with Python 3.

```sh
python3 -m http.server 8000 --directory docs
```

Open [localhost](http://localhost:8000). Run the tests with Node.js 22 or later using `node --test`. No build or package installation is required.

For GitHub Pages, select **Deploy from a branch** and the **/docs** folder on the branch containing the site. The custom domain in [docs/CNAME](docs/CNAME) is [roll-to-pick.maizy.dev](https://roll-to-pick.maizy.dev/).

## Credits

Nikita Kovalev • vibecoded with Codex (GPT-6.3, medium reasoning)

[MIT License](LICENSE)
