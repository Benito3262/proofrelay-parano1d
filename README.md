# ProofRelay

ProofRelay is a collaborative on-chain cryptographic puzzle relay. A live chain opens five stages. Each solver takes the current baton, solves a visual-logic, hash-prefix, quantum-gate, or shard-weave puzzle, and submits a proof that must bind to the previous chain head. A verified stage advances the global relay, pays a stage bounty from the committed pool, and mints a Relay Relic badge whose fingerprint is the new chain head.

## Who it is for

ProofRelay is for players who want a shared puzzle race with public proof links, and for Parano1d builders who want a playable example of ABI 3 stage accounting plus native NFT mint records. Anyone can enter with a local guest key and start solving immediately.

## Gaming and NFTs

The game loop is a relay race, not a solo quiz. Community rooms show stage progress, active solvers, difficulty, and reward pools. Completing a stage awards a Relay Relic with rarity, serial, owner, predecessor, and proof fingerprint. Relics can be browsed as a gallery and exported as proof cards. The leaderboard ranks solvers by stages relayed and fastest verified proofs.

## Pruv contract architecture

Parano1d ABI 3 programs have 16 instructions, two persistent `u64` registers, and two scratch registers. `contracts/pruv/proof_relay.pruv` models the relay as:

- `state0` / `stage`: completed stage count
- `state1` / `remaining`: remaining bounty pool in μNOID

A continuing call requires `stage <= 4`, requires `payout == stage_bounty`, subtracts `payout + fee` from `remaining`, and increments `stage`. A closing call requires `stage == 5`. The spending policy lets the claim authority continue before the deadline, lets recovery close after the deadline, and allows an unrestricted payout recipient so each solver can receive the stage bounty.

ABI 3 cannot hash or store predecessor bytes. The TypeScript engine in `src/lib/parano1d/` therefore:

1. Builds the live stage puzzle from the current chain head
2. Verifies the submitted solution
3. Checks the predecessor link
4. Computes a domain-separated proof fingerprint
5. Executes the compiled 16-instruction ABI 3 program
6. Records a native-style `mint_nft` relic for collection `relay-relics`

Live routes under `src/app/api/relay/` create rooms, submit proofs, verify chains, list relics, and serve leaderboard and global progress.

## Setup

```bash
npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The Arena loads Aurora Prime. Relays, Relics, Leaderboard, and Profile are in the top navigation.

Production build:

```bash
npx tsc --noEmit
npm run build
```

## Registration assets

- `public/brand/cover-1600x900.png`
- `public/brand/logo-512x512.png`
