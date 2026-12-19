# carsim: Driveway Collision Simulator

A browser-based, two-vehicle crash simulator. A white Ford F-250 Super Duty backs
out of a driveway, between two parked cars, onto a north–south residential street lined
with parked cars. A black Honda Fit is heading south. The page shows an
overhead view, a view from each driver's seat, twelve preset runs showing where
the vehicles came to rest, and a sweep of how the truck's start time changes
the outcome.

## Study case

The presets and the in-page checks cover only crashes where the rear bumper of
the F-250 Super Duty contacts the right front quarter panel of the Fit: the
fender ahead of the front door (`FIT_FENDER_REAR`), including where it wraps the
front right corner (the outer `FIT_CORNER_WRAP` of the front face). The passenger
door is not touched. "Rear bumper" includes its wraparound corners: the crash
pulse's force-weighted contact point lies within 0.4 m (16 in) of the truck's
rear face (`REAR_BUMPER_DEPTH` in `src/engine.js`). Every run reports `inScope`;
the page marks runs outside the case.

The truck's path curves up the street toward the oncoming Fit, so most of these
crashes are close to head-on: the Fit's right front corner meets the bumper of a
truck that is stopped or still turning. The rest happen when the Fit has nearly
passed and the swinging bumper catches the side of the quarter panel.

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
| `scripts/scope.js` | Same sweep, marking each crash IN or out of the study case |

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
- Beyond the west sidewalk the driveway and lot fall away from the street at 10°
  (`SCENE.slopeDeg`). Gravity acts on each wheel on the slope, so the truck backs
  out uphill. The driver adds throttle for the climb with a 0.5 s lag. The truck
  is rear-wheel drive, so its tires limit it to about 1.5 m/s² on the slope. The
  driver views tip the truck nose-down while its front wheels are on the slope.
- The street is 36 ft curb to curb, with parking lanes on both sides. The 51
  parked cars are physical bodies with their brakes set.
- The F-250 Super Duty is a crew cab with the 6¾ ft box: 250 in long, 80 in wide,
  159.8 in wheelbase.
- The truck backs straight out of the driveway, then starts a full-lock turn
  (5.7 m radius at the rear axle) just before its rear reaches the curb. It ends
  parallel to the street, facing south in the southbound lane, within about
  0.3 m of the lane centre. The driver slows to about 9 mph (0.3 g sideways) for
  the turn. In "stops in the lane" mode the driver follows the same path and
  stops once the rear corner is a set distance past the curb.
- Apart from the tilt shown in the driver views, the model is 2D: no roll or
  rollover, and no curb effects. Use it
  to compare scenarios, not to reconstruct a real crash.
