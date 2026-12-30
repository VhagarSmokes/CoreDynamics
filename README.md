# CoreDynamics

[Open the mill simulator](https://coredynamics-mill.vercel.app) · [Mobile view](docs/mobile.png)

A paper mill can increase output and still lose money. CoreDynamics compares the economics of recovering machine time, reducing rejects and cutting energy consumption over one production day.

![Paper machine operating inputs and profit sensitivity](docs/dashboard.png)

## Reproduce the example

With 12 tonnes per hour and two hours of downtime the machine produces 264 tonnes. At 6% rejects, 248.16 tonnes can be sold. Reducing rejects to 5% recovers 2.64 tonnes, worth ₹145,200 at ₹55,000 per tonne before any additional costs.

Try that change in **Improvement options**. Enter the proposed daily implementation cost under **Prices & costs**, save both cases and export the comparison as CSV.

## Model

Gross production is scheduled running time multiplied by throughput. Fibre, steam and electricity costs apply to gross tonnes. Only saleable tonnes earn revenue. The model subtracts fixed and added daily costs even during a shutdown. It assumes no reject recovery, no idle load and no inventory carryover. Prices and rates are illustrative. This is a deterministic simulation, not a plant forecast.

## Local use

Open index.html directly or run `python -m http.server 8080` from this folder. Saved cases stay in local browser storage. Run `node test.js` to check the economics, shutdown behaviour and sensitivity ranking. Deploy as a static site with no build step.
