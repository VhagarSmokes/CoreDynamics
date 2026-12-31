# CoreDynamics

[Open CoreDynamics](https://coredynamics-mill.vercel.app) · [Mobile view](docs/mobile.png)

A paper mill can increase output and still lose money. CoreDynamics compares the economics of recovering machine time, reducing rejects and cutting energy consumption over one production day.

![Paper line assembly and simulated mass balance](docs/dashboard.png)

## Workspace controls

Press **Ctrl K** or **⌘ K** for actions. Keys **1–5** switch views. On a phone use the top-left menu. Choose light or dark mode with the toolbar icon. The production plot supports pointer inspection and left/right keys when focused.

Orbit the assembly by dragging. Switch the backdrop between water, snow and still, or pause motion. The backdrop is decorative. The animated stage sketches illustrate the paper path and do not measure web speed.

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

## Run locally

Use Python 3.10 or newer. The server uses only the standard library. On Windows, extract the ZIP and double-click `start.cmd`. On macOS or Linux, run the following from the project root on first setup.

```sh
cp -n .env.example .env
python3 server.py
```

Open [127.0.0.1:8080](http://127.0.0.1:8080). Press Ctrl+C to stop. The local server serves allowlisted app assets, the beam check and the copilot route. Do not serve this directory with a generic static server if you keep credentials here.

### Independent beam check

The browser computes finite-element results locally. The Python backend checks midspan deflection independently by virtual work. Only the four dimensions and load go to this endpoint. An optional C++17 kernel implements the same check. Build before starting Python on Linux with `g++ -O2 -shared -fPIC roller.cpp -o roller.so` or from the Visual Studio developer prompt on Windows with `cl /LD /O2 roller.cpp /Fe:roller.dll`. Leave the binary out for the standard Python path. The browser still uses JavaScript for rendering, offline calculations and local machine learning.

## Gemini copilot

Set `GEMINI_API_KEY` in your local `.env` and restart. The optional `GEMINI_MODEL` overrides the default Flash model. For the hosted project, set the variable in Vercel under Settings → Environment Variables → Production and redeploy. Never commit the key. Local settings stay on your computer.

Only Send calls Gemini. Each request includes the question, simulator settings, economics, improvement estimates and roller summary. Production history summaries are opt-in. The assistant does not receive the raw file, saved names or previous questions. Answers do not operate the simulator. Review AI estimates independently.

The public endpoint is open to visitors once configured. The in-memory limiter allows six requests per minute per IP per running instance. It resets across restarts and cannot enforce a global budget. Set provider quotas before enabling public use. To deploy from source, import the repository root as a Vercel project with no framework or build command. Keep the api folder in the deployment.

## What to try next

- Isolate the press and switch between side, top and end views. The orange stage is selected. Explode restores the full line and separates its four sections.
- Save two simulator cases. Compare costs and output under Saved cases. The profit histogram uses 10,000 reproducible trials with uniform price, reject and downtime variations. It describes assumed input ranges.
- Open Roller CAD and reduce journal diameter. A 48-element beam solver recomputes static deflection under self-weight and a uniform face load. Export node results and the custom STL in millimetres. The mesh uses 96 segments per ring. The STEP file always contains the reference dimensions.
- Review the highest isolation scores. The 64-tree isolation forest evaluates the full series retrospectively using output, daily change and weekly change. It can flag an unusual day but cannot establish the cause. The separate chart markers use two standard deviations.

## Verification

Run `node test.js` and `python test_server.py`. Checks include shutdown behaviour, CSV validation, forecast benchmarks, a synthetic spike, fixed-seed stress trials, beam symmetry and the classical simply supported uniform beam solution. Gemini tests use a mocked provider. No API key is required.

## Photography

Florida Memory, State Archives of Florida · [Pulp preparation, 1947](https://commons.wikimedia.org/wiki/File:Florida_Pulp_and_Paper_Company_mill,_Cantonment,_Florida.jpg) and [Paper machine, circa 1950](https://commons.wikimedia.org/wiki/File:Papermaking_machine_at_a_paper_mill_near_Pensacola.jpg).

Z22 · [Granite Press Roll](https://commons.wikimedia.org/wiki/File:Granite_Press_Roll.JPG), resized, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
