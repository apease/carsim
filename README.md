# carsim: Driveway Collision Simulator

A browser-based, two-vehicle crash simulator. A white Ford F-250 backs out of a
driveway, between two parked cars, onto a north–south residential street lined
with parked cars. A black Honda Fit is heading south. The page shows an
overhead view, a view from each driver's seat, nine preset runs showing where
the vehicles came to rest, and a sweep of how the truck's start time changes
the outcome.

Open `dist/index.html` in a browser to run it. There are no dependencies
beyond a web font.

## Layout

| Path | What it is |
|---|---|
| `src/engine.js` | Physics: rigid bodies, tire model, crush contacts, driver behaviour, parked cars |
| `src/app.js` | Rendering (overhead and driver's-eye views), controls, presets, timing sweep |
| `src/page.html` | Page template and styles; `build.py` inlines the two scripts into it |
| `build.py` | Builds `dist/index.html` (standalone) and `dist/driveway-collision-simulator.html` (artifact body) |
| `scripts/presets.js` | Runs every preset in Node and prints the crash data |
| `scripts/sweep.js` | Sweeps the truck's start time for a given set of parameters |

```bash
python3 build.py
node scripts/presets.js
node scripts/sweep.js '{"truckMph":15,"truckAccel":4,"startBack":12}' '[5,7,0.1]'
```

## Model

- Each vehicle is a 2D rigid body with mass, yaw inertia and four tires on dry
  asphalt (μ = 0.75). Tires follow a saturating slip-angle law, with ABS braking.
- Overlapping bodies are pushed apart by a damped crush spring at each
  penetrating corner (restitution about 0.16), plus sheet-metal friction. That
  gives a crash pulse, delta-V, peak g and crush depth.
- The street is 36 ft curb to curb, with parking lanes on both sides. The 51
  parked cars are physical bodies with their brakes set.
- The truck backs straight out past the parked cars, then turns at full lock
  so its rear swings north. It either stops partway or backs out as far as the
  cars across the street allow, ready to pull forward and drive south.
- The model has no pitch, roll or rollover, and no lawn or curb effects. Use it
  to compare scenarios, not to reconstruct a real crash.
