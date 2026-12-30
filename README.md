# CoreDynamics

[Open CoreDynamics](https://coredynamics-mill.vercel.app) · [Mobile view](docs/mobile.png)

A paper mill can increase output and still lose money. CoreDynamics compares the economics of recovering machine time, reducing rejects and cutting energy consumption over one production day.

![Interactive paper line and output forecast](docs/dashboard.png)

## Explore the line

Drag the machine to rotate, use Explode to separate the assemblies or select a roll to preview a change in daily profit. The trial slider compares one input against your current simulator case. Apply transfers that input to the simulator. The model illustrates roll arrangement, not an instrumented plant. In **Roller CAD**, vary the face and journal dimensions to see the axial section and solid steel mass update together.

[Reference STEP](Roller.step) · [Geometry generator](design.py)

The default single solid weighs 3,734.74 kg at 7,850 kg/m³. Run `python design.py` with CadQuery installed to regenerate the STEP and check its volume after reimport. For custom dimensions, download CoreRoll.py from Roller CAD, put it in a CoreRoll folder and register the folder in Fusion 360 under Scripts and Add-Ins. The script builds two symmetric extrusions in a new document. Desktop Fusion execution is unverified. No stress analysis, tolerancing or manufacturing validation is implied.

## Forecast a week

Import 42–5,000 consecutive daily observations as plain CSV with header `date,saleable_t` and ISO dates. Data stays in memory in your browser. Reloading restores the 98-day synthetic sample. Simulator assumptions remain independent.

The last 14 days are held out. A ridge model trained on earlier rows uses lags 1 and 7 and the previous seven-day mean. Each test prediction uses observed history through the day before. On the synthetic example the one-step MAE is 7.17 t versus 8.02 t for a weekly repeat. The same holdout selects the method, so this is a comparison, not an independent estimate of seven-day performance. Forecasts are recursive. Outliers are descriptive flags only.

## Reproduce the simulator example

With 12 tonnes per hour and two hours of downtime the machine produces 264 tonnes. At 6% rejects, 248.16 tonnes can be sold. Reducing rejects to 5% recovers 2.64 tonnes, worth ₹145,200 at ₹55,000 per tonne before any additional costs.

Try that change in **Improvement options**. Enter the proposed daily implementation cost under **Prices & costs**, save both cases and export the comparison as CSV.

## Model

Gross production is scheduled running time multiplied by throughput. Fibre, steam and electricity costs apply to gross tonnes. Only saleable tonnes earn revenue. The model subtracts fixed and added daily costs even during a shutdown. It assumes no reject recovery, no idle load and no inventory carryover. Prices and rates are illustrative. This is a deterministic simulation, not a plant forecast.

## Local use

Open index.html directly or run `python -m http.server 8080` from this folder. Saved cases stay in local browser storage. Run `node test.js` to check the economics, shutdown behaviour and sensitivity ranking. Deploy as a static site with no build step.

## Photography

Florida Memory, State Archives of Florida · [Pulp preparation, 1947](https://commons.wikimedia.org/wiki/File:Florida_Pulp_and_Paper_Company_mill,_Cantonment,_Florida.jpg) and [Paper machine, circa 1950](https://commons.wikimedia.org/wiki/File:Papermaking_machine_at_a_paper_mill_near_Pensacola.jpg).

Z22 · [Granite Press Roll](https://commons.wikimedia.org/wiki/File:Granite_Press_Roll.JPG), resized, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
