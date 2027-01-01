# CoreDynamics &nbsp; · &nbsp; Paper Machine Lab

![Bearing cutaway and engineering controls](preview.jpg)

**[Launch interactive demo](https://coredynamics-mill.vercel.app)** &nbsp; · &nbsp; [Quick start](START-HERE.txt) &nbsp; · &nbsp; [Mobile view](docs/mobile.png) &nbsp; · &nbsp; [Model evidence](#model-evidence)

A paper mill can increase output and still lose money. CoreDynamics compares the economics of recovering machine time, reducing rejects and cutting energy consumption over one production day.

> **Try it in 30 seconds** &nbsp; Select **Inspect bearing**, start rotation and choose **Explode**. Return to the line to test a change in production cost.

## Workspace controls

Press **Ctrl K** or **⌘ K** for actions. Keys **1–9** switch views. On a phone use the top-left menu. Choose light or dark mode with the toolbar icon. The production plot supports pointer inspection and left/right keys when focused.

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

## Operations and design

Run locally with Python for desktop tools. The browser does not require npm or an ML training environment.

| View | Try this | Interpretation |
|---|---|---|
| Overview | Run line, Cutaway, Explode | Motion is slowed for illustration. The drive speed control is in Monitor. |
| Monitor | Replay wear at 1,200 rpm | The constructed fourth harmonic at 80 Hz rises above the 20 Hz shaft signal. FFT uses a 512 Hz sample rate. Temperatures are simulated. |
| Shaft lab | Pin a steel roller, then change density or dimensions | Surface equivalent stress combines nominal bending and torsion. The colour range rescales per design and excludes shoulder stress concentrations. L10 uses the ball-bearing exponent 3. |
| Shaft lab → Surface inspection | Load a paper photo and change the threshold | A contrast filter marks local intensity differences. It has no trained defect labels or verified accuracy. |
| Planner | Select a non-dominated point and vary capex | Enumerates all subsets of up to four proposed changes. It ranks profit and electricity only. Projection assumptions are separate from simulator inputs. Use Print to save a PDF. |
| Copilot | Preview “downtime 60, rejects 3” | A local parser accepts explicit values. Applying is a separate action. Session history is for review and is not automatically sent to the model. |

### Model evidence

[UCI AI4I 2020](https://doi.org/10.24432/C5HS5C), Stephan Matzka, CC BY 4.0. The synthetic machining benchmark uses five operational inputs. Fit on the first 8,000 rows and evaluate on the final 2,000. No ID, type or failure-mode columns enter either model. Average precision is 0.6834 for random forest and 0.6856 for gradient boosting. Both recover 51.28% of positives at 0.5. The interactive model uses boosting and enumerates 32 feature coalitions over 16 fixed training rows to explain score changes. Synthetic combinations may fall outside the training distribution.

[NASA C-MAPSS FD001 mirror](https://github.com/hankroark/Turbofan-Engine-Degradation/tree/master/CMAPSSData), Saxena and Goebel. For the simulated turbofans, use every third endpoint from each training engine, with elapsed cycles and up to 15 trailing observations averaged per sensor. Evaluate once per test engine at its final observed cycle. The random forest achieves 21.70 cycles MAE versus 39.08 cycles for a constant training median. The browser displays exported predictions, not a general remaining-life predictor. Neither dataset validates performance on paper mills.

To reproduce, install ml-requirements.txt in a separate Python 3.12 environment and run python train.py from this directory. This downloads the datasets to .cache and regenerates bench.js. The main production CSV workflow separately fits its ridge model in the browser.

### Optional desktop features

Run python -m pip install -r desktop-requirements.txt for XLSX, PDF and MQTT support. Open http://127.0.0.1:8080 with server.py running. Saved cases → Local workspace saves versioned simulator and roller snapshots under ~/.coredynamics/workspace.sqlite. A separate comparison export contains daily baseline and current results. XLSX input uses the active sheet and the same first two columns as the CSV template. Use trusted files up to 4 MB. Copilot extracts up to 2,400 characters from page one of a text PDF. Review the excerpt and check the sharing box before sending it.

The optional MQTT client reads one TLS topic on port 8883. Configure MQTT_HOST, MQTT_USER, MQTT_PASSWORD and MQTT_TOPIC in .env. Publish JSON with numeric rpm, temperature (°C) and vibration (mm/s). The display labels stale readings after 30 seconds and ignores retained messages. It never issues commands. Vapi loads the external SDK only on Start call. Use a public key and assistant ID, never a private key. Voice is separate from Gemini and may incur provider charges.

Docker option for local use only: docker build -t coredynamics . then docker run --rm -p 127.0.0.1:8080:8080 -v cd-data:/home/mill/.coredynamics coredynamics. Use --env-file .env before the image name for optional credentials. Do not expose the local development server on a network.

## Bearing inspection

Choose **Inspect bearing** on Overview. Drag to orbit, select a race, cage or ball, and use **Explode** to separate the parts. **Restore** replaces the cutaway sector. **Run bearing** animates the shaft and cage at a slowed illustrative rate. The ideal no-slip orbit uses a stationary outer ring and zero contact angle. No contact forces, individual ball spin or tolerances are solved. Return to **Paper line** for the moving web and take-up reel.
